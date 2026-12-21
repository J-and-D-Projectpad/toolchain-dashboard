#!/usr/bin/env node
// Migrates legacy Dashboard DIT materialisations (docPouch issue #27):
// Data Import String documents (type 0 / subType 2) whose `importString`
// uses the old mapping syntax
//
//     [sourceField] => [targetField]; [sourceField2] => [targetField2]
//
// are converted to the structured `fieldMappings` format (option B — the
// normative mechanism since documentation "Tool Runtime Data Access"):
//
//     fieldMappings: [{ source: "sourceField", target: "targetField" }, …]
//
// The conversion is lossless: every `[a] => [b]` pair — including
// many-sources→one-target cases — becomes one fieldMappings entry.
// Documents are migrated IN PLACE (PATCH by the authenticated owner; run
// as admin). The 0/1 envelopes are unaffected — they only reference IDs.
//
// Safety:
// - DRY RUN by default; pass --apply to write.
// - Idempotent: entries that already carry `fieldMappings` are skipped.
// - Only converts strings that parse STRICTLY and completely; anything
//   else is reported for manual review (never guessed).
// - A local JSON backup of every touched document is written before the
//   first write of a run.
//
// Usage:
//   node scripts/migrate-legacy-dit-import-strings.mjs \
//     --url http://localhost:3035 --user admin --password '…' [--apply]

import { writeFileSync } from 'node:fs'

const PAIR_RE = /^\[([^\[\]]+)\]\s*=>\s*\[([^\[\]]+)\]$/
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/

function parseArgs(argv) {
  const args = { apply: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--apply') args.apply = true
    else if (a === '--url') args.url = argv[++i]
    else if (a === '--user') args.user = argv[++i]
    else if (a === '--password') args.password = argv[++i]
    else if (a === '--token') args.token = argv[++i]
    else throw new Error(`Unknown argument: ${a}`)
  }
  if (!args.url) throw new Error('Required: --url <docPouch base url>')
  if (!args.token && !(args.user && args.password)) {
    throw new Error('Required: either --token <api-key/jwt> or --user <name> --password <secret>')
  }
  return args
}

function parseLegacyImportString(importString) {
  const parts = String(importString ?? '')
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)
  if (!parts.length) return null
  const fieldMappings = []
  for (const part of parts) {
    const match = PAIR_RE.exec(part)
    if (!match) return null // unparsable part → not lossless, manual review
    const source = match[1].trim()
    const target = match[2].trim()
    if (!NAME_RE.test(source) || !NAME_RE.test(target)) return null
    fieldMappings.push({ source, target })
  }
  return fieldMappings
}

async function login(baseUrl, user, password) {
  const res = await fetch(`${baseUrl}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: user, password }),
  })
  if (!res.ok) {
    throw new Error(`Login failed: HTTP ${res.status} ${await res.text()}`)
  }
  const data = await res.json()
  if (!data.token) throw new Error('Login response contains no token')
  return data.token
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const baseUrl = args.url.replace(/\/+$/, '')
  let token = args.token
  if (token) {
    console.log('Auth: übergebenes Token/API-Key verwendet (kein Login).')
  } else {
    token = await login(baseUrl, args.user, args.password)
  }
  const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  const res = await fetch(`${baseUrl}/docs/fetch`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ type: 0, subType: 2 }),
  })
  if (!res.ok) throw new Error(`docs/fetch failed: HTTP ${res.status} ${await res.text()}`)
  const docs = await res.json()
  const list = Array.isArray(docs) ? docs : docs.documents || docs.docs || []
  console.log(`Instanz ${baseUrl}: ${list.length} Import-String-Dokument(e) (0/2) gefunden.`)

  const plan = []
  const unrecognized = []
  const skipped = []
  for (const doc of list) {
    const content = doc?.content || {}
    if (Array.isArray(content.fieldMappings) && content.fieldMappings.length) {
      skipped.push({ id: doc._id, reason: 'bereits fieldMappings (B-Format)' })
      continue
    }
    if (!content.importString) {
      skipped.push({ id: doc._id, reason: 'kein importString vorhanden' })
      continue
    }
    const fieldMappings = parseLegacyImportString(content.importString)
    if (!fieldMappings) {
      unrecognized.push({
        id: doc._id,
        importString: String(content.importString).slice(0, 120),
      })
      continue
    }
    plan.push({
      id: doc._id,
      title: doc.title,
      fieldMappings,
      newContent: {
        templateName: content.templateName,
        incomingStructureId: content.incomingStructureId,
        fieldMappings,
      },
    })
  }

  for (const { id, reason } of skipped) console.log(`  übersprungen ${id}: ${reason}`)
  for (const { id, importString } of unrecognized) {
    console.log(`  MANUELL PRÜFEN ${id}: nicht parsebar → "${importString}"`)
  }
  console.log(`\nMigrationsplan: ${plan.length} Dokument(e) konvertierbar.`)
  for (const p of plan) {
    console.log(`  ${p.id} (${p.title}): ${p.fieldMappings.map((m) => `${m.source}→${m.target}`).join(', ')}`)
  }

  if (!plan.length) {
    console.log('Nichts zu tun.')
    return
  }
  if (!args.apply) {
    console.log('\nDRY RUN — nichts geschrieben. Zum Anwenden: --apply')
    return
  }

  const backup = {
    baseUrl,
    migratedAt: new Date().toISOString(),
    documents: plan.map(({ id, title, fieldMappings }) => {
      const doc = list.find((d) => d._id === id)
      return { id, title, originalContent: doc?.content }
    }),
  }
  const backupFile = `migration-backup-${new URL(baseUrl).host.replace(/[:.]/g, '-')}-${Date.now()}.json`
  writeFileSync(backupFile, JSON.stringify(backup, null, 2))
  console.log(`\nBackup geschrieben: ${backupFile}`)

  let ok = 0
  let fail = 0
  for (const p of plan) {
    const res = await fetch(`${baseUrl}/docs/update/${p.id}`, {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ content: p.newContent }),
    })
    if (res.ok) {
      ok++
      console.log(`  migriert ${p.id} (${p.fieldMappings.length} Mappings)`)
    } else {
      fail++
      console.error(`  FEHLER ${p.id}: HTTP ${res.status} — ${await res.text()}`)
    }
  }
  console.log(`\nFertig: ${ok} migriert, ${fail} fehlgeschlagen${fail ? ' (Details siehe Backup)' : ''}.`)
  if (fail) process.exitCode = 1
}

main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})

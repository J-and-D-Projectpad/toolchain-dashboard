// Corrects the field mappings of the example toolchain in docPouch: the old
// mappings named source or target fields that the tools do not have, so the
// imports delivered nothing.
//
//   node scripts/fix-dit-mappings.mjs --url <base> --user <admin>            preview, changes nothing
//   node scripts/fix-dit-mappings.mjs --url <base> --user <admin> --apply    writes a backup, then corrects
//   node scripts/fix-dit-mappings.mjs --url <base> --user <admin> --undo <backup.json>
//
// Only templates that hold exactly one of the known old mappings are changed.
// The password is asked for (or read from DOCPOUCH_PASSWORD).
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const DIMS = ['political', 'economic', 'social', 'technological', 'environmental', 'legal']
const FIXES = [
  {
    name: 'Vision → PESTEL',
    old: [['mission', 'description']],
    now: [{ source: 'mission.text', target: 'project.description' }]
  },
  {
    name: 'PESTEL → SWOT',
    old: DIMS.map((d) => [d, 'opportunities']),
    now: DIMS.map((d) => ({
      source: `factors.${d}`,
      target: 'poolFactors',
      rename: { label: 'factorText', priorityScore: 'priority' }
    }))
  },
  {
    name: 'SWOT → TOWS',
    old: ['strengths', 'weaknesses', 'opportunities', 'threats'].map((c) => [c, 'swotFactors']),
    now: [{ source: 'factorDetails', target: 'swotFactors' }]
  },
  {
    name: 'TOWS → Distance from Core',
    old: [['strategies', 'opportunities']],
    now: [{ source: 'strategies', target: 'opportunities', rename: { title: 'name' } }]
  },
  {
    name: 'Distance from Core → TAM-SAM-SOM',
    old: [['customerSegments', 'targetText'], ['geographies', 'filterText'], ['products', 'marketName']],
    now: [
      { source: 'coreProfile.customerSegments', target: 'targetText' },
      { source: 'coreProfile.geographies', target: 'filterText' },
      { source: 'coreProfile.products', target: 'marketName' }
    ]
  }
]

const argv = process.argv.slice(2)
const arg = (name) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}
const base = String(arg('url') || '').replace(/\/+$/, '')
const user = arg('user')
const apply = argv.includes('--apply')
const undoFile = arg('undo')
if (!base || !user || (argv.includes('--undo') && (!undoFile || apply))) {
  console.error('Aufruf: node fix-dit-mappings.mjs --url <base> --user <user> [--apply | --undo <backup.json>]')
  process.exit(1)
}

const askPassword = () =>
  new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    rl.question('docPouch-Passwort: ', (answer) => {
      rl.close()
      console.log()
      resolve(answer)
    })
    rl._writeToOutput = () => {} // do not echo the password
  })

let token = ''
const request = async (path, method = 'GET', body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${text.slice(0, 120)}`)
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return text
  }
}
const password = process.env.DOCPOUCH_PASSWORD || (await askPassword())
token = (await request('/users/login', 'POST', { name: user, password }))?.token || ''
if (!token) throw new Error('Login fehlgeschlagen.')
const listed = await request('/docs/list')
const docs = Array.isArray(listed) ? listed : listed.documents || listed.docs || []

const patchAll = async (changes) => {
  let failed = 0
  for (const { doc, content } of changes) {
    try {
      await request(`/docs/update/${doc._id}`, 'PATCH', { content })
    } catch (e) {
      failed++
      console.error(`  FEHLER ${doc._id} (${doc.title}): ${e.message}`)
    }
  }
  return failed
}

if (undoFile) {
  const backup = JSON.parse(readFileSync(undoFile, 'utf8'))
  if (backup.base !== base) throw new Error(`Das Backup gehört zu ${backup.base}, nicht zu ${base}.`)
  const failed = await patchAll(backup.documents.map((doc) => ({ doc, content: doc.content })))
  console.log(`${backup.documents.length - failed} von ${backup.documents.length} Vorlage(n) zurückgesetzt.`)
  process.exit(failed ? 1 : 0)
}

const key = (pairs) => pairs.map((p) => p.join('→')).sort().join('|')
const byOld = new Map(FIXES.map((f) => [key(f.old), f]))
// A rename means that the mapping was already corrected or edited by hand.
const fixFor = (mappings) =>
  Array.isArray(mappings) && mappings.length && !mappings.some((m) => m.rename)
    ? byOld.get(key(mappings.map((m) => [m.source, m.target])))
    : undefined
const show = (mappings) =>
  mappings.map((m) => `${m.source} → ${m.target}${m.rename ? ` (${Object.entries(m.rename).map((r) => r.join('=>')).join(', ')})` : ''}`).join('; ')

const changes = []
const untouched = []
for (const doc of docs.filter((d) => d.type === 0 && (d.subType === 1 || d.subType === 2))) {
  const content = structuredClone(doc.content || {})
  // 0/2 holds one entry itself; 0/1 may hold entries inline or only their IDs.
  const entries = doc.subType === 2 ? [content] : (content.structures || []).filter((s) => s && typeof s === 'object')
  let changed = false
  for (const entry of entries) {
    if (!Array.isArray(entry.fieldMappings) || !entry.fieldMappings.length) continue
    const fix = fixFor(entry.fieldMappings)
    if (!fix) {
      untouched.push(`${doc.title}: ${show(entry.fieldMappings)}`)
      continue
    }
    console.log(`${fix.name}  (${doc.title})\n  ALT: ${show(entry.fieldMappings)}\n  NEU: ${show(fix.now)}`)
    entry.fieldMappings = fix.now
    changed = true
  }
  if (changed) changes.push({ doc, content })
}
if (untouched.length) console.log(`\nUnverändert:\n  - ${untouched.join('\n  - ')}`)
console.log(`\n${changes.length} Vorlage(n) zu korrigieren.`)
if (!changes.length) process.exit(0)
if (!apply) {
  console.log('Nur Vorschau, nichts geändert. Zum Ausführen --apply anhängen.')
  process.exit(0)
}
const file = `dit-mappings-backup-${Date.now()}.json`
writeFileSync(file, JSON.stringify({ base, documents: changes.map((c) => c.doc) }, null, 2))
console.log(`Backup: ${file}`)
const failed = await patchAll(changes)
console.log(`${changes.length - failed} von ${changes.length} Vorlage(n) korrigiert.`)
process.exit(failed ? 1 : 0)

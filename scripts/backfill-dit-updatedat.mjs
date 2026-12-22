// Backfill: every DIT (type 0 / subType 1) whose content lacks `updatedAt`
// gets it stamped. selectDitEntries resolves competing DITs per source
// structure by the most recently saved (content.updatedAt); DITs created
// before that rule existed (migration 2026-12-21, older dashboard saves) have
// no such field and would never win — or worse, win randomly.
//
// Usage: node scripts/backfill-dit-updatedat.mjs --url https://docpouch.pantek.app --user admin --password '…'
// A JSON backup of every patched document is written next to the script.
import { writeFileSync } from 'node:fs'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, arr) => {
    if (arg.startsWith('--')) acc.push([arg.slice(2), arr[i + 1]])
    return acc
  }, []),
)
const base = args.url || 'http://localhost:3035'
const user = args.user || 'admin'
const password = args.password
if (!password) {
  console.error('Usage: node scripts/backfill-dit-updatedat.mjs --url <base> --user <user> --password <pw>')
  process.exit(1)
}

const jsonFetch = async (path, options = {}) => {
  const res = await fetch(base + path, options)
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`NON-JSON response at ${path} (HTTP ${res.status}): ${text.slice(0, 120)}`)
  }
}

const login = await jsonFetch('/users/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: user, password }),
})
if (!login.token) throw new Error('Login failed: ' + JSON.stringify(login).slice(0, 120))
const auth = { Authorization: 'Bearer ' + login.token, 'Content-Type': 'application/json' }

const docs = await jsonFetch('/docs/list', { headers: auth }).then((d) =>
  Array.isArray(d) ? d : d.documents || d.docs || [],
)
const dits = docs.filter((d) => d.type === 0 && d.subType === 1)
const targets = dits.filter((d) => !(d.content || {}).updatedAt)
console.log(`DITs: ${dits.length}, ohne content.updatedAt: ${targets.length}`)

if (!targets.length) {
  console.log('Nichts zu tun.')
  process.exit(0)
}

const stamp = new Date().toISOString()
const backup = { backfilledAt: stamp, base, documents: [] }
for (const doc of targets) {
  backup.documents.push(doc)
  const content = { ...doc.content, updatedAt: stamp }
  await jsonFetch('/docs/update/' + doc._id, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify({ content }),
  })
  console.log(`  gepatcht ${doc._id} (${doc.title || '?'}) → updatedAt ${stamp}`)
}
const backupFile = `dit-updatedat-backup-${base.replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/gi, '_')}-${Date.now()}.json`
writeFileSync(backupFile, JSON.stringify(backup, null, 2))
console.log('Backup:', backupFile)
console.log(`Fertig: ${targets.length} DIT(s) gestempelt.`)

// Stamp existing documents with their case (content.caseId) so case-scoped
// selection can see them. Identification is by the documented legacy
// convention: the case name appears in the document title. Structural types
// (0/x TDD/DIT/mappings) and the case document itself (98/x) are never
// stamped — DITs stay templates.
//
// Usage:
//   node scripts/stamp-case-docs.mjs --url https://docpouch.pantek.app \
//        --user admin --password '…' --case <caseDocId> --match 'PawCam'
// A JSON backup of every patched document is written next to the script.
import { writeFileSync } from 'node:fs'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, arr) => {
    if (arg.startsWith('--')) acc.push([arg.slice(2), arr[i + 1]])
    return acc
  }, []),
)
const base = args.url
const caseDocId = args.case
const match = String(args.match || '').toLowerCase()
if (!base || !caseDocId || !match || !args.password) {
  console.error(
    'Usage: node scripts/stamp-case-docs.mjs --url <base> --user <user> --password <pw> --case <caseDocId> --match <titleSubstring>',
  )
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
  body: JSON.stringify({ name: args.user, password: args.password }),
})
if (!login.token) throw new Error('Login failed: ' + JSON.stringify(login).slice(0, 120))
const auth = { Authorization: 'Bearer ' + login.token, 'Content-Type': 'application/json' }

const docs = await jsonFetch('/docs/list', { headers: auth }).then((d) =>
  Array.isArray(d) ? d : d.documents || d.docs || [],
)
const targets = docs.filter((d) => {
  if (String(d.title || '').toLowerCase().includes(match) === false) return false
  if (d.type === 98 || d.type === 0) return false // case itself + structural types
  const content = d.content || {}
  if (content.caseId) return false // already stamped
  return true
})
console.log(`Kandidaten (Titel ~ "${match}", ungestempelt, nicht-strukturell): ${targets.length}`)
for (const d of targets) console.log(`  - ${d.type}/${d.subType} | ${d.title}`)

if (!targets.length) {
  console.log('Nichts zu tun.')
  process.exit(0)
}

const backup = { stampedAt: new Date().toISOString(), base, caseDocId, documents: [] }
for (const doc of targets) {
  backup.documents.push(doc)
  const content = { ...(doc.content || {}), caseId: caseDocId }
  await jsonFetch('/docs/update/' + doc._id, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify({ content }),
  })
}
const backupFile = `case-stamp-backup-${String(base).replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/gi, '_')}-${Date.now()}.json`
writeFileSync(backupFile, JSON.stringify(backup, null, 2))
console.log('Backup:', backupFile)
console.log(`Fertig: ${targets.length} Dokument(e) auf caseId=${caseDocId} gestempelt.`)

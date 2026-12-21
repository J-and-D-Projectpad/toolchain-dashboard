// Read-only audit of a toolchain docPouch instance (reproduces the
// "Toolchain-Family" findings without changing anything).
// Usage: node scripts/audit-toolchain-instance.mjs --url http://localhost:3033 --user admin --password '…' [--export backup.zip]
import { writeFileSync, statSync } from 'node:fs'

const args = {}
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i]
  if (a === '--url') args.url = process.argv[++i]
  else if (a === '--user') args.user = process.argv[++i]
  else if (a === '--password') args.password = process.argv[++i]
  else if (a === '--export') args.export = process.argv[++i]
  else throw new Error('Unknown arg: ' + a)
}
const base = args.url.replace(/\/+$/, '')
async function jsonFetch(path, options) {
  const res = await fetch(base + path, options)
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`NON-JSON-Antwort bei ${path} (HTTP ${res.status}): ${text.slice(0, 120)}`)
  }
}
const login = await jsonFetch('/users/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: args.user, password: args.password }),
})
if (!login.token) throw new Error('Login failed: ' + JSON.stringify(login).slice(0, 120))
const auth = { Authorization: 'Bearer ' + login.token, 'Content-Type': 'application/json' }

const get = async (path) => jsonFetch(path, { headers: auth })
const version = await get('/version/check').catch(() => ({}))
const docs = await get('/docs/list').then(d => (Array.isArray(d) ? d : d.documents || d.docs || []))
const structures = await get('/structures/list').then(d => (Array.isArray(d) ? d : d.structures || []))

const byType = (t, s) => docs.filter(d => d.type === t && d.subType === s)
const typeName = (d) => `${d.type}/${d.subType}`
console.log('=== Instanz', base)
console.log('Version:', JSON.stringify(version.currentVersion || version), '| Dokumente:', docs.length, '| Strukturen:', structures.length)
console.log('Doc-Typen:', JSON.stringify(
  Object.entries(docs.reduce((t, d) => { const k = typeName(d); t[k] = (t[k] || 0) + 1; return t }, {}))
))

console.log('\n=== Befund 4: reservierte Strukturen vorhanden?')
for (const key of ['0/0', '0/1', '0/2', '0/3', '98/0', '99/77']) {
  const s = structures.find(x => x.type + '/' + x.subType === key)
  console.log(`  ${key}: ${s ? 'vorhanden (' + s.name + ', id ' + s._id + ')' : 'FEHLT'}`)
}

console.log('\n=== Befund 5: 99/77 publish-staging + Nutzung')
const s77 = structures.find(x => x.type === 99 && x.subType === 77)
console.log('  Struktur 99/77:', s77 ? `${s77.name} (id ${s77._id})` : 'FEHLT')
const docs77 = byType(99, 77)
console.log('  Dokumente auf 99/77:', docs77.length, docs77.map(d => d._id).join(', '))

console.log('\n=== Befund 1: dangling provenance auf 1Nq5BFbGZcSFsRok')
const dangling = docs.filter(d => (d.content?.sourceDocs || []).some(sd => sd.docId === '1Nq5BFbGZcSFsRok'))
console.log('  Dokumente mit Referenz:', dangling.length)
dangling.forEach(d => console.log(`   - ${d._id} [${typeName(d)}] "${(d.title || d.content?.title || '?').slice(0, 50)}"`))
console.log('  Quelle 1Nq5BFbGZcSFsRok existiert:', docs.some(d => d._id === '1Nq5BFbGZcSFsRok') ? 'JA' : 'NEIN (gelöscht)')
const current = docs.find(d => d._id === 'UdzZaG4SMvJ5tVpA')
console.log('  aktueller Input UdzZaG4SMvJ5tVpA:', current ? `vorhanden [${typeName(current)}] "${(current.title || current.content?.title || '?').slice(0, 60)}"` : 'NICHT GEFUNDEN')

console.log('\n=== Befund 2: TDDs (0/0) — Dubletten?')
byType(0, 0).forEach(d => console.log(`   - ${d._id} "${(d.content?.name || '?')}" url=${(d.content?.url || '—').slice(0, 60)}`))

console.log('\n=== Befund 3: DITs (0/1) und Import-Strings (0/2)')
console.log('  0/1 DITs:', byType(0, 1).length, '| 0/2 Import-Strings:', byType(0, 2).length)
byType(0, 1).forEach(d => console.log(`   - ${d._id} toolID=${(d.content?.toolID || '—').slice(0, 12)} structures=${JSON.stringify(d.content?.structures || []).slice(0, 80)}`))

console.log('\n=== Befund 6: Case-Dokumente (98/0) + dataFlow/documentsUsed')
const cases = byType(98, 0)
console.log('  98/0 Dokumente:', cases.length)
for (const c of cases) {
  const df = c.content?.dataFlow || []
  console.log(`   - ${c._id} "${(c.title || '?').slice(0, 50)}" | dataFlow-Einträge: ${df.length} | documentsUsed: ${JSON.stringify(c.content?.documentsUsed || null)}`)
  df.forEach((f, i) => console.log(`      df-${i}: ${JSON.stringify(f).slice(0, 140)}`))
}

console.log('\n=== Provenienz-Graph (sourceDocs-Kanten je Output-Doc, nur Daten-Docs):')
docs.filter(d => (d.content?.sourceDocs || []).length).forEach(d => {
  const edges = d.content.sourceDocs.map(sd => `${sd.tool || '?'}:${(sd.docId || '').slice(0, 8)}`).join(', ')
  console.log(`   - [${typeName(d)}] "${(d.title || d.content?.title || d._id).slice(0, 40)}" ← ${edges}`)
})

if (args.export) {
  console.log('\n=== Voll-Export nach', args.export)
  const res = await fetch(`${base}/database/export?scope=all&format=zip`, { headers: auth })
  if (!res.ok) throw new Error('Export fehlgeschlagen: HTTP ' + res.status)
  writeFileSync(args.export, Buffer.from(await res.arrayBuffer()))
  console.log('  Größe:', statSync(args.export).size, 'Bytes — Backup ok.')
}

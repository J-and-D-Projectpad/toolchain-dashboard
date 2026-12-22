// TEST DATA ONLY: gives every document without content.caseId the caseId of a
// dummy case, so the case-scoped tools can be tested with old documents.
//
//   node scripts/stamp-dummy-case.mjs --url <base> --user <admin>            preview, changes nothing
//   node scripts/stamp-dummy-case.mjs --url <base> --user <admin> --apply    creates the dummy case and stamps
//   node scripts/stamp-dummy-case.mjs --url <base> --user <admin> --undo <backup.json>
//
// The password is asked for (or read from DOCPOUCH_PASSWORD), never passed as an
// argument. Untouched: documents that already have a caseId, type 0 (TDD, DIT,
// mappings) and type 98 (cases). --apply writes a backup before the first change.
// --undo only removes the dummy caseId; later edits to the documents are kept.
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const CASE_NAME = 'Dummy-Testfall'
const argv = process.argv.slice(2)
const arg = (name) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}
const base = String(arg('url') || '').replace(/\/+$/, '')
const user = arg('user')
const apply = argv.includes('--apply')
const undoFile = arg('undo')
if (!base || !user || (argv.includes('--undo') && !undoFile) || (apply && undoFile)) {
  console.error('Usage: node scripts/stamp-dummy-case.mjs --url <base> --user <user> [--apply | --undo <backup.json>]')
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

const request = async (path, method = 'GET', body, token) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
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
const login = await request('/users/login', 'POST', { name: user, password })
if (!login?.token) throw new Error('Login fehlgeschlagen.')
const list = async () => {
  const d = await request('/docs/list', 'GET', undefined, login.token)
  return Array.isArray(d) ? d : d.documents || d.docs || []
}
const patch = (id, content) => request(`/docs/update/${id}`, 'PATCH', { content }, login.token)
// Stops nothing on a single failure; reports what could not be changed.
const each = async (docs, change) => {
  let failed = 0
  for (const doc of docs) {
    try {
      await patch(doc._id, change(doc.content))
    } catch (e) {
      failed++
      console.error(`  FEHLER ${doc._id} (${doc.title}): ${e.message}`)
    }
  }
  return failed
}

const docs = await list()

if (undoFile) {
  const backup = JSON.parse(readFileSync(undoFile, 'utf8'))
  if (backup.base !== base) throw new Error(`Das Backup gehört zu ${backup.base}, nicht zu ${base}.`)
  const ids = new Set(backup.documents.map((d) => d._id))
  const isStamped = (d) => ids.has(d._id) && d.content?.caseId === backup.caseDocId
  const targets = docs.filter(isStamped)
  await each(targets, ({ caseId: _removed, ...content }) => content)
  const left = (await list()).filter(isStamped).length
  console.log(`${targets.length - left} von ${targets.length} Dokument(en) zurückgesetzt.`)
  console.log(`Der Fall "${CASE_NAME}" bleibt bestehen; bei Bedarf im Dashboard löschen.`)
  process.exit(left ? 1 : 0)
}

const isObject = (c) => !!c && typeof c === 'object' && !Array.isArray(c)
const open = docs.filter((d) => d.type !== 0 && d.type !== 98 && !d.content?.caseId)
const targets = open.filter((d) => isObject(d.content))
console.log(`${targets.length} Dokument(e) ohne caseId:`)
for (const d of targets) console.log(`  - ${d.type}/${d.subType} | ${d.title}`)
if (open.length > targets.length) {
  console.log(`${open.length - targets.length} übersprungen (Inhalt ist kein Objekt).`)
}
if (!targets.length) process.exit(0)
if (!apply) {
  console.log('\nNur Vorschau, nichts geändert. Zum Ausführen --apply anhängen.')
  process.exit(0)
}

const existing = docs.find((d) => d.type === 98 && d.subType === 0 && d.content?.name === CASE_NAME)
const dummy =
  existing ||
  (await request(
    '/docs/create',
    'POST',
    {
      title: CASE_NAME,
      type: 98,
      subType: 0,
      content: { name: CASE_NAME, description: 'Nur zum Testen: alte Dokumente ohne Fall.', toolchain: null },
      shareWithGroup: false,
      shareWithDepartment: false,
      public: true
    },
    login.token
  ))
if (!dummy?._id) throw new Error('Der Dummy-Fall konnte nicht angelegt werden.')

const file = `dummy-case-backup-${Date.now()}.json`
writeFileSync(file, JSON.stringify({ base, caseDocId: dummy._id, documents: targets }, null, 2))
console.log(`\nBackup: ${file}`)
const failed = await each(targets, (content) => ({ ...content, caseId: dummy._id }))
console.log(`${targets.length - failed} von ${targets.length} Dokument(en) gestempelt.`)
console.log(`Tool testen mit:  ?case=${dummy._id}`)
process.exit(failed ? 1 : 0)

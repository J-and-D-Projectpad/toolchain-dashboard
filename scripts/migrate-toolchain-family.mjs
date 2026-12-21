#!/usr/bin/env node
// Executes the verified cleanup plan for the Toolchain-Family production
// instance (docpouch.pantek.app), step by step:
//   seed       — create missing reserved structures (0/1, 0/2, 0/3, 98/0)
//   dedup      — delete the 9 legacy "X Configuration" TDDs (0/0)
//   provenance — rewrite sourceDocs of the 4 dangling docs to UdzZaG4SMvJ5tVpA
//   dits       — materialise the 6 case dits as B-format 0/2 + 0/1 documents
//   verify     — re-run the audit essentials
// Every phase checks current state first and is resumable/idempotent.

import { writeFileSync, existsSync } from 'node:fs'

const args = process.argv.slice(2)
const phase = args[0] || 'verify'
const BASE = 'https://docpouch.pantek.app'
const USER = args[1] || 'admin'
const PASSWORD = args[2] || 'adminSecret'
const LEGACY_TDD_IDS = [
  '6REjDihM7nwG3zKM', '90YIw285dfbby4kK', 'OaJgVj5k1F7Clq64', 'TEYS9qBc6pLg11mk',
  'g0bTkAykPHE6iMOD', 'jh0OcSdPIYNytKJU', 'lSGLqOWArQG9ZuoS', 'oP6TAIH9833M4XeD',
  'tQNFkaMdjqgLtRUd',
]
const DANGLING_ID = '1Nq5BFbGZcSFsRok'
const CURRENT_ID = 'UdzZaG4SMvJ5tVpA'
const BACKUP_FILE = 'prod-deletion-backup-' + Date.now() + '.json'

async function api(path, method, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { json = text }
  if (!res.ok) throw new Error(`${method} ${path} → HTTP ${res.status}: ${JSON.stringify(json).slice(0, 200)}`)
  return json
}

let token = null
for (let i = 0; i < 14; i++) {
  try {
    token = (await api('/users/login', 'POST', { name: USER, password: PASSWORD })).token
    break
  } catch (e) {
    if (String(e.message).includes('HTTP 429') && i < 13) {
      console.log(`  429 — Login-Backoff 65s (Versuch ${i + 1}/14)`)
      await new Promise(r => setTimeout(r, 65000))
    } else throw e
  }
}
if (!token) throw new Error('Kein Token erhalten')
const docs = await api('/docs/list', 'GET', null, token)
const structures = await api('/structures/list', 'GET', null, token)
const structureByKey = (t, s) => structures.find(x => x.type === t && x.subType === s)

if (phase === 'seed') {
  const created = []
  if (!structureByKey(0, 2)) {
    const s = await api('/structures/create', 'POST', {
      name: 'Data Import String', type: 0, subType: 2, description: '',
      fields: [
        { name: 'templateName', displayName: 'Name of Template', type: 'string' },
        { name: 'incomingStructureId', displayName: 'ID of incoming structure', type: 'string' },
        { name: 'importString', displayName: 'Import String', type: 'string' },
      ],
    }, token)
    created.push('0/2 Data Import String → ' + s._id)
  }
  if (!structureByKey(0, 1)) {
    const s02 = structureByKey(0, 2)
    const s = await api('/structures/create', 'POST', {
      name: 'Data Import Template', type: 0, subType: 1,
      description: 'This document describes what data can be imported from which structures.',
      fields: [
        { name: 'toolID', displayName: 'ID of tool importing into', type: 'string' },
        { name: 'structures', displayName: 'Structures', type: 'array', items: s02?._id || 'string' },
      ],
    }, token)
    created.push('0/1 Data Import Template → ' + s._id)
  }
  if (!structureByKey(0, 3)) {
    const s = await api('/structures/create', 'POST', {
      name: 'Documents Flow Recommendation', type: 0, subType: 3,
      description: 'Recommended document flows between tool structures (declared-flow side of the flow view).',
      fields: [{ name: 'flows', displayName: 'Flows', type: 'array', items: 'object' }],
    }, token)
    created.push('0/3 Documents Flow Recommendation → ' + s._id)
  }
  if (!structureByKey(98, 0)) {
    const s = await api('/structures/create', 'POST', {
      name: 'Toolchain Case', type: 98, subType: 0,
      description: 'Dashboard case document (toolchain workspace, dataFlow, documentsUsed).',
      fields: [
        { name: 'name', displayName: 'Case name', type: 'string' },
        { name: 'description', displayName: 'Case description', type: 'string' },
        { name: 'toolchain', displayName: 'Toolchain workspace', type: 'object' },
      ],
    }, token)
    created.push('98/0 Toolchain Case → ' + s._id)
  }
  console.log(created.length ? 'Geseedet:\n  ' + created.join('\n  ') : 'Alle reservierten Strukturen vorhanden — nichts zu tun.')
} else if (phase === 'dedup') {
  const backup = { deletedAt: new Date().toISOString(), documents: [] }
  let deleted = 0
  for (const id of LEGACY_TDD_IDS) {
    const doc = docs.find(d => d._id === id)
    if (!doc) { console.log('  übersprungen (bereits weg):', id); continue }
    if (doc.content?.name) { console.log('  übersprungen (hat name — nicht mehr legacy):', id); continue }
    backup.documents.push(doc)
    await api('/docs/remove/' + id, 'DELETE', null, token)
    deleted++
    console.log('  gelöscht:', id, JSON.stringify(doc.content).slice(0, 90))
  }
  if (deleted) writeFileSync(BACKUP_FILE, JSON.stringify(backup, null, 2)), console.log('  Backup:', BACKUP_FILE)
  console.log(`Fertig: ${deleted} Legacy-TDD(s) gelöscht.`)
} else if (phase === 'provenance') {
  const targets = docs.filter(d => (d.content?.sourceDocs || []).some(sd => sd.docId === DANGLING_ID))
  if (!targets.length) { console.log('Keine dangling Referenzen mehr — nichts zu tun.'); process.exit(0) }
  const backup = { patchedAt: new Date().toISOString(), before: [] }
  for (const doc of targets) {
    backup.before.push({ id: doc._id, sourceDocs: doc.content.sourceDocs })
    const content = { ...doc.content, sourceDocs: doc.content.sourceDocs.map(sd => sd.docId === DANGLING_ID ? { ...sd, docId: CURRENT_ID } : sd) }
    await api('/docs/update/' + doc._id, 'PATCH', { content }, token)
    console.log(`  gepatcht ${doc._id} (${doc.title || '?'}): ${doc.content.sourceDocs.length} Einträge, dangling → ${CURRENT_ID}`)
  }
  writeFileSync('prod-provenance-backup-' + Date.now() + '.json', JSON.stringify(backup, null, 2))
  console.log('Backup der Alt-Quellen geschrieben. Fertig:', targets.length, 'Dokument(e).')
} else if (phase === 'dits') {
  const caseDoc = docs.find(d => d._id === 'twsndmaOHG4h2ekO')
  const dits = caseDoc?.content?.toolchain?.dits || []
  console.log('Case-DITs gefunden:', dits.length)
  const existing01 = docs.filter(d => d.type === 0 && d.subType === 1).map(d => d.title)
  const created = []
  for (const dit of dits) {
    const title = 'Data Import Template — ' + dit.name
    if (existing01.includes(title)) { console.log('  übersprungen (existiert):', title); continue }
    const srcStruct = structureByKey(dit.sourceType, dit.sourceSubType)
    if (!srcStruct) throw new Error(`Quellstruktur ${dit.sourceType}/${dit.sourceSubType} (${dit.sourceStructure}) nicht gefunden!`)
    const targetSlug = String(dit.targetTool || '').toLowerCase()
    const tdd = docs.find(d => d.type === 0 && d.subType === 0 && String(d.content?.url || '').toLowerCase().split('/tc/')[1]?.startsWith(targetSlug))
    if (!tdd) throw new Error(`Ziel-TDD für ${dit.targetTool} nicht gefunden!`)
    const s02 = await api('/docs/create', 'POST', {
      type: 0, subType: 2, title: 'Import Mapping — ' + dit.name,
      public: true, shareWithGroup: true, shareWithDepartment: true,
      content: {
        templateName: dit.name,
        incomingStructureId: srcStruct._id,
        fieldMappings: dit.mappings.map(m => ({ source: m.source, target: m.target })),
      },
    }, token)
    const s01 = await api('/docs/create', 'POST', {
      type: 0, subType: 1, title,
      public: true, shareWithGroup: true, shareWithDepartment: true,
      content: { toolID: tdd._id, structures: [s02._id] },
    }, token)
    created.push(`${dit.name} → 0/2 ${s02._id} (${dit.mappings.length} mappings) + 0/1 ${s01._id} (toolID ${tdd._id})`)
  }
  console.log(created.length ? 'Materialisiert:\n  ' + created.join('\n  ') : 'Alle Case-DITs bereits materialisiert.')
} else if (phase === 'verify') {
  const freshDocs = await api('/docs/list', 'GET', null, token)
  const freshStructs = await api('/structures/list', 'GET', null, token)
  const count = (t, s) => freshDocs.filter(d => d.type === t && d.subType === s).length
  console.log('Strukturen:', ['0/0', '0/1', '0/2', '0/3', '98/0'].map(k => k + '=' + (freshStructs.some(x => x.type + '/' + x.subType === k) ? 'JA' : 'FEHLT')).join(', '))
  console.log('Docs: 0/0=' + count(0, 0) + ' (soll: 12) | 0/1=' + count(0, 1) + ' (soll: 6) | 0/2=' + count(0, 2) + ' (soll: 6) | 98/0=' + count(98, 0) + ' (soll: 1)')
  const dangling = freshDocs.filter(d => (d.content?.sourceDocs || []).some(sd => sd.docId === DANGLING_ID)).length
  console.log('Dangling provenance (1Nq5BFbG…):', dangling, 'Dokumente (soll: 0)')
  console.log('Legacy-TDDs (namenlose 0/0):', freshDocs.filter(d => d.type === 0 && d.subType === 0 && !d.content?.name).length, '(soll: 0)')
} else if (phase === 'purge9977') {
  // 429-tolerant: Backoff bei Rate-Limit, Wiederholung bis Erfolg
  const apiRetry = async (path, method, body, token, tries = 14) => {
    for (let i = 0; i < tries; i++) {
      try {
        return await api(path, method, body, token)
      } catch (e) {
        if (String(e.message).includes('HTTP 429') && i < tries - 1) {
          console.log(`  429 — Backoff 65s (Versuch ${i + 1}/${tries})`)
          await new Promise(r => setTimeout(r, 65000))
        } else throw e
      }
    }
  }
  const relays = docs.filter(d => d.type === 99 && d.subType === 77)
  console.log('Relay-Dokumente auf 99/77:', relays.length)
  if (relays.length) {
    writeFileSync('prod-9977-backup-' + Date.now() + '.json', JSON.stringify(relays, null, 2))
    console.log('  Backup geschrieben (vor Löschung).')
  }
  for (const d of relays) {
    await apiRetry('/docs/remove/' + d._id, 'DELETE', null, token)
    console.log('  gelöscht:', d._id)
  }
  const s77 = structures.find(x => x.type === 99 && x.subType === 77)
  if (s77) {
    await apiRetry('/structures/remove/' + s77._id, 'DELETE', null, token)
    console.log('Struktur 99/77 gelöscht:', s77._id, '(' + s77.name + ')')
  } else {
    console.log('Struktur 99/77 nicht mehr vorhanden.')
  }
  console.log('Purge abgeschlossen.')
} else {
  throw new Error('Unknown phase: ' + phase)
}

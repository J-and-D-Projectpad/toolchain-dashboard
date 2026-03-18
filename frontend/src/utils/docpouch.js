// =============================================================================
// DocPouch Service
// Datei: src/utils/docpouch.js
// Methoden-Referenz: docpouch-client v0.8.14 src/index.ts
// =============================================================================

import DocPouchClient from 'docpouch-client'

const client = new DocPouchClient('https://docpouch.pantek.app', 443)

const savedToken = localStorage.getItem('authToken')
if (savedToken) {
    client.setToken(savedToken)
} else {
    console.log('ℹ️ Kein Token – Login erforderlich')
}

// =============================================================================
// AUTH
// =============================================================================
export async function login(username, password) {
    const data = await client.login({ name: username, password: password })
    localStorage.setItem('authToken', data.token)
    client.setToken(data.token)
    return data
}
export function logout() {
    localStorage.removeItem('authToken')
    client.setToken(null)
}
export function isLoggedIn() {
    return !!localStorage.getItem('authToken')
}

// =============================================================================
// DOCUMENTS
// client-Methoden: createDocument, listDocuments, fetchDocuments, updateDocument, removeDocument
// =============================================================================
export async function listDocuments()                    { return client.listDocuments() }
export async function fetchDocuments(type, subType)      { return client.fetchDocuments({ type, subType }) }
export async function createDocument(title, content)     { return client.createDocument({ title, content }) }
export async function updateDocument(id, title, content) { return client.updateDocument(id, { title, content }) }
export async function removeDocument(id)                 { return client.removeDocument(id) }
export async function deleteDocument(id)                 { return client.removeDocument(id) }

// loadDocuments: listet alle und filtert lokal (bewährt, wie original docpouchService.js)
export async function loadDocuments(type, subType) {
    console.log(`📂 loadDocuments(type=${type}, subType=${subType})`)
    const all = await client.listDocuments()
    console.log(`📂 Alle Dokumente: ${all.length}, filter auf type=${type} subType=${subType}`)
    const filtered = all.filter(doc =>
        doc.type === Number(type) && doc.subType === Number(subType)
    )
    console.log(`📂 Gefiltert: ${filtered.length} Dokumente`)
    return filtered
}
export async function saveDocument(title, type, subType, content) {
    // content muss ein String sein; shareWithGroup/Department sind Pflichtfelder
    const contentStr = typeof content === 'string' ? content : JSON.stringify(content)
    console.log('💾 saveDocument:', title, 'type:', type, 'subType:', subType)
    return client.createDocument({
        title,
        type,
        subType,
        content:             contentStr,
        shareWithGroup:      false,
        shareWithDepartment: false,
    })
}

// =============================================================================
// STRUCTURES
// client-Methoden: createStructure, getStructures, updateStructure, removeStructure
// =============================================================================
export async function listStructures()                        { return client.getStructures() }
// Server speichert als 'name', API erwartet 'title' – beide senden
export async function createStructure(title, fields)          { return client.createStructure({ title, name: title, fields }) }
export async function updateStructure(id, title, fields)      { return client.updateStructure(id, { title, name: title, fields }) }
export async function deleteStructure(id)                     { return client.removeStructure(id) }

// =============================================================================
// DOCUMENT TYPES
// client-Methoden: createType, getTypes, updateType, removeType
// =============================================================================
export async function getTypes()           { return client.getTypes() }
export async function createType(data)     { return client.createType(data) }
export async function updateType(data)     { return client.updateType(data) }
export async function removeType(id)       { return client.removeType(id) }

// =============================================================================
// JSON EXPORT / IMPORT (lokal)
// =============================================================================
export function exportToJSON(data, filename = 'export.json') {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}
export function importFromJSON() {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json'
        input.onchange = (e) => {
            const reader = new FileReader()
            reader.onload = (ev) => resolve(JSON.parse(ev.target.result))
            reader.onerror = reject
            reader.readAsText(e.target.files[0])
        }
        input.click()
    })
}

// Default export: roher Client (für setupDocPouch.js)
export default client
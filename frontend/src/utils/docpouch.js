// =============================================================================
// DocPouch Service
// Datei: frontend/src/utils/docpouch.js
// =============================================================================

import DocPouchClient from 'docpouch-client'

// Client-Instanz – einmal erstellen, überall verwenden
const client = new DocPouchClient('https://docpouch.pantek.app', 443)

// Token beim Start sofort setzen (falls bereits eingeloggt)
const savedToken = localStorage.getItem('authToken')
if (savedToken) {
    client.setToken(savedToken)
    console.log('✅ Token aus localStorage geladen')
} else {
    console.log('ℹ️ Kein Token gefunden – Login erforderlich')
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
// =============================================================================

export async function listDocuments()                    { return client.listDocuments() }
export async function fetchDocument(id)                  { return client.fetchDocument(id) }
export async function createDocument(title, content)     { return client.createDocument({ title, content }) }
export async function updateDocument(id, title, content) { return client.updateDocument(id, { title, content }) }
export async function removeDocument(id)                 { return client.removeDocument(id) }

// =============================================================================
// STRUCTURES
// =============================================================================

export async function listStructures() { return client.listStructures() }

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
// =============================================================================
// DocPouch Service
// Datei: src/utils/docpouch.js
// Methoden-Referenz: docpouch-client v0.8.14 src/index.ts
// =============================================================================

import DocPouchClient from 'docpouch-client'
import { resolveDocPouchUrl, getCachedUrl } from './docpouchUrl.js'

// URL einmalig beim Start ermitteln (lokal oder remote)
export const DOCPOUCH_URL = await resolveDocPouchUrl()
const client = new DocPouchClient(DOCPOUCH_URL)

// =============================================================================
// OIDC-Konfiguration
// client_id kommt aus register.mjs (einmalig ausführen)
// =============================================================================
export const OIDC_CONFIG = {
    issuer:      `${DOCPOUCH_URL}/oidc`,
    clientId:    'tTwflFjYsI8E4-vN6bG3wH29bKa9YpzVkJJFv2ExzVy',   // ← nach register.mjs ersetzen
    redirectUri: window.location.origin + '/Dashboard/',
    scope:       'openid profile email offline_access',
}

// =============================================================================
// AUTH – OIDC
// =============================================================================

/** Gibt true zurück wenn ein gültiges Token vorhanden ist */
export function isLoggedIn() {
    return !!client.getToken()
}

/** Bestehende OIDC-Session wiederherstellen (z.B. nach Seitenreload) */
export async function restoreSession() {
    if (client.restoreOidcSession()) {
        await client.ensureValidOidcToken()
        return true
    }
    return false
}

/** Nach Redirect von DocPouch: ?code= verarbeiten */
export async function handleOidcCallback() {
    const ok = await client.handleOidcCallback()
    if (ok) {
        // URL sauber machen (code aus der Adresszeile entfernen)
        window.history.replaceState({}, '', window.location.pathname)
    }
    return ok
}

/** Prüfen ob User gerade ausgeloggt wurde */
export function wasJustLoggedOut() {
    return client.wasJustLoggedOut()
}

/** Logout – leitet zu DocPouch /end_session weiter */
export async function logout() {
    await client.logout()
}

/** Liefert den aktuellen Bearer-Token */
export function getToken() {
    return client.getToken()
}

// Legacy JWT-Login (nicht mehr verwendet, bleibt für Kompatibilität)
export async function login(username, password) {
    const data = await client.login({ name: username, password: password })
    localStorage.setItem('authToken', data.token)
    client.setToken(data.token)
    return data
}

// =============================================================================
// DOCUMENTS
// client-Methoden: createDocument, listDocuments, fetchDocuments, updateDocument, removeDocument
// =============================================================================
export async function listDocuments()                    { return client.listDocuments() }
export async function fetchDocuments(type, subType)      { return client.fetchDocuments({ type, subType }) }
export async function createDocument(title, content)     { return client.createDocument({ title, content }) }
export async function updateDocument(id, data)           { return client.updateDocument(id, data) }
export async function removeDocument(id)                 { return client.removeDocument(id) }
export async function deleteDocument(id)                 { return client.removeDocument(id) }

// loadDocuments: filtert serverseitig über fetchDocuments
export async function loadDocuments(type, subType) {
    return client.fetchDocuments({ type: Number(type), subType: Number(subType) })
}
export async function saveDocument(title, type, subType, content) {
    return client.createDocument({
        title,
        type: Number(type),
        subType: Number(subType),
        content,
        shareWithGroup: false,
        shareWithDepartment: false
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

import DocPouchClient from 'docpouch-client'
import { resolveDocPouchUrl } from './docpouchUrl.js'

export const DOCPOUCH_URL = await resolveDocPouchUrl()
const client = new DocPouchClient(DOCPOUCH_URL)

export const OIDC_CONFIG = {
    issuer:      `${DOCPOUCH_URL}/oidc`,
    clientId:    'l3z_SRTRqJK_k4BGgSSbZA2vU_auiEBN6vuMUK78r_i',
    redirectUri: window.location.origin + '/Dashboard/',
    scope:       'openid profile email offline_access',
}

export async function listDocuments()                    { return client.listDocuments() }
export async function loadDocuments(type, subType) {
    const all = await client.listDocuments()
    return all.filter(doc => doc.type === Number(type) && doc.subType === Number(subType))
}
export async function saveDocument(title, type, subType, content) {
    return client.createDocument({
        title,
        type: Number(type),
        subType: Number(subType),
        content,
        shareWithGroup: false,
        shareWithDepartment: false,
        public: false
    })
}
export async function updateDocument(id, data)           { return client.updateDocument(id, data) }
export async function deleteDocument(id)                 { return client.removeDocument(id) }

export async function listStructures()                   { return client.getStructures() }
export async function createStructure(title, fields)     { return client.createStructure({ title, name: title, fields }) }
export async function updateStructure(id, title, fields) { return client.updateStructure(id, { title, name: title, fields }) }
export async function deleteStructure(id)                { return client.removeStructure(id) }

export async function getTypes() {
    try { return await client.getTypes() ?? [] }
    catch { return [] }
}
export async function createType(data) {
    try { return await client.createType(data) }
    catch {} // Methode ggf. nicht im Client vorhanden
}

export default client

import docPouchClient from 'docpouch-client'

const client = new docPouchClient('http://localhost:3030', 3030)

// ── Login ──────────────────────────────────────────────
export const login = async (username, password) => {
    const response = await client.login({ name: username, password: password })
    if (response) {
        client.setToken(response.token)
        console.log('DocPouch Login erfolgreich')
        return true
    }
    return false
}

// ── Data Structures ────────────────────────────────────
export const listStructures = async () => {
    return await client.getStructures()
}

export const listDocumentTypes = async () => {
    return await client.getTypes()
}

export const deleteDocument = async (id) => {
    return await client.removeDocument(id)
}

// ── Dokumente ──────────────────────────────────────────
export const saveDocument = async (title, type, subType, data) => {
    const payload = {
        type: type,
        subType: subType,
        title: title,
        content: data,
        shareWithGroup: false,
        shareWithDepartment: false
    }
    console.log('Payload:', JSON.stringify(payload))
    return await client.createDocument(payload)
}

export const loadDocuments = async (type, subType) => {
    const all = await client.listDocuments()
    return all.filter(doc =>
        doc.type === Number(type) &&
        doc.subType === Number(subType)
    )
}

export const updateDocument = async (id, data) => {
    return await client.updateDocument(id, { content: data })
}

export default client
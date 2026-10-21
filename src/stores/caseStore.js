import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { loadDocuments, saveDocument, updateDocument, removeDocument } from '../services/docpouchService.js'

const STORAGE_KEY = 'toolchain-cases'
const CASE_DOC_TYPE = 98
const CASE_DOC_SUBTYPE = 0

const DEFAULT_CASE = {
    id: 'pawcam',
    name: 'PawCam',
    description: 'Standard toolchain for the PawCam case study',
    docId: null
}

function saveToStorage(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

function loadFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? JSON.parse(raw) : null
    } catch { return null }
}

export const useCaseStore = defineStore('cases', () => {
    const cases = ref([])
    const activeCaseId = ref(localStorage.getItem('activeCaseId') || DEFAULT_CASE.id)
    const loading = ref(false)
    const error = ref(null)

    const activeCase = computed(() =>
        cases.value.find(c => c.id === activeCaseId.value) || cases.value[0] || null
    )

    watch(activeCaseId, (id) => {
        if (id) localStorage.setItem('activeCaseId', id)
        else localStorage.removeItem('activeCaseId')
    })

    let syncPromise = null

    function loadCases() {
        const stored = loadFromStorage()
        if (stored && stored.length) {
            cases.value = stored
        } else {
            cases.value = [DEFAULT_CASE]
            saveToStorage(cases.value)
        }
        if (!activeCaseId.value) {
            activeCaseId.value = cases.value[0]?.id || DEFAULT_CASE.id
        }
        // DocPouch-Sync im Hintergrund; wer die Daten aus DocPouch braucht, wartet mit whenSynced()
        syncPromise = syncWithDocPouch()
        return syncPromise
    }

    // Wartet, bis die Cases aus DocPouch geladen sind (sofort fertig, wenn noch kein Sync lief)
    function whenSynced() {
        return syncPromise || Promise.resolve()
    }

    async function syncWithDocPouch() {
        loading.value = true
        error.value = null
        let docs = []
        try {
            docs = await loadDocuments(CASE_DOC_TYPE, CASE_DOC_SUBTYPE)
        } catch (e) {
            console.warn('caseStore: loadDocuments fehlgeschlagen, nur lokale Cases:', e.message)
            loading.value = false
            return
        }

        const parsed = docs.map(doc => {
            const content = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
            return { docId: doc._id, id: doc._id, ...content }
        })

        if (!parsed.length) {
            try {
                const doc = await saveDocument('PawCam', CASE_DOC_TYPE, CASE_DOC_SUBTYPE, {
                    name: 'PawCam', description: DEFAULT_CASE.description, toolchain: null
                })
                const newCase = { docId: doc._id, id: doc._id, name: 'PawCam', description: DEFAULT_CASE.description, toolchain: null }
                parsed.push(newCase)
            } catch (e) {
                console.warn('caseStore: PawCam in DocPouch anlegen fehlgeschlagen:', e.message)
            }
        }

        if (parsed.length) {
            // Merge: lokale Cases + DocPouch-Cases (ohne Duplikate)
            const existingIds = new Set(cases.value.map(c => c.id))
            for (const c of parsed) {
                if (!existingIds.has(c.id)) {
                    cases.value.push(c)
                    existingIds.add(c.id)
                } else {
                    // DocPouch ist massgebend: Name, Beschreibung und Toolchain übernehmen
                    const local = cases.value.find(l => l.id === c.id)
                    if (local) Object.assign(local, c)
                }
            }
            saveToStorage(cases.value)
        }

        loading.value = false
    }

    async function createCase(name, description = '', toolchainData = null) {
        const newCase = {
            id: 'case-' + Date.now(),
            name, description, toolchain: toolchainData, docId: null
        }
        cases.value.push(newCase)
        activeCaseId.value = newCase.id
        saveToStorage(cases.value)

        try {
            const doc = await saveDocument(name, CASE_DOC_TYPE, CASE_DOC_SUBTYPE, {
                name, description, toolchain: toolchainData
            })
            newCase.docId = doc._id
            newCase.id = doc._id
            saveToStorage(cases.value)
        } catch (e) {
            console.warn('caseStore: Case in DocPouch anlegen fehlgeschlagen:', e.message)
        }
        return newCase
    }

    async function updateCase(caseObj) {
        const idx = cases.value.findIndex(c => c.id === caseObj.id)
        if (idx !== -1) cases.value[idx] = { ...cases.value[idx], ...caseObj }
        saveToStorage(cases.value)

        if (caseObj.docId) {
            try {
                await updateDocument(caseObj.docId, {
                    _id: caseObj.docId,
                    content: { name: caseObj.name, description: caseObj.description, toolchain: caseObj.toolchain },
                    type: CASE_DOC_TYPE, subType: CASE_DOC_SUBTYPE,
                    title: `Case — ${caseObj.name}`, public: true
                })
            } catch (e) {
                console.warn('caseStore: Update in DocPouch fehlgeschlagen:', e.message)
            }
        }
    }

    async function saveToolchain(toolchainData, caseId = null) {
        const c = (caseId ? cases.value.find(x => x.id === caseId) : null)
            || activeCase.value
        if (!c) return
        c.toolchain = toolchainData
        await updateCase(c)
    }

    async function deleteCase(caseObj) {
        cases.value = cases.value.filter(c => c.id !== caseObj.id)
        if (activeCaseId.value === caseObj.id) {
            activeCaseId.value = cases.value.length ? cases.value[0].id : null
        }
        saveToStorage(cases.value)

        if (caseObj.docId) {
            try { await removeDocument(caseObj.docId) } catch {}
        }
    }

    return {
        cases, activeCaseId, activeCase, loading, error,
        loadCases, whenSynced, createCase, updateCase, saveToolchain, deleteCase
    }
})

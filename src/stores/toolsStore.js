// src/stores/toolsStore.js
// Lädt Tool-Definitionen dynamisch aus DocPouch (type=0, subType=0).
// Kein Hardcoding – neue Tools = neues Dokument in DocPouch.

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { loadDocuments } from '../services/docpouchService.js'

// DocPouch-Typ für Tool-Konfigurationen
export const TOOL_DOC_TYPE    = 0
export const TOOL_DOC_SUBTYPE = 0

export const useToolsStore = defineStore('tools', () => {

    const tools   = ref([])
    const loading = ref(false)
    const error   = ref(null)

    const loadTools = async () => {
        loading.value = true
        error.value   = null
        try {
            const docs = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
            tools.value = docs.map(doc => {
                const content = typeof doc.content === 'string'
                    ? JSON.parse(doc.content)
                    : doc.content
                return {
                    docId: doc._id,   // DocPouch-ID für spätere Updates
                    ...content        // id, name, icon, link, type, week, ...
                }
            })
        } catch (e) {
            error.value = e.message
            console.error('toolsStore: Fehler beim Laden:', e)
        } finally {
            loading.value = false
        }
    }

    return { tools, loading, error, loadTools }
})

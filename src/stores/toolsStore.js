import { defineStore } from 'pinia'
import { ref } from 'vue'
import { loadDocuments } from '../services/docpouchService.js'
import toolsData from '../data/management-tools.json'

export const TOOL_DOC_TYPE    = 0
export const TOOL_DOC_SUBTYPE = 0

export const TOOL_MANAGER_ID = 11
export const isToolManager = (t) =>
  t && (t.id === TOOL_MANAGER_ID || (t.name || '').toLowerCase() === 'toolmanager')

const normalizeUrl = (u) => (u || '').replace(/\/+$/, '')

export const useToolsStore = defineStore('tools', () => {

    const tools   = ref([])
    const loading = ref(false)
    const error   = ref(null)

    const loadTools = async () => {
        loading.value = true
        error.value   = null
        try {
            const docs = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
            if (docs.length) {
                const regByUrl = new Map()
                toolsData.tools.forEach(t => regByUrl.set(normalizeUrl(t.toolUrl), t))
                tools.value = docs.map(doc => {
                    const content = typeof doc.content === 'string'
                        ? JSON.parse(doc.content)
                        : doc.content
                    const reg = regByUrl.get(normalizeUrl(content.toolUrl || content.url))
                    return {
                        docId: doc._id,
                        ...(reg || {}),
                        ...content
                    }
                })
            } else {
                fallbackToJson()
            }
        } catch (e) {
            error.value = e.message
            console.warn('toolsStore: DocPouch nicht erreichbar, lade lokal:', e.message)
            fallbackToJson()
        } finally {
            loading.value = false
        }
    }

    function fallbackToJson() {
        tools.value = toolsData.tools.map(t => ({ ...t }))
        console.log('toolsStore: ' + tools.value.length + ' Tools aus management-tools.json geladen')
    }

    return { tools, loading, error, loadTools }
})

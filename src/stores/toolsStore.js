import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loadDocuments } from '../services/docpouchService.js'
import toolsData from '../data/management-tools.json'
import { toolUrlFromSlug, slugFromUrl, canonicalToolUrl } from '../utils/toolBase.js'

export const TOOL_DOC_TYPE    = 0
export const TOOL_DOC_SUBTYPE = 0

export const TOOL_MANAGER_ID = 11
export const isToolManager = (t) =>
  t && (t.id === TOOL_MANAGER_ID || (t.name || '').toLowerCase() === 'toolmanager')

export const isDashboardTool = (t) =>
  t && ((t.name || '').toLowerCase().includes('dashboard') ||
    /\/dashboard\/?$/i.test(t.url || t.toolUrl || ''))

// Konfig-Docs (content.tool + assignments, aber KEIN content.url) mischen sich
// sonst über die toolUrl-Merge-Logik mit rein und erzeugen Duplikate.
const isConfigDoc = (t) =>
  !!(t && t.tool && !t.url)

function enrichTool(t) {
    // Tool-URL dynamisch aus dem Slug (Deploy-Ort) – keine hartkodierte Domain.
    // Nur falls kein Slug vorhanden ist, wird eine ggf. hinterlegte absolute URL genutzt.
    const toolUrl = t.slug
        ? toolUrlFromSlug(t.slug)
        : (t.url && /^https?:\/\//i.test(t.url)) ? t.url
        : (t.toolUrl && /^https?:\/\//i.test(t.toolUrl)) ? t.toolUrl
        : ''
    const link = (t.link && /^https?:\/\//i.test(t.link)) ? t.link : (t.link || toolUrl)
    return { ...t, toolUrl: canonicalToolUrl(toolUrl), link: canonicalToolUrl(link) }
}

export const useToolsStore = defineStore('tools', () => {

    const tools   = ref([])
    const loading = ref(false)
    const error   = ref(null)

    // Registrierte Tools: dedupliziert, ohne Dashboard/ToolManager/Konfig-Docs.
    // (Konfig-Docs (content.assignments) und das Dashboard mischen sich sonst
    // über die toolUrl-Merge-Logik mit rein und erzeugen Duplikate.)
    const registeredTools = computed(() => {
        const seen = new Set()
        return tools.value.filter((t) => {
            if (!t || !t.id) return false
            if (isConfigDoc(t)) return false
            if (isDashboardTool(t)) return false
            if (isToolManager(t)) return false
            if (seen.has(t.id)) return false
            seen.add(t.id)
            return true
        })
    })

    const loadTools = async () => {
        loading.value = true
        error.value   = null
        try {
            const docs = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
            if (docs.length) {
                const regBySlug = new Map()
                toolsData.tools.forEach(t => regBySlug.set(t.slug, t))
                tools.value = docs.map(doc => {
                    const content = typeof doc.content === 'string'
                        ? JSON.parse(doc.content)
                        : doc.content
                    const slug = slugFromUrl(content.url || content.toolUrl) || content.slug
                    const reg = (slug && regBySlug.get(slug)) || null
                    return enrichTool({ docId: doc._id, ...(reg || {}), ...content })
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
        tools.value = toolsData.tools.map(t => enrichTool({ ...t }))
        console.log('toolsStore: ' + tools.value.length + ' Tools aus management-tools.json geladen')
    }

    return { tools, registeredTools, loading, error, loadTools }
})

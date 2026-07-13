// src/composables/useLogbookEntry.js
// Einmalig in jede Tool-View importieren – erkennt den Tool-Namen automatisch.

import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLogbookStore } from '../stores/logbookStore.js'
import toolsData from '../data/management-tools.json'

export function useLogbookEntry() {
    const route   = useRoute()
    const logbook = useLogbookStore()

    onMounted(() => {
        // Tool-Name aus management-tools.json per Route-Pfad ermitteln
        // z.B. route.path === '/swot' → findet { name: 'SWOT', link: '/swot', ... }
        const tool     = toolsData.tools.find(t => t.link === route.path)
        const toolName = tool?.name ?? route.name ?? 'Unbekannt'
        logbook.addEntry(toolName, route.query.docId ?? null)
    })
}

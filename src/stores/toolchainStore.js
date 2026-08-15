// src/stores/toolchainStore.js
// Speichert die Toolchain pro Case (im localStorage + DocPouch via caseStore).

import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useToolchainStore = defineStore('toolchain', () => {

    // ── State ────────────────────────────────────────────────
    const placedTools   = ref([])
    const connections   = ref([])
    const dataFlow      = ref([])    // Datenfluss-Mappings je Verbindung
    const documentsUsed = ref({})    // Nachvollziehbarkeit: [instanceId] -> {docId, importedFrom:[...]}
    const runs          = ref([])         // Run-Reports (chainRunner)
    const nextId        = ref(1)
    const nextConnId    = ref(1)
    const chainDoc      = ref(null)   // Letztes ausgeführtes Gesamtdokument
    let _currentCaseId  = null

    function storageKey() {
        return 'toolchain-workspace-' + (_currentCaseId || 'default')
    }

    // ── Laden aus localStorage ───────────────────────────────
    const loadForCase = (caseId) => {
        _currentCaseId = caseId
        const key = storageKey()
        try {
            const raw = localStorage.getItem(key)
            if (raw) {
                const saved = JSON.parse(raw)
                placedTools.value  = saved.placedTools  || []
                connections.value  = (saved.connections || []).map(c => {
                    // Kopien von startTool/endTool (alter Persistenzstand) sind veraltet –
                    // die Zeichnung ist jetzt rein ID-basiert.
                    const { startTool, endTool, ...rest } = c
                    return rest
                })
                dataFlow.value     = saved.dataFlow     || []
                documentsUsed.value= saved.documentsUsed || {}
                runs.value         = saved.runs        || []
                nextId.value       = saved.nextId       || 1
                nextConnId.value   = saved.nextConnId   || 1
            } else {
                placedTools.value  = []
                connections.value  = []
                dataFlow.value     = []
                documentsUsed.value= {}
                nextId.value       = 1
                nextConnId.value   = 1
            }
        } catch (e) {
            console.warn('Toolchain konnte nicht geladen werden:', e)
        }
    }

    // ── Speichern in localStorage ────────────────────────────
    const save = () => {
        if (!_currentCaseId) return
        try {
            localStorage.setItem(storageKey(), JSON.stringify({
                placedTools:  placedTools.value,
                connections:  connections.value,
                runs:         runs.value,
                dataFlow:     dataFlow.value,
                documentsUsed: documentsUsed.value,
                nextId:       nextId.value,
                nextConnId:   nextConnId.value,
                savedAt:      new Date().toISOString()
            }))
        } catch (e) {
            console.warn('Toolchain konnte nicht gespeichert werden:', e)
        }
    }

    // Auto-save: bei jeder Änderung sofort speichern
    watch([placedTools, connections, dataFlow, documentsUsed], save, { deep: true })

    // ── Actions ──────────────────────────────────────────────
    const addTool = (tool) => {
        const newTool = {
            ...tool,
            instanceId: nextId.value++,
            x: 40 + (placedTools.value.length % 4) * 180,
            y: 40 + Math.floor(placedTools.value.length / 4) * 140
        }
        placedTools.value.push(newTool)
        return newTool
    }

    const removeTool = (instanceId) => {
        connections.value = connections.value.filter(
            c => c.startId !== instanceId && c.endId !== instanceId
        )
        placedTools.value = placedTools.value.filter(t => t.instanceId !== instanceId)
    }

    const clearAll = () => {
        placedTools.value = []
        connections.value = []
        dataFlow.value    = []
        documentsUsed.value = {}
        nextId.value      = 1
        nextConnId.value  = 1
    }

    // ── Data Flow ────────────────────────────────────────────
    // mapping: { id, sourceInstanceId, targetInstanceId,
    //            mappings: [ { sourceStructure, targetField, fieldMappings:[{source,target}], forwarded } ] }
    const addDataFlowMapping = (mapping) => {
        dataFlow.value.push({ id: 'df-' + (dataFlow.value.length + 1) + '-' + Date.now(), ...mapping })
    }
    const removeDataFlowMapping = (id) => {
        dataFlow.value = dataFlow.value.filter(m => m.id !== id)
    }
    const setDataFlow = (mappings) => { dataFlow.value = mappings }

    // ── Nachvollziehbarkeit ──────────────────────────────────
    // info: { toolName, docId, importedFrom: [{sourceInstanceId, sourceDocId, sourceToolName, at}] }
    const recordDocumentsUsed = (instanceId, info) => {
        documentsUsed.value = {
            ...documentsUsed.value,
            [instanceId]: { ...(documentsUsed.value[instanceId] || {}), ...info }
        }
    }

    const addConnection = (from, to) => {
        console.log('[store.addConnection] from:', from?.name, from?.instanceId, '→ to:', to?.name, to?.instanceId)
        if (!from || !to) { console.warn('[store.addConnection] ABBRUCH: from oder to ist undefined!'); return }
        if (from.instanceId === to.instanceId) { console.warn('[store.addConnection] ABBRUCH: gleiche Kachel'); return }
        const exists = connections.value.some(
            c => (c.startId === from.instanceId && c.endId === to.instanceId) ||
                (c.startId === to.instanceId   && c.endId === from.instanceId)
        )
        if (exists) { console.warn('[store.addConnection] ABBRUCH: Verbindung existiert bereits'); return }
        // Nur Anker-IDs speichern (keine Objekt-Snapshots): Die Zeichnung löst
        // startId/endId zur Laufzeit über placedTools auf, so bleiben Linien und
        // Kacheln auch nach Load/Drag/Beispiel-Load synchron.
        connections.value.push({
            id:      nextConnId.value++,
            startId: from.instanceId,
            endId:   to.instanceId,
        })
        console.log('[store.addConnection] ✅ Verbindung gespeichert, total:', connections.value.length)
    }

    const setRuns = (plan) => { runs.value = [plan, ...runs.value].slice(0, 10) }

    const removeConnection = (id) => {
        connections.value = connections.value.filter(c => c.id !== id)
    }

    const setChainDoc = (doc) => {
        chainDoc.value = doc
        // Auch im localStorage persistieren
        try { localStorage.setItem('toolchain-chaindoc', JSON.stringify(doc)) } catch {}
    }

    const loadChainDoc = () => {
        try {
            const raw = localStorage.getItem('toolchain-chaindoc')
            if (raw) chainDoc.value = JSON.parse(raw)
        } catch {}
    }

    loadChainDoc()

    // Empfiehlt die nächsten sinnvollen Tools nach dem zuletzt platzierten
    // (einfache Heuristik: nächste Woche(n) laut Lehrplan, noch nicht in der Chain)
    const getSuggestions = (allTools, limit = 3) => {
        const last = placedTools.value.at(-1)
        if (!last) return []

        const placedIds = new Set(placedTools.value.map(t => t.id))
        const candidates = allTools
            .filter(t => !placedIds.has(t.id))
            .sort((a, b) => (a.week ?? 99) - (b.week ?? 99))

        const afterLast = candidates.filter(t => (t.week ?? 0) > (last.week ?? 0))
        return (afterLast.length ? afterLast : candidates).slice(0, limit)
    }

    return {
<<<<<<< HEAD
        placedTools, connections, runs, setRuns, nextId, nextConnId, chainDoc,
=======
        placedTools, connections, dataFlow, documentsUsed, nextId, nextConnId, chainDoc,
>>>>>>> 63d9c9c6 (feat(phase1): dataFlow + documentsUsed model in toolchain doc, Data Flow button + view)
        addTool, removeTool, clearAll,
        addConnection, removeConnection,
        addDataFlowMapping, removeDataFlowMapping, setDataFlow, recordDocumentsUsed,
        setChainDoc, loadChainDoc,
        getSuggestions,
        save, loadForCase
    }
})

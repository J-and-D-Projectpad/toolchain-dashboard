// src/stores/toolchainStore.js
// Speichert die Toolchain pro Case (im localStorage + DocPouch via caseStore).

import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useCaseStore } from './caseStore.js'

export const useToolchainStore = defineStore('toolchain', () => {

    // ── Standard-Datenfluss für die PawCam-Kette (Beispiel + Default) ──
    // sourceTool/targetTool sind Namens-Schlüssel, die auf platzierte Instanzen gemappt werden.
    const DEFAULT_DATA_FLOW = [
        {
            sourceTool: 'Vision', targetTool: 'PESTEL',
            sourceStructure: 'VMCV-normativeCore', sourceType: 1, sourceSubType: 0,
            targetField: 'description',
            fieldMappings: [{ source: 'mission', target: 'description' }],
            forwarded: true,
        },
        {
            sourceTool: 'PESTEL', targetTool: 'SWOT',
            sourceStructure: 'PESTLE Stakeholder Input', sourceType: 11, sourceSubType: 1,
            targetField: 'opportunities',
            fieldMappings: [
                { source: 'political', target: 'opportunities' },
                { source: 'economic', target: 'opportunities' },
                { source: 'social', target: 'opportunities' },
                { source: 'technological', target: 'opportunities' },
                { source: 'environmental', target: 'opportunities' },
                { source: 'legal', target: 'opportunities' },
            ],
            forwarded: false,
        },
        {
            sourceTool: 'SWOT', targetTool: 'TOWS',
            sourceStructure: 'SWOT', sourceType: 3, sourceSubType: 0,
            targetField: 'swotFactors',
            fieldMappings: [
                { source: 'strengths', target: 'swotFactors' },
                { source: 'weaknesses', target: 'swotFactors' },
                { source: 'opportunities', target: 'swotFactors' },
                { source: 'threats', target: 'swotFactors' },
            ],
            forwarded: false,
        },
        {
            sourceTool: 'TOWS', targetTool: 'DistanceCore',
            sourceStructure: 'TOWS Analysis', sourceType: 2, sourceSubType: 0,
            targetField: 'opportunities',
            fieldMappings: [{ source: 'strategies', target: 'opportunities' }],
            forwarded: false,
        },
        {
            sourceTool: 'DistanceCore', targetTool: 'TAMSAMSOM',
            sourceStructure: 'DistanceCore-Mapper', sourceType: 4, sourceSubType: 0,
            targetField: 'marketDefinition',
            fieldMappings: [
                { source: 'customerSegments', target: 'targetText' },
                { source: 'geographies', target: 'filterText' },
                { source: 'products', target: 'marketName' },
            ],
            forwarded: false,
        },
    ]

    // ── Standard-DITs (Data Import Templates) für die PawCam-Kette (Beispiel) ──
    // Beschreiben, welche Datenstruktur welches Tool importiert und WIE (source->target).
    const DEFAULT_DITS = [
        {
            name: 'PESTEL ← Vision (mission)',
            sourceTool: 'Vision', sourceStructure: 'VMCV-normativeCore', sourceType: 1, sourceSubType: 0,
            targetTool: 'PESTEL',
            mappings: [{ source: 'mission', target: 'description' }],
        },
        {
            name: 'SWOT ← PESTEL (external factors)',
            sourceTool: 'PESTEL', sourceStructure: 'PESTLE Stakeholder Input', sourceType: 11, sourceSubType: 1,
            targetTool: 'SWOT',
            mappings: [
                { source: 'political', target: 'opportunities' },
                { source: 'economic', target: 'opportunities' },
                { source: 'social', target: 'opportunities' },
                { source: 'technological', target: 'opportunities' },
                { source: 'environmental', target: 'opportunities' },
                { source: 'legal', target: 'opportunities' },
            ],
        },
        {
            name: 'TOWS ← SWOT (all factors)',
            sourceTool: 'SWOT', sourceStructure: 'SWOT', sourceType: 3, sourceSubType: 0,
            targetTool: 'TOWS',
            mappings: [
                { source: 'strengths', target: 'swotFactors' },
                { source: 'weaknesses', target: 'swotFactors' },
                { source: 'opportunities', target: 'swotFactors' },
                { source: 'threats', target: 'swotFactors' },
            ],
        },
        {
            name: 'DistanceCore ← TOWS (strategies)',
            sourceTool: 'TOWS', sourceStructure: 'TOWS Analysis', sourceType: 2, sourceSubType: 0,
            targetTool: 'DistanceCore',
            mappings: [{ source: 'strategies', target: 'opportunities' }],
        },
        {
            name: 'TAMSAMSOM ← DistanceCore (market)',
            sourceTool: 'DistanceCore', sourceStructure: 'DistanceCore-Mapper', sourceType: 4, sourceSubType: 0,
            targetTool: 'TAMSAMSOM',
            mappings: [
                { source: 'customerSegments', target: 'targetText' },
                { source: 'geographies', target: 'filterText' },
                { source: 'products', target: 'marketName' },
            ],
        },
    ]

    const toolKeyword = (name) => {
        const n = (name || '').toLowerCase()
        if (n.includes('vision')) return 'Vision'
        if (n.includes('pestel') || n.includes('pestle')) return 'PESTEL'
        if (n.includes('swot')) return 'SWOT'
        if (n.includes('tows')) return 'TOWS'
        if (n.includes('distance')) return 'DistanceCore'
        if (n.includes('tam')) return 'TAMSAMSOM'
        return null
    }

    // Wendet den Standard-Datenfluss auf die platzierten Instanzen an (nur wenn noch leer).
    const applyDefaultDataFlow = () => {        const nameToInstance = {}
        placedTools.value.forEach((t) => {
            const k = toolKeyword(t.name)
            if (k && nameToInstance[k] == null) nameToInstance[k] = t.instanceId
        })
        let added = 0
        DEFAULT_DATA_FLOW.forEach((df) => {
            const src = nameToInstance[df.sourceTool]
            const tgt = nameToInstance[df.targetTool]
            if (src == null || tgt == null) return
            const exists = dataFlow.value.some((m) =>
                m.sourceInstanceId === src && m.targetInstanceId === tgt &&
                m.sourceStructure === df.sourceStructure && m.targetField === df.targetField)
            if (exists) return
            dataFlow.value.push({
                id: 'df-' + (dataFlow.value.length + 1) + '-' + Date.now(),
                sourceInstanceId: src,
                targetInstanceId: tgt,
                sourceToolName: df.sourceTool,
                targetToolName: df.targetTool,
                sourceStructure: df.sourceStructure,
                sourceType: df.sourceType,
                sourceSubType: df.sourceSubType,
                targetField: df.targetField,
                forwarded: df.forwarded,
                fieldMappings: df.fieldMappings,
            })
            added++
        })
        return added
    }

    // Legt die Standard-DITs (Beispiel) an, wenn noch keine existieren.
    const applyDefaultDits = () => {
        let added = 0
        DEFAULT_DITS.forEach((dit) => {
            const exists = dits.value.some((d) =>
                d.sourceTool === dit.sourceTool && d.targetTool === dit.targetTool &&
                d.sourceStructure === dit.sourceStructure)
            if (exists) return
            dits.value.push({ id: 'dit-' + (nextDitId.value++) + '-' + Date.now(), ...dit })
            added++
        })
        return added
    }

    // Baut die komplette PawCam-Beispiel-Toolchain auf (setzt vorherige Links zurück):
    // platziert die 6 Kettenglieder, verbindet sie und legt den Standard-Datenfluss an.
    const buildExampleToolchain = (allTools) => {
        const pick = (key) => allTools.find((t) => toolKeyword(t.name) === key)
        const chain = [pick('Vision'), pick('PESTEL'), pick('SWOT'), pick('TOWS'), pick('DistanceCore'), pick('TAMSAMSOM')]
        if (chain.some((t) => !t)) return false   // erst prüfen, dann erst zurücksetzen
        clearAll()
        const instances = chain.map((t) => addTool(t))
        for (let i = 0; i < instances.length - 1; i++) {
            addConnection(instances[i], instances[i + 1])
        }
        applyDefaultDataFlow()
        applyDefaultDits()
        save()
        persistToCaseDoc()
        return true
    }

    // ── State ────────────────────────────────────────────────
    const placedTools   = ref([])
    const connections   = ref([])
    const dataFlow      = ref([])    // Datenfluss-Mappings je Verbindung
    const documentsUsed = ref({})    // Nachvollziehbarkeit: [instanceId] -> {docId, importedFrom:[...]}
    const dits          = ref([])    // Data Import Types: welche Felder ein Tool von einem Quell-Tool importieren kann
    const runs          = ref([])         // Run-Reports (chainRunner)
    const nextId        = ref(1)
    const nextConnId    = ref(1)
    const nextDitId     = ref(1)
    const chainDoc      = ref(null)   // Letztes ausgeführtes Gesamtdokument
    const lastSaved     = ref('')     // Letzter Speicherzeitpunkt (ISO)
    const createdAt     = ref('')     // Erstellungszeitpunkt der Toolchain (ISO, editierbar)
    let _currentCaseId  = null

    // Persistiert den aktuellen Stand zusätzlich in das Case-Dokument (DocPouch),
    // damit localStorage und Case-Doc synchron bleiben (nie "verlieren").
    const persistToCaseDoc = async () => {
        if (!_currentCaseId) return
        const caseStore = useCaseStore()
        if (!caseStore.cases.length) {
            try { await caseStore.loadCases() } catch (e) { return }
        }
        if (!caseStore.cases.length) return
        const content = {
            placedTools: JSON.parse(JSON.stringify(placedTools.value)),
            connections: JSON.parse(JSON.stringify(connections.value)),
            dataFlow: JSON.parse(JSON.stringify(dataFlow.value)),
            documentsUsed: JSON.parse(JSON.stringify(documentsUsed.value)),
            dits: JSON.parse(JSON.stringify(dits.value)),
            createdAt: createdAt.value,
        }
        try {
            await caseStore.saveToolchain(content, _currentCaseId)
        } catch (e) {
            console.warn('persistToCaseDoc fehlgeschlagen:', e)
        }
    }

    function storageKey() {
        return 'toolchain-workspace-' + (_currentCaseId || 'default')
    }

    // ── Laden aus localStorage (Fallback: Case-Dokument in DocPouch) ──
    const loadForCase = (caseId, fallbackChain = null) => {
        _currentCaseId = caseId
        const key = storageKey()
        let loaded = false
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
                dits.value         = saved.dits         || []
                runs.value         = saved.runs        || []
                nextId.value       = saved.nextId       || 1
                nextConnId.value   = saved.nextConnId   || 1
                nextDitId.value    = saved.nextDitId    || 1
                lastSaved.value    = saved.savedAt      || ''
                createdAt.value    = saved.createdAt    || saved.savedAt || ''
                loaded = true
            }
        } catch (e) {
            console.warn('Toolchain konnte nicht geladen werden:', e)
        }
        // Fallback: kein localStorage-Eintrag, aber der Case-Doc hat eine Toolchain -> daraus laden
        if (!loaded) {
            const fc = fallbackChain || null
            placedTools.value   = (fc && fc.placedTools)   || []
            connections.value   = (fc && fc.connections)   || []
            dataFlow.value      = (fc && fc.dataFlow)      || []
            documentsUsed.value = (fc && fc.documentsUsed) || {}
            dits.value          = (fc && fc.dits)          || []
            nextId.value        = (fc && fc.nextId)        || 1
            nextConnId.value    = (fc && fc.nextConnId)    || 1
            nextDitId.value     = (fc && fc.nextDitId)     || 1
            lastSaved.value     = ''
            createdAt.value     = (fc && fc.createdAt)     || ''
        }
        // Standard-Datenfluss (PawCam-Beispiel) einfügen, wenn Verbindungen ohne Mappings existieren
        if (connections.value.length && dataFlow.value.length === 0) {
            applyDefaultDataFlow()
        }
        // Standard-DITs ergänzen, wenn der Case noch keine DITs hat
        if (connections.value.length && dits.value.length === 0) {
            applyDefaultDits()
        }
    }

    // Baut die komplette PawCam-Beispiel-Toolchain auf, WENN die Toolchain leer ist
    // (keine Tools platziert). Wird nach dem Laden der registrierten Tools aufgerufen,
    // damit die Referenz-Tools verfügbar sind. Erzeugt Kette + Verbindungen + DataFlow + DITs.
    const seedIfEmpty = (allTools) => {
        if (placedTools.value.length > 0) return false   // bereits gefüllt -> nichts tun
        return buildExampleToolchain(allTools)
    }

    // ── Speichern in localStorage ────────────────────────────
    const save = () => {
        if (!_currentCaseId) return
        lastSaved.value = new Date().toISOString()
        if (!createdAt.value) createdAt.value = lastSaved.value   // Erstellungszeit nur einmal setzen
        try {
            localStorage.setItem(storageKey(), JSON.stringify({
                placedTools:  placedTools.value,
                connections:  connections.value,
                runs:         runs.value,
                dataFlow:     dataFlow.value,
                documentsUsed: documentsUsed.value,
                dits:         dits.value,
                nextId:       nextId.value,
                nextConnId:   nextConnId.value,
                nextDitId:    nextDitId.value,
                savedAt:      lastSaved.value,
                createdAt:    createdAt.value
            }))
        } catch (e) {
            console.warn('Toolchain konnte nicht gespeichert werden:', e)
        }
    }

    // Auto-save: bei jeder Änderung sofort (localStorage) + debounced (Case-Doc in DocPouch)
    watch([placedTools, connections, dataFlow, documentsUsed, dits], save, { deep: true })
    let _docSaveTimer = null
    watch([placedTools, connections, dataFlow, documentsUsed, dits], () => {
        if (_docSaveTimer) clearTimeout(_docSaveTimer)
        _docSaveTimer = setTimeout(() => { persistToCaseDoc() }, 800)
    }, { deep: true })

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
        dits.value        = []
        nextId.value      = 1
        nextConnId.value  = 1
        nextDitId.value   = 1
        persistToCaseDoc()
    }

    // ── Data Import Templates (DIT) ───────────────────────────
    // dit: { id, name, sourceTool, sourceStructure, sourceType, sourceSubType,
    //        targetTool, mappings:[{source, target}] }  — was ein Tool (targetTool)
    //        aus welcher Struktur importieren kann und wie (source->target).
    const addDit = (dit) => {
        dits.value.push({ id: 'dit-' + (nextDitId.value++) + '-' + Date.now(), ...dit })
    }
    const removeDit = (id) => {
        dits.value = dits.value.filter(d => d.id !== id)
    }
    const updateDit = (id, patch) => {
        const d = dits.value.find(x => x.id === id)
        if (d) Object.assign(d, patch)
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

    // Erstellungszeitpunkt editierbar machen (ISO-String oder Datum)
    const setCreatedAt = (value) => {
        if (!value) return
        const d = new Date(value)
        if (isNaN(d.getTime())) return
        createdAt.value = d.toISOString()
        save()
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
        placedTools, connections, runs, setRuns, dataFlow, documentsUsed, dits, nextId, nextConnId, nextDitId, chainDoc, lastSaved, createdAt,
        addTool, removeTool, clearAll,
        addConnection, removeConnection,
        addDataFlowMapping, removeDataFlowMapping, setDataFlow, recordDocumentsUsed,
        addDit, removeDit, updateDit,
        setChainDoc, loadChainDoc, setCreatedAt,
        applyDefaultDataFlow, applyDefaultDits, buildExampleToolchain, seedIfEmpty,
        getSuggestions,
        save, loadForCase
    }
})

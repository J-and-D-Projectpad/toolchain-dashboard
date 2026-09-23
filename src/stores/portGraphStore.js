// src/stores/portGraphStore.js
// Lädt die Tool-Manifeste (über manifestService) und baut daraus den
// Port-Graph (portGraph.js) für den Toolchain-Workspace.

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchManifestsForTools } from '../services/manifestService.js'
import { computePortGraph, SUGGESTION_THRESHOLD } from '../utils/portGraph.js'

export const usePortGraphStore = defineStore('portGraph', () => {

    const manifests = ref({})         // key = normalisierte Tool-URL
    const errors = ref({})            // url -> Fehlermeldung
    const ports = ref({})             // key -> { tool, version, provides, manifest }
    const edges = ref([])             // { from, to, fromRole, toRole, score }
    const loading = ref(false)
    const loaded = ref(false)

    const manifestCount = computed(() => Object.keys(manifests.value).length)
    const compatibleEdges = computed(() => edges.value)
    const suggestedConnections = computed(() =>
        // beste Kante pro Tool-Paar (für Vorschlags-Panel im Workspace)
        (() => {
            const best = new Map()
            for (const e of edges.value) {
                const key = e.from + '->' + e.to
                if (!best.has(key)) best.set(key, e)
            }
            return [...best.values()]
        })()
    )

    const normalize = (u) => (u || '').replace(/\/+$/, '')
    const keyForTool = (tool) => normalize(tool?.toolUrl || tool?.url || '')

    async function load(tools) {
        loading.value = true
        try {
            const { manifests: m, errors: e } = await fetchManifestsForTools(tools)
            manifests.value = Object.fromEntries(m)
            errors.value = e
            const graph = computePortGraph(manifests.value)
            ports.value = graph.ports
            edges.value = graph.edges
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    function portForTool(tool) {
        return ports.value[keyForTool(tool)] || null
    }

    function manifestForTool(tool) {
        return ports.value[keyForTool(tool)]?.manifest || null
    }

    // Beste Kante zwischen zwei konkreten Tools (workspace instances ok –
    // solange toolUrl vorhanden ist).
    function bestEdgeBetween(toolA, toolB) {
        const a = keyForTool(toolA), b = keyForTool(toolB)
        if (!a || !b) return null
        if (a === b) return null
        const fwd = edges.value.find(e => e.from === a && e.to === b) || null
        const bwd = edges.value.find(e => e.from === b && e.to === a) || null
        if (!fwd && !bwd) return null
        if (fwd && bwd) return fwd.score >= bwd.score ? { ...fwd, reverse: true } : { ...bwd, reverse: false }
        return fwd ? { ...fwd, reverse: true } : { ...bwd, reverse: false }
    }

    // Kanten von toolA nach toolB in Richtung A -> B
    function forwardEdgeBetween(toolA, toolB) {
        const a = keyForTool(toolA), b = keyForTool(toolB)
        if (!a || !b || a === b) return null
        return edges.value.find(e => e.from === a && e.to === b) || null
    }

    return {
        manifests, errors, ports, edges, loading, loaded,
        manifestCount, compatibleEdges, suggestedConnections,
        load, portForTool, manifestForTool, bestEdgeBetween, forwardEdgeBetween,
        SUGGESTION_THRESHOLD,
    }
})

// src/stores/toolchainStore.js
// Delegiert an caseStore – alle Toolchain-Daten leben in Case-Dokumenten (DocPouch).
import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useCaseStore } from './caseStore.js'
import toolDefs from '@/data/management-tools.json'

function fieldsOf(obj) {
    const def = toolDefs.tools.find(t => t.name === obj?.name)
    return def?.outputFields ?? obj?.outputFields ?? []
}

function buildDefaultMapping(startTool, endTool) {
    if (!startTool || !endTool) return []
    const src = fieldsOf(startTool)
    const tgt = fieldsOf(endTool)
    const entries = []
    for (const srcField of src) {
        const match = tgt.find(tf => tf.name === srcField.name)
        if (match) {
            entries.push({ sourceField: srcField.name, targetField: match.name, mode: 'direct' })
        }
    }
    return entries
}

export const useToolchainStore = defineStore('toolchain', () => {

    const caseStore = useCaseStore()

    const placedTools = computed(() => caseStore.activeCase?.placedTools ?? [])
    const connections = computed(() => caseStore.activeCase?.connections ?? [])
    const chainDoc    = computed(() => caseStore.activeCase?.chainDoc ?? null)
    const nextId      = computed(() => caseStore.activeCase?.nextId ?? 1)
    const nextConnId  = computed(() => caseStore.activeCase?.nextConnId ?? 1)

    function save() { caseStore.saveActiveCase() }

    // ── Actions ──────────────────────────────────────────────────
    const addTool = (tool, x, y) => {
        const ac = caseStore.activeCase
        if (!ac) return null
        const id = ac.nextId
        ac.nextId = id + 1
        const newTool = {
            ...tool,
            instanceId: id,
            x: x ?? 40 + (ac.placedTools.length % 4) * 180,
            y: y ?? 40 + Math.floor(ac.placedTools.length / 4) * 140
        }
        ac.placedTools.push(newTool)
        save()
        return newTool
    }

    const moveTool = (instanceId, x, y) => {
        const ac = caseStore.activeCase
        if (!ac) return
        const tool = ac.placedTools.find(t => t.instanceId === instanceId)
        if (tool) { tool.x = x; tool.y = y }
        save()
    }

    const removeTool = (instanceId) => {
        const ac = caseStore.activeCase
        if (!ac) return
        ac.connections = ac.connections.filter(c => c.startId !== instanceId && c.endId !== instanceId)
        ac.placedTools = ac.placedTools.filter(t => t.instanceId !== instanceId)
        save()
    }

    const clearAll = () => {
        const ac = caseStore.activeCase
        if (!ac) return
        ac.placedTools = []
        ac.connections = []
        ac.nextId      = 1
        ac.nextConnId  = 1
        save()
    }

    const addConnection = (from, to) => {
        const ac = caseStore.activeCase
        if (!ac || !from || !to) return
        if (from.instanceId === to.instanceId) return
        if (ac.connections.some(c => (c.startId === from.instanceId && c.endId === to.instanceId) ||
                                       (c.startId === to.instanceId && c.endId === from.instanceId))) return
        const id = ac.nextConnId
        ac.nextConnId = id + 1
        const mapping = buildDefaultMapping(from, to)
        ac.connections.push({ id, startId: from.instanceId, endId: to.instanceId, startTool: from, endTool: to, mapping })
        save()
    }

    const updateMapping = (connId, mapping) => {
        const ac = caseStore.activeCase
        if (!ac) return
        const conn = ac.connections.find(c => c.id === connId)
        if (conn) { conn.mapping = mapping }
        save()
    }

    const removeConnection = (id) => {
        const ac = caseStore.activeCase
        if (!ac) return
        ac.connections = ac.connections.filter(c => c.id !== id)
        save()
    }

    const setChainDoc = (doc) => {
        const ac = caseStore.activeCase
        if (!ac) return
        ac.chainDoc = doc
        save()
    }

    const executeToolchain = () => {
        const ac = caseStore.activeCase
        if (!ac || ac.placedTools.length === 0) return null

        const idToName = Object.fromEntries(ac.placedTools.map(t => [t.instanceId, t.name]))
        const inDegree = Object.fromEntries(ac.placedTools.map(t => [t.instanceId, 0]))
        const adjacency = Object.fromEntries(ac.placedTools.map(t => [t.instanceId, []]))

        for (const c of ac.connections) {
            inDegree[c.endId] = (inDegree[c.endId] ?? 0) + 1
            adjacency[c.startId]?.push(c.endId)
        }

        const queue = ac.placedTools.filter(t => inDegree[t.instanceId] === 0).map(t => t.instanceId)
        const visited = new Set()
        const orderedIds = []

        while (queue.length) {
            const id = queue.shift()
            if (visited.has(id)) continue
            visited.add(id)
            orderedIds.push(id)
            for (const nextId of adjacency[id] ?? []) {
                inDegree[nextId]--
                if (inDegree[nextId] === 0) queue.push(nextId)
            }
        }

        const remaining = ac.placedTools.map(t => t.instanceId).filter(id => !visited.has(id))
        if (remaining.length) console.warn('⚠️ Zyklus:', remaining.map(id => idToName[id]))
        const finalIds = [...orderedIds, ...remaining]

        const steps = finalIds.map(id => {
            const tool = ac.placedTools.find(t => t.instanceId === id)
            return { instanceId: id, toolName: tool.name, description: tool.description ?? tool.purpose ?? '' }
        })

        const doc = { steps, connections: ac.connections.map(c => ({ from: idToName[c.startId], to: idToName[c.endId], mapping: c.mapping ?? [] })), createdAt: new Date().toISOString() }
        ac.chainDoc = doc
        save()
        return doc
    }

    const getSuggestions = (allTools, limit = 3) => {
        const ac = caseStore.activeCase
        if (!ac) return []
        const last = ac.placedTools.at(-1)
        if (!last) return []
        const placedIds = new Set(ac.placedTools.map(t => t.id))
        return allTools.filter(t => !placedIds.has(t.id)).sort((a, b) => (a.week ?? 99) - (b.week ?? 99)).slice(0, limit)
    }

    return {
        placedTools, connections, nextId, nextConnId, chainDoc,
        addTool, moveTool, removeTool, clearAll,
        addConnection, updateMapping, removeConnection,
        setChainDoc, executeToolchain,
        getSuggestions
    }
})

// src/utils/chainRunner.js
// Runner für gespeicherte Toolchains.
//
// Dokumenten-Handover über DocPouch: für jede Kante (Connection) wird die
// vom Upstream-Tool bereitgestellte Rolle (Port) über die TTM-Zuweisungen
// (`tool.assignments[roleKey] -> { structureId, type, subType }`) aufgelöst
// und die Dokumente dieser Struktur als Upstream-Input gesammelt.

import { fetchDocuments } from '../utils/docpouch.js'

export function topoOrder(placedTools, connections) {
    const ids = placedTools.map(t => t.instanceId)
    const indegree = new Map(ids.map(id => [id, 0]))
    const adj = new Map(ids.map(id => [id, []]))
    for (const c of connections) {
        if (!adj.has(c.startId)) continue
        adj.get(c.startId).push(c.endId)
        indegree.set(c.endId, (indegree.get(c.endId) || 0) + 1)
    }
    const queue = ids.filter(id => !indegree.get(id))
    const order = []
    while (queue.length) {
        const id = queue.shift()
        order.push(id)
        for (const next of adj.get(id) || []) {
            indegree.set(next, indegree.get(next) - 1)
            if (indegree.get(next) === 0) queue.push(next)
        }
    }
    // Zyklen: fehlende am Ende anhängen (Workflow endet nicht hart)
    for (const id of ids) if (!order.includes(id)) order.push(id)
    return order
}

function resolveAssignments(tool, roleKey) {
    const asg = tool?.assignments?.[roleKey]
    if (!asg || asg.structureId == null || asg.type == null) return null
    if (asg.structureId === '' || asg.type === '') return null
    return asg
}

/**
 * Baut den Ausführungsplan.
 * @param {object} p
 * @param {Array}  p.placedTools   Workspace-Tools
 * @param {Array}  p.connections   Workspace-Verbindungen
 * @param {object} p.portGraph     Store mit forwardEdgeBetween()
 * @returns {object} Run-Plan ({ steps, totalInputs, generatedAt })
 */
export async function buildRunPlan({ placedTools, connections, portGraph }) {
    const byId = new Map(placedTools.map(t => [t.instanceId, t]))
    const plan = { steps: [], totalInputs: 0, okInputs: 0, generatedAt: new Date().toISOString() }
    const inputsForTool = new Map()

    for (const conn of connections) {
        const upstream = byId.get(conn.startId)
        const downstream = byId.get(conn.endId)
        if (!upstream || !downstream) continue
        const edge = portGraph.forwardEdgeBetween(upstream, downstream)
        const input = { connectionId: conn.id, from: upstream.name }

        if (!edge) {
            inputsForTool.set(conn.endId, [...(inputsForTool.get(conn.endId) || []),
                { ...input, status: 'kein Port-Match', docIds: [], docCount: 0 }])
            continue
        }
        input.role = edge.fromRole
        input.roleKey = edge.fromRoleKey
        input.score = edge.score
        const asg = resolveAssignments(upstream, edge.fromRoleKey)
        if (!asg) {
            inputsForTool.set(conn.endId, [...(inputsForTool.get(conn.endId) || []),
                { ...input, status: 'keine Zuweisung (Tool im Tool Manager mappen)', docIds: [], docCount: 0 }])
            continue
        }
        let docs = []
        try {
            docs = await fetchDocuments(asg.type, asg.subType)
        } catch (e) {
            inputsForTool.set(conn.endId, [...(inputsForTool.get(conn.endId) || []),
                { ...input, status: 'DocPouch-Fehler: ' + e.message, docIds: [], docCount: 0 }])
            continue
        }
        const docIds = (docs || [])
            .filter(d => d._type == null || d._type === asg.type)
            .filter(d => d._subType == null || d._subType === asg.subType)
            .map(d => d._id)
        inputsForTool.set(conn.endId, [...(inputsForTool.get(conn.endId) || []),
            { ...input, status: 'ok', docIds, docCount: docIds.length, structureId: asg.structureId }])
        plan.okInputs++
    }

    const order = topoOrder(placedTools, connections)
    plan.steps = order.map(instanceId => {
        const tool = byId.get(instanceId)
        const incoming = inputsForTool.get(instanceId) || []
        plan.totalInputs += incoming.length
        return {
            name: tool.name,
            instanceId,
            hasAssignments: !!tool?.assignments,
            incoming,
            outgoing: connections.filter(c => c.startId === instanceId).length,
        }
    })
    return plan
}

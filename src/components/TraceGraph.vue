<template>
  <div class="trace-graph-wrap">
    <div class="trace-graph">
      <VueFlow
        :nodes="nodes"
        :edges="edges"
        :default-viewport="{ zoom: 0.9, x: 10, y: 10 }"
        fit-view-on-init
        :min-zoom="0.2"
        :max-zoom="2"
      >
        <template #node-lineage="nodeProps">
          <div
            class="lg-node"
            :style="{ borderColor: nodeProps.data.color }"
          >
            <div class="lg-head">
              <span class="lg-code" :style="{ background: nodeProps.data.color }">[{{ nodeProps.data.code }}]</span>
              <span class="lg-type">{{ nodeProps.data.level }}</span>
            </div>
            <div class="lg-label" :title="nodeProps.data.label">{{ nodeProps.data.label }}</div>
          </div>
        </template>
      </VueFlow>
    </div>
    <div v-if="truncated" class="text-xs text-amber-600 mt-2">
      ⚠ Showing the first {{ nodes.length }} nodes of the lineage (chain continues further up).
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { VueFlow } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'

const props = defineProps({
  report: { type: Object, default: null },
  factorCode: { type: String, default: '' },
})

const MAX_NODES = 12

const PESTEL_COLORS = {
  political: '#3b82f6', economic: '#eab308', social: '#ec4899',
  technological: '#6366f1', environmental: '#22c55e', legal: '#f97316',
}
const SWOT_COLORS = {
  strengths: '#10b981', weaknesses: '#ef4444',
  opportunities: '#3b82f6', threats: '#f59e0b',
}
const LEVEL_COLORS = {
  Vision: '#7c3aed', Mission: '#8b5cf6', Values: '#a78bfa',
  'Distance-from-Core': '#7c3aed', Market: '#64748b',
}
const LEVEL_LABELS = { political: 'Political', economic: 'Economic', social: 'Social', technological: 'Technological', environmental: 'Environmental', legal: 'Legal', strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }

function ftext(f) { return f?.factorText || f?.text || f?.title || f?.label || (typeof f === 'string' ? f : '') }

function resolve(r, code) {
  if (code === 'V' && r.vision) return { code: 'V', label: r.vision.title || 'Vision', level: 'Vision', color: LEVEL_COLORS.Vision }
  if (code === 'M' && r.mission) return { code: 'M', label: r.mission.title || 'Mission', level: 'Mission', color: LEVEL_COLORS.Mission }
  if (code === 'MKT1' && r.market) return { code: 'MKT1', label: r.market.marketName || 'Market', level: 'Market', color: LEVEL_COLORS.Market }
  if (code === 'CV1' && r.values[0]) return { code: 'CV1', label: `Corporate Value: ${r.values[0].name}`, level: 'Values', color: LEVEL_COLORS.Values }
  if (code.startsWith('P')) {
    for (const [cat, list] of Object.entries(r.pestel || {})) {
      const f = (list || []).find(x => x.code === code)
      if (f) return { code, label: ftext(f), level: LEVEL_LABELS[cat] || cat, color: PESTEL_COLORS[cat] }
    }
  }
  if (code.startsWith('D')) {
    const o = (r.distance?.opportunities || []).find(x => x.code === code)
    if (o) return { code, label: ftext(o), level: 'Distance', color: LEVEL_COLORS['Distance-from-Core'] }
  }
  if (code.startsWith('T')) {
    for (const list of Object.values(r.tows || {})) {
      const s = (list || []).find(x => x.code === code)
      if (s) return { code, label: s.title, level: 'TOWS', color: LEVEL_COLORS['Distance-from-Core'] }
    }
  }
  for (const [cat, list] of Object.entries(r.swot || {})) {
    const f = (list || []).find(x => x.code === code)
    if (f) return { code, label: ftext(f), level: LEVEL_LABELS[cat] || cat, color: SWOT_COLORS[cat] }
  }
  return null
}

function sources(r, node) {
  const t = node.level
  if (t === 'Market') return (r.distance?.opportunities || []).map(o => ({ code: o.code }))
  if (t === 'Distance') {
    const o = (r.distance?.opportunities || []).find(x => x.code === node.code)
    return (o?.linkedStrategies || []).map(c => ({ code: c }))
  }
  if (t === 'TOWS') {
    for (const list of Object.values(r.tows || {})) {
      const s = (list || []).find(x => x.code === node.code)
      if (s) return (s.linkedFactors || []).map(id => {
        for (const flist of Object.values(r.swot || {})) {
          const f = (flist || []).find(x => x.id === id)
          if (f) return { code: f.code || id }
        }
        return { code: id }
      })
    }
  }
  if (t === 'Strengths' || t === 'Weaknesses' || t === 'Opportunities' || t === 'Threats') {
    for (const flist of Object.values(r.swot || {})) {
      const f = (flist || []).find(x => x.code === node.code)
      if (f) return f._from && f._from.code ? [{ code: f._from.code }] : []
    }
  }
  if (/^(Political|Economic|Social|Technological|Environmental|Legal)$/.test(t)) return [{ code: 'CV1' }]
  if (t === 'Values') return [{ code: 'M' }]
  if (t === 'Mission') return [{ code: 'V' }]
  return []
}

const NODE_W = 230
const NODE_H = 64
const GAP_X = 90
const GAP_Y = 26

const graph = computed(() => {
  const r = props.report
  const target = props.factorCode
  if (!r || !target) return { nodes: [], edges: [] }

  const nodesMap = {}
  const edges = []
  const queue = [{ code: target }]
  while (queue.length && Object.keys(nodesMap).length < MAX_NODES) {
    const cur = queue.shift()
    if (nodesMap[cur.code]) continue
    const info = resolve(r, cur.code)
    if (!info) continue
    nodesMap[cur.code] = info
    const srcs = sources(r, info)
    srcs.forEach(s => {
      edges.push({ source: s.code, target: cur.code })
      queue.push(s)
    })
  }
  // Kanten zu nicht gesammelten Knoten entfernen (Cap)
  const kept = edges.filter(e => nodesMap[e.source] && nodesMap[e.target])
  const truncated = Object.keys(nodesMap).length >= MAX_NODES

  // Tiefe (Distanz vom Ziel) via iterativem Propagieren über die Kanten
  const depth = {}
  depth[target] = 0
  let changed = true
  while (changed) {
    changed = false
    kept.forEach(e => {
      if (depth[e.source] == null && depth[e.target] != null) {
        depth[e.source] = depth[e.target] + 1
        changed = true
      }
    })
  }
  const maxDepth = Math.max(0, ...Object.values(depth))

  // Spalten: 0 = tiefster Vorfahr (links), maxDepth = Ziel (rechts)
  const byCol = {}
  Object.keys(nodesMap).forEach(code => {
    const col = maxDepth - (depth[code] ?? 0)
    ;(byCol[col] = byCol[col] || []).push(code)
  })
  const rows = {}
  const nodes = []
  Object.keys(byCol).forEach(col => {
    byCol[col].sort((a, b) => nodesMap[a].code.localeCompare(nodesMap[b].code))
    byCol[col].forEach((code, i) => {
      rows[code] = i
      const info = nodesMap[code]
      nodes.push({
        id: code,
        type: 'lineage',
        position: { x: col * (NODE_W + GAP_X), y: i * (NODE_H + GAP_Y) },
        data: { code, label: info.label, level: info.level, color: info.color },
      })
    })
  })

  const edgesOut = kept.map(e => ({
    id: e.source + '->' + e.target,
    source: e.source,
    target: e.target,
    type: 'default',
    animated: true,
    label: '',
    style: { stroke: '#94a3b8', strokeWidth: 1.5 },
  }))

  return { nodes, edges: edgesOut, truncated, width: (maxDepth + 1) * (NODE_W + GAP_X), height: (Math.max(1, Object.keys(rows).length)) * (NODE_H + GAP_Y) }
})

const nodes = computed(() => graph.value.nodes)
const edges = computed(() => graph.value.edges)
const truncated = computed(() => graph.value.truncated)
</script>

<style scoped>
.trace-graph-wrap {
  width: 100%;
}
.trace-graph {
  width: 100%;
  height: 520px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fbfcfe;
  overflow: hidden;
}
.lg-node {
  width: 230px;
  min-height: 64px;
  background: #ffffff;
  border: 2px solid;
  border-radius: 8px;
  padding: 6px 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.lg-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}
.lg-code {
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  font-family: ui-monospace, Menlo, monospace;
  border-radius: 4px;
  padding: 0 6px;
}
.lg-type {
  font-size: 10px;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.lg-label {
  font-size: 12px;
  color: #1a202c;
  line-height: 1.3;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
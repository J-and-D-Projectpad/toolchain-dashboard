<template>
  <v-chart
    class="trace-sunburst"
    :option="option"
    autoresize
    @click="onClick"
  />
</template>

<script setup>
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { SunburstChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, SunburstChart, TooltipComponent])

const props = defineProps({
  report: { type: Object, default: null },
})
const emit = defineEmits(['select'])

const PESTEL_COLORS = {
  political: '#93c5fd', economic: '#fcd34d', social: '#f9a8d4',
  technological: '#a5b4fc', environmental: '#86efac', legal: '#fdba74',
}
const SWOT_COLORS = {
  strengths: '#34d399', weaknesses: '#f87171',
  opportunities: '#60a5fa', threats: '#fbbf24',
}
const GROUP_COLOR = '#e2e8f0'
const CHAIN_COLORS = {
  Vision: '#7c3aed', Mission: '#8b5cf6', Values: '#a78bfa',
  PESTEL: GROUP_COLOR, SWOT: GROUP_COLOR, TOWS: GROUP_COLOR,
  'Distance-from-Core': GROUP_COLOR, Market: GROUP_COLOR,
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function leaf(name, color) {
  return { name, value: 1, itemStyle: color ? { color } : undefined }
}

function buildTree(r) {
  const pItems = []
  Object.entries(r.pestel || {}).forEach(([cat, list]) => (list || []).forEach(f => pItems.push(leaf(f.code, PESTEL_COLORS[cat]))))
  const sItems = []
  Object.entries(r.swot || {}).forEach(([cat, list]) => (list || []).forEach(f => sItems.push(leaf(f.code, SWOT_COLORS[cat]))))
  const tItems = Object.values(r.tows || {}).flat().map(s => leaf(s.code))
  const dItems = (r.distance?.opportunities || []).map(o => leaf(o.code))
  const mItems = r.market ? [leaf('MKT1')] : []

  const level = (name, items, next) => ({ name, children: next ? [...items, next] : items })
  let node = null
  if (mItems.length) node = level('Market', mItems, node)
  if (dItems.length) node = level('Distance-from-Core', dItems, node)
  if (tItems.length) node = level('TOWS', tItems, node)
  if (sItems.length) node = level('SWOT', sItems, node)
  if (pItems.length) node = level('PESTEL', pItems, node)
  if (node) node = { name: 'Values', children: [node] }
  if (node) node = { name: 'Mission', children: [node] }
  return { name: 'Vision', children: [node] }
}

const option = computed(() => {
  const r = props.report
  if (!r) return {}
  const tree = buildTree(r)
  const maxDepth = 8
  const levels = Array.from({ length: maxDepth }, () => ({}))
  levels[0] = { itemStyle: { color: CHAIN_COLORS.Vision } }
  levels[1] = { itemStyle: { color: CHAIN_COLORS.Mission } }
  levels[2] = { itemStyle: { color: CHAIN_COLORS.Values } }
  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: '#ffffff',
      borderColor: '#e2e8f0',
      textStyle: { color: '#1a202c', fontSize: 12 },
      formatter: (p) => {
        const c = p.data?.itemStyle?.color
        return `<b style="color:${c || '#1a202c'}">[${esc(p.name)}]</b><br/>${esc(p.name)}${p.value != null ? ` — ${p.value}` : ''}`
      },
    },
    series: [{
      type: 'sunburst',
      data: [tree],
      radius: ['8%', '96%'],
      center: ['50%', '50%'],
      nodeClick: 'zoomToNode',
      emphasis: { focus: 'ancestor' },
      itemStyle: { borderColor: '#ffffff', borderWidth: 1.5 },
      label: {
        rotate: 'radial',
        minAngle: 4,
        color: '#1a202c',
        fontSize: 11,
        fontWeight: 600,
        formatter: (p) => {
          const name = p.name || ''
          if (/^(PESTEL|SWOT|TOWS|Distance-from-Core|Market|Values|Mission|Vision)$/.test(name)) return name
          return `[${name}]`
        },
      },
      levels,
    }],
  }
})

function onClick(params) {
  const name = params?.name
  if (name && /^(MKT1|D\d+|T\d+|P\d+|S\d+|W\d+|O\d+|H\d+|CV1|M|V)$/.test(name)) {
    emit('select', name)
  }
}
</script>

<style scoped>
.trace-sunburst {
  width: 100%;
  height: 520px;
}
</style>
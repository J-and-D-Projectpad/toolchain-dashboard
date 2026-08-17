<template>
  <div class="trace-sunburst-wrap">
    <v-chart
      class="trace-sunburst"
      :option="option"
      autoresize
      @click="onClick"
    />
    <div v-if="detail" class="sunburst-detail">
      <div class="flex items-center gap-2 mb-1">
        <span class="sunburst-level">{{ detail.level }}</span>
        <span class="sunburst-code">[{{ detail.code }}]</span>
        <span class="sunburst-cat" v-if="detail.cat">{{ detail.cat }}</span>
      </div>
      <div class="sunburst-label">{{ detail.label }}</div>
      <div v-if="detail.desc" class="sunburst-desc">{{ detail.desc }}</div>
    </div>
    <div v-else class="text-xs text-gray-400 mt-2">
      Click a segment to see the full factor.
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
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
const LEVEL_LABELS = { political: 'Political', economic: 'Economic', social: 'Social', technological: 'Technological', environmental: 'Environmental', legal: 'Legal', strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }

function ftext(f) { return f?.factorText || f?.text || f?.title || f?.label || (typeof f === 'string' ? f : '') }
function fdesc(f) { return f?.description || f?.desc || '' }
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function factorInfo(r) {
  const m = {}
  const add = (code, label, desc, cat, level) => { if (code) m[code] = { code, label, desc, cat, level } }
  if (r.vision) add('V', r.vision.title || 'Vision', r.vision.text || r.vision.description || '', '', 'Vision')
  if (r.mission) add('M', r.mission.title || 'Mission', r.mission.text || r.mission.description || '', '', 'Mission')
  r.values.forEach((v, i) => add('CV' + (i + 1), v.name, v.desc || '', '', 'Values'))
  Object.entries(r.pestel || {}).forEach(([cat, list]) => (list || []).forEach(f => add(f.code, ftext(f), fdesc(f), LEVEL_LABELS[cat] || cat, 'PESTEL')))
  Object.entries(r.swot || {}).forEach(([cat, list]) => (list || []).forEach(f => add(f.code, ftext(f), fdesc(f), LEVEL_LABELS[cat] || cat, 'SWOT')))
  Object.values(r.tows || {}).flat().forEach(s => add(s.code, s.title, s.description || '', s.type, 'TOWS'))
  ;(r.distance?.opportunities || []).forEach(o => add(o.code, ftext(o), '', '', 'Distance-from-Core'))
  if (r.market) add('MKT1', r.market.marketName || 'Market', '', '', 'Market')
  return m
}

function leaf(name, color, info) {
  return {
    name,
    value: 1,
    itemStyle: color ? { color } : undefined,
    _label: info?.label || name,
    _desc: info?.desc || '',
    _cat: info?.cat || '',
  }
}

function buildTree(r, info) {
  const pItems = []
  Object.entries(r.pestel || {}).forEach(([cat, list]) => (list || []).forEach(f => pItems.push(leaf(f.code, PESTEL_COLORS[cat], info[f.code]))))
  const sItems = []
  Object.entries(r.swot || {}).forEach(([cat, list]) => (list || []).forEach(f => sItems.push(leaf(f.code, SWOT_COLORS[cat], info[f.code]))))
  const tItems = Object.values(r.tows || {}).flat().map(s => leaf(s.code, undefined, info[s.code]))
  const dItems = (r.distance?.opportunities || []).map(o => leaf(o.code, undefined, info[o.code]))
  const mItems = r.market ? [leaf('MKT1', undefined, info.MKT1)] : []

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

const info = computed(() => factorInfo(props.report || {}))

const option = computed(() => {
  const r = props.report
  if (!r) return {}
  const tree = buildTree(r, info.value)
  const levels = Array.from({ length: 8 }, () => ({}))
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
        const d = p.data || {}
        const c = d.itemStyle?.color
        let html = `<b style="color:${c || '#1a202c'}">[${esc(p.name)}]</b>`
        if (d._label && d._label !== p.name) html += `<br/>${esc(d._label)}`
        if (d._desc) html += `<br/><i style="color:#718096">${esc(d._desc)}</i>`
        return html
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

const detail = ref(null)

function onClick(params) {
  const name = params?.name
  const inf = info.value[name]
  if (inf) {
    detail.value = inf
    emit('select', name)
  } else if (name) {
    detail.value = { code: name, label: name, desc: '', cat: '', level: 'Level' }
  }
}
</script>

<style scoped>
.trace-sunburst-wrap {
  display: flex;
  flex-direction: column;
}
.trace-sunburst {
  width: 100%;
  height: 520px;
}
.sunburst-detail {
  margin-top: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  background: #f8fafc;
}
.sunburst-level {
  background: #6366f1;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  border-radius: 9999px;
  padding: 1px 8px;
}
.sunburst-code {
  font-family: ui-monospace, Menlo, monospace;
  font-weight: 700;
  color: #6366f1;
  font-size: 13px;
}
.sunburst-cat {
  font-size: 10px;
  color: #475569;
  background: #e2e8f0;
  border-radius: 9999px;
  padding: 1px 8px;
}
.sunburst-label {
  font-weight: 600;
  color: #1a202c;
  font-size: 14px;
  margin-top: 4px;
}
.sunburst-desc {
  color: #4a5568;
  font-size: 12px;
  margin-top: 2px;
}
</style>
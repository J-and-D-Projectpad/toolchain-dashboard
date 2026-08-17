<template>
  <div class="px-6 py-6 space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">🔀 Data Flow</h2>
      <p class="text-sm text-gray-500 mt-1">
        Tick the fields of a source tool that flow into the next tool as input.
        Forwarded data keeps flowing all the way down the chain.
      </p>
      <label class="inline-flex items-center gap-1.5 text-xs text-gray-600 mt-2">
        <input type="checkbox" v-model="hideMeta" /> Hide metadata fields (name, desc, title, …)
      </label>
      <button @click="loadExample" class="ml-3 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs rounded-lg hover:bg-indigo-100">
        🐾 Load Example
      </button>
      <button @click="exportMarkdown" class="ml-2 px-3 py-1 bg-gray-50 border border-gray-300 text-gray-700 text-xs rounded-lg hover:bg-gray-100" title="Complete strategic assessment as Markdown">
        📄 Strategy MD
      </button>
      <button @click="exportPDF" class="ml-1 px-3 py-1 bg-gray-50 border border-gray-300 text-gray-700 text-xs rounded-lg hover:bg-gray-100" title="Complete strategic assessment as PDF (print)">
        🖨 Strategy PDF
      </button>
    </div>

    <!-- Chain overview -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">🧩 Toolchain ({{ toolchain.placedTools.length }})</h3>
      <div v-if="toolchain.placedTools.length === 0" class="text-sm text-gray-400">
        No tools placed yet. Add tools in the Workspace first.
      </div>
      <div v-else class="flex flex-wrap gap-2">
        <span v-for="(t, i) in toolchain.placedTools" :key="t.instanceId"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium"
              :style="{ backgroundColor: t.color || '#e2e8f0', color: '#1a202c' }">
          {{ i + 1 }}. {{ t.name }} <span class="text-[11px] opacity-60">#{{ t.instanceId }}</span>
        </span>
      </div>
    </div>

    <!-- Connections / mappings -->
    <div v-if="toolchain.connections.length" class="space-y-4">
      <div v-for="conn in toolchain.connections" :key="conn.id"
           class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div class="flex items-center justify-between mb-3">
          <h4 class="font-semibold text-gray-800">
            {{ toolName(conn.startId) }} <span class="text-gray-400">→</span> {{ toolName(conn.endId) }}
          </h4>
          <span class="text-xs text-gray-400">connection #{{ conn.id }}</span>
        </div>

        <!-- existing mappings -->
        <div v-if="mappingsFor(conn).length" class="space-y-2 mb-3">
          <div v-for="m in mappingsFor(conn)" :key="m.id"
               class="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <span class="font-medium text-gray-700">{{ m.sourceStructure }}</span>
            <span class="text-gray-400">→</span>
            <span class="text-gray-700">{{ targetLabel(m) }}</span>
            <span v-if="m.forwarded" class="ml-auto text-xs px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">↗ forwarded</span>
            <button @click="removeMapping(m.id)" class="ml-auto text-red-500 hover:text-red-700 text-xs" title="Remove mapping">✕</button>
          </div>
        </div>
        <p v-else class="text-xs text-gray-400 mb-3">No data flow defined for this connection yet.</p>

        <!-- add mapping form -->
        <div class="border-t border-gray-100 pt-3">
          <div class="flex flex-wrap items-center gap-2 text-sm mb-3">
            <span class="font-medium text-gray-700">Input into {{ toolName(conn.endId) }}:</span>
            <select v-model="form[conn.id].targetField"
                    class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white">
              <option value="" disabled>target field…</option>
              <option v-for="f in targetFields(conn.endId)" :key="f" :value="f">{{ f }}</option>
            </select>
            <label class="flex items-center gap-1 text-xs text-gray-600">
              <input type="checkbox" v-model="form[conn.id].forwarded" /> forwarded
            </label>
            <select v-if="ditPresetsFor(conn).length" @change="applyDitPreset(conn, $event.target.value)"
                    class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white text-gray-600">
              <option value="">⚡ Apply DIT (creates mappings)…</option>
              <option v-for="d in ditPresetsFor(conn)" :key="d.id" :value="d.id">{{ d.name }} ({{ (d.mappings || []).length }} mapping(s))</option>
            </select>
            <button @click="addMapping(conn)" :disabled="!canAdd(conn)"
                    class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              + Add mapping
            </button>
            <button @click="saveCurrentAsDit(conn)" :disabled="!canAdd(conn)"
                    class="px-3 py-1.5 bg-emerald-600 text-white text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                    title="Save the current selection (structure, fields, target field) as a reusable Data Import Template">
              💾 Save DIT
            </button>
            <button @click="toggleStructures(conn.id)"
                    class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50">
              {{ collapsed[conn.id] ? '▸ Show structures' : '▾ Hide structures' }}
            </button>
          </div>

          <!-- Alle Quell-Strukturen mit ihren Feldern als Checkbox-Listen -->
          <div v-show="!collapsed[conn.id]">
            <div v-for="s in sourceStructuresFor(conn)" :key="s._id" class="mb-3">
              <div class="text-sm font-medium text-gray-700">
                {{ s.name }} <span class="text-gray-400 text-xs">({{ s.type }}/{{ s.subType }})</span>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                <label v-for="f in structureFields(conn, s)" :key="f"
                       class="inline-flex items-center gap-1.5 text-xs text-gray-600">
                  <input type="checkbox" :value="s.name + '::' + f" v-model="form[conn.id].selectedFields" />
                  {{ f }}
                </label>
              </div>
            </div>
            <p v-if="!sourceStructuresFor(conn).length" class="text-xs text-gray-400">
              No structures registered for {{ toolName(conn.startId) }}.
            </p>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="bg-white rounded-xl border border-gray-200 shadow-sm p-4 text-sm text-gray-400">
      No connections yet. Link tools in the Workspace first.
    </div>

    <!-- Data Import Templates (DIT): was ein Tool von welcher Struktur importiert und wie -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <div class="flex items-center justify-between mb-1">
        <h3 class="text-base font-semibold text-gray-800">📥 Data Import Templates (DIT)</h3>
        <button @click="toggleDitForm"
                class="px-3 py-1 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700">
          {{ showDitForm ? '✕ Cancel' : '+ New DIT' }}
        </button>
      </div>
      <p class="text-xs text-gray-500 mb-3">
        A DIT defines <b>which data structures a tool can import and how</b>: source tool &amp; structure,
        the importing (target) tool, and the field mapping (source field → target field).
        Apply it in a matching connection — the mappings are created directly.
      </p>

      <!-- Neues DIT-Formular -->
      <div v-if="showDitForm" class="border border-indigo-200 bg-indigo-50/40 rounded-lg p-4 mb-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Name</label>
            <input v-model="ditForm.name" class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                   placeholder="e.g. SWOT factors from PESTEL" />
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Source tool (provides the data)</label>
            <select v-model="ditForm.sourceTool"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.sourceStructure = ''; ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="t in ditToolOptions" :key="t.id" :value="t.name">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Target tool (imports the data)</label>
            <select v-model="ditForm.targetTool"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="t in ditToolOptions" :key="t.id" :value="t.name">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Source structure</label>
            <select v-model="ditForm.sourceStructure"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="s in ditStructures" :key="s._id" :value="s.name">{{ s.name }} ({{ s.type }}/{{ s.subType }})</option>
            </select>
          </div>
        </div>

        <div v-if="ditForm.sourceStructure && ditForm.targetTool">
          <label class="text-xs font-medium text-gray-700 block mb-2">
            Field mapping (source field → target field of {{ ditForm.targetTool }})
          </label>
          <div class="space-y-1">
            <div v-for="f in ditFields" :key="f" class="flex items-center gap-2 text-xs text-gray-600">
              <span class="w-44 font-mono">{{ f }}</span>
              <span class="text-gray-400">→</span>
              <select v-model="ditForm.mappings[f]"
                      class="flex-1 border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white">
                <option value="">— not imported —</option>
                <option v-for="tf in ditTargetFields" :key="tf" :value="tf">{{ tf }}</option>
              </select>
            </div>
            <p v-if="!ditFields.length" class="text-xs text-gray-400">No fields in this structure.</p>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button @click="toggleDitForm" class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg">Cancel</button>
          <button @click="saveDit" :disabled="!canSaveDit"
                  class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg disabled:opacity-50">💾 Save DIT</button>
        </div>
      </div>

      <!-- DIT-Liste -->
      <div v-if="toolchain.dits.length" class="space-y-2">
        <div v-for="d in toolchain.dits" :key="d.id"
             class="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="flex-1">
            <div class="font-medium text-gray-700">{{ d.name }}</div>
            <div class="text-xs text-gray-500">
              {{ d.sourceTool }} → {{ d.sourceStructure }} → {{ d.targetTool }} ·
              {{ (d.mappings || []).length }} mapping(s): {{ (d.mappings || []).map(m => `${m.source}→${m.target}`).join(', ') }}
            </div>
          </div>
          <button @click="removeDit(d.id)" class="text-red-500 hover:text-red-700 text-xs" title="Delete DIT">🗑️</button>
        </div>
      </div>
      <p v-else-if="!showDitForm" class="text-sm text-gray-400">No Data Import Templates defined yet.</p>
    </div>

    <!-- documents used (traceability) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">📄 Mapping reference documents</h3>
      <div v-if="refDocs.length === 0 && Object.keys(toolchain.documentsUsed).length === 0"
           class="text-sm text-gray-400">
        No mappings yet (or no source documents found). After adding a mapping,
        the latest document of the source structure appears here.
      </div>
      <div class="space-y-2">
        <div v-for="r in refDocs" :key="r.mappingId"
             class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">
            {{ r.sourceToolName }} → {{ r.targetToolName }}
            <span class="text-xs text-gray-400">({{ r.sourceStructure }})</span>
          </div>
          <div class="text-xs text-gray-500">📄 {{ r.docId }} — {{ r.title || 'untitled' }}</div>
        </div>
        <div v-for="(info, instanceId) in toolchain.documentsUsed" :key="'used-' + instanceId"
             class="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">#{{ instanceId }} — {{ info.toolName || '?' }} (imported)</div>
          <div class="text-xs text-gray-500">doc: {{ info.docId || '—' }}</div>
          <div v-if="info.importedFrom?.length" class="text-xs text-gray-500">
            imported from:
            <span v-for="(imp, i) in info.importedFrom" :key="i" class="mr-2">
              {{ imp.sourceToolName }} ({{ imp.sourceDocId }})
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Status / Diagnose der Beispieldaten -->
    <div v-if="reportStatus !== 'ok' || reportSummary"
         class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm"
         :class="{ 'bg-amber-50 border-amber-200': reportStatus !== 'ok' }">
      <div v-if="reportStatus === 'loading'" class="text-amber-700">⏳ Loading documents …</div>
      <div v-else-if="reportStatus === 'error'" class="text-red-600 font-medium">⚠ Error: {{ reportError }}</div>
      <div v-else-if="reportSummary" class="text-gray-700">
        <div class="font-medium mb-1">📊 Report status <span class="text-green-600">✓ loaded</span></div>
        <div class="flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
          <span>Case: <b>{{ reportSummary.case }}</b></span>
          <span>Vision: <b>{{ reportSummary.vision }}</b></span>
          <span>Mission: <b>{{ reportSummary.mission }}</b></span>
          <span>Values: <b>{{ reportSummary.values }}</b></span>
          <span>PESTEL: <b>{{ reportSummary.pestel }}</b></span>
          <span>SWOT: <b>{{ reportSummary.swot }}</b></span>
          <span>TOWS: <b>{{ reportSummary.tows }}</b></span>
          <span>Distance: <b>{{ reportSummary.distance }}</b></span>
          <span>Market: <b>{{ reportSummary.market }}</b></span>
        </div>
      </div>
    </div>

    <!-- Trace-Sunburst (Ringe: Vision im Zentrum -> Werte -> PESTEL -> SWOT -> TOWS -> …) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-1">🎡 Trace Sunburst <span class="text-xs text-gray-400 font-normal">(all factors — Vision in the center, rings outward)</span></h3>
      <p class="text-xs text-gray-500 mb-2">
        Click a segment to zoom into it (the rest fades). Click a factor to open its path below.
      </p>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <TraceSunburst v-else :report="traceReport" @select="onSunburstSelect" />
    </div>

    <!-- Lineage-Graph (fokussiert, dbt-Stil): nur die Kette des gewählten Faktors nach oben -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-1">🧬 Lineage Graph <span class="text-xs text-gray-400 font-normal">(focused — chain of the selected factor upward, max {{ 12 }} nodes)</span></h3>
      <p class="text-xs text-gray-500 mb-2">
        Shows only the upstream chain of <b>[{{ activeTraceCode || '…' }}]</b>: TOWS ← SWOT ← PESTEL ← Values.
        Select a factor in the Trace Path dropdown or click a segment in the Sunburst.
      </p>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <TraceGraph v-else :report="traceReport" :factor-code="activeTraceCode" />
    </div>

    <!-- Trace-Pfad (Call-Stack-Ansicht): Faktor anklicken -> Pfad von der Vision bis zum Faktor -->
    <div id="trace-path-section" class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">🪜 Trace Path <span class="text-xs text-gray-400 font-normal">(call-stack — Vision above, selected factor below)</span></h3>
      <div class="flex items-center gap-2 mb-3">
        <select v-model="activeTraceCode"
                class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white max-w-xl">
          <option value="" disabled>choose a factor…</option>
          <option v-for="o in traceOptionsList" :key="o.code" :value="o.code">{{ o.label }}</option>
        </select>
        <button v-if="traceReport" @click="loadTraceTree"
                class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50">
          ↻ Reload
        </button>
      </div>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <div v-else-if="traceTree" class="border border-gray-100 rounded-lg p-3 bg-gray-50/60">
        <TraceNode :node="traceTree" :depth="0" />
      </div>
      <div v-else class="text-sm text-gray-400">
        No traceable factors found.
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, watch, computed, onErrorCaptured } from 'vue'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { useCaseStore } from '../stores/caseStore.js'
import { useAuthStore } from '../stores/auth.js'
import { listStructures, loadDocuments, listDocuments } from '../services/docpouchService.js'
import client from '../services/docpouchService.js'
import TraceNode from '../components/TraceNode.vue'
import TraceSunburst from '../components/TraceSunburst.vue'
import TraceGraph from '../components/TraceGraph.vue'

const toolchain = useToolchainStore()
const toolsStore = useToolsStore()
const caseStore = useCaseStore()
const auth = useAuthStore()
const structures = ref([])
const structuresError = ref('')

const form = reactive({})

async function loadStructures() {
  try {
    structures.value = await listStructures() || []
  } catch (e) {
    structuresError.value = e?.message || 'Failed to load structures'
    console.warn('Strukturen konnten nicht geladen werden:', e)
  }
}

// Referenz-Quell-Dokumente je Mapping laden (aktuellstes Dokument der Quell-Struktur)
async function loadReferencedDocs() {
  refDocs.value = []
  for (const m of toolchain.dataFlow) {
    if (m.sourceType == null || m.sourceSubType == null) continue
    try {
      const docs = cachedByType(m.sourceType, m.sourceSubType) || (await loadDocuments(m.sourceType, m.sourceSubType))
      if (docs && docs.length) {
        refDocs.value.push({
          mappingId: m.id,
          sourceStructure: m.sourceStructure,
          sourceToolName: m.sourceToolName || '?',
          targetToolName: m.targetToolName || '?',
          docId: docs[0]._id,
          title: docs[0].title || ((docs[0].content || {}).name) || '',
        })
      }
    } catch (e) { /* einzelnes Mapping ignorieren */ }
  }
}

// ── Doc-Cache: alle Dokumente in EINEM Request laden, dann nur noch lokal nachschlagen
// (verhindert DocPouch-Rate-Limits bei ~25 Einzel-Fetches pro Seitenaufbau)
const docById = new Map()
const docList = ref([])
let docsLoaded = false

async function loadAllDocs() {
  try {
    const docs = await listDocuments()
    if (!Array.isArray(docs) || !docs.length) return
    docList.value = docs
    docById.clear()
    docs.forEach(d => { if (d._id) docById.set(d._id, d) })
    docsLoaded = true
  } catch (e) {
    console.warn('Doc cache konnte nicht geladen werden:', e)
  }
}

function cachedByType(type, subType) {
  if (!docsLoaded) return null
  return docList.value.filter(d => Number(d.type) === Number(type) && Number(d.subType) === Number(subType))
}

async function loadAll() {
  if (!caseStore.cases.length) await caseStore.loadCases()
  toolchain.loadForCase(caseStore.activeCaseId)
  if (!toolsStore.tools.length) await toolsStore.loadTools()
  await loadStructures()
  await loadAllDocs()
  await loadReferencedDocs()
  loadTraceTree()
  // Formular-Slots pro Verbindung anlegen (nachdem die Toolchain geladen ist)
  toolchain.connections.forEach((c) => {
    if (!form[c.id]) form[c.id] = { targetField: '', forwarded: false, selectedFields: [] }
  })
}

// Warten bis eingeloggt, dann laden
watch(() => auth.loggedIn, (v) => { if (v) loadAll() }, { immediate: true })
onMounted(() => { if (!auth.loggedIn) loadAll() })

const toolName = (instanceId) => {
  const t = toolchain.placedTools.find(x => x.instanceId === instanceId)
  return t ? t.name : ('#' + instanceId)
}

// Strukturen eines Tools über dessen Tool-Manager-assignments (Rolle -> type/subType).
// Bevorzugt die FRISCHEN Tool-Daten aus toolsStore (mit aktualisierten assignments),
// Fallback auf die gespeicherten Platzierungen.
function toolForName(name) {
  return toolsStore.tools.find(x => x.name === name)
      || toolchain.placedTools.find(x => x.name === name)
}

function toolStructures(name) {
  const t = toolForName(name)
  if (!t || !t.assignments) return []
  const entries = Object.values(t.assignments || {})
  const matched = []
  entries.forEach(a => {
    if (a && typeof a.type === 'number') {
      const s = structures.value.find(st => st.type === a.type && st.subType === a.subType)
      if (s && !matched.some(m => m._id === s._id)) matched.push(s)
    }
  })
  return matched
}

// Für ein Tool: vereinigte Feldnamen seiner Strukturen (fürs Zielfeld-Dropdown)
function targetFields(instanceId) {
  const set = new Set()
  toolStructures(toolName(instanceId)).forEach(s => {
    ;(s.fields || []).forEach(f => set.add(f.name))
  })
  return [...set]
}

const hideMeta = ref(true)  // Metadaten-Felder standardmäßig ausblenden
const collapsed = reactive({})  // pro Verbindung: Struktur-Listen eingeklappt?
const refDocs = ref([])  // Referenz-Quell-Dokumente je Mapping

const META_FIELDS = new Set([
  '_id', 'id', 'name', 'desc', 'description', 'title', 'status',
  'createdAt', 'updatedAt', 'analysisId', 'owner', 'responsible',
  'icon', 'source', 'promptUsed', 'sourceDocs', 'inheritedData',
])

function toggleStructures(connId) {
  collapsed[connId] = !collapsed[connId]
}

function loadExample() {
  const ok = toolchain.buildExampleToolchain(toolsStore.registeredTools)
  if (!ok) { alert('Chain tools not found. Open the Library first.'); return }
  loadReferencedDocs()
  alert('PawCam example toolchain loaded (tools, links and data flow reset).')
}

// ── Strategie-Bericht: aus den Dokumenten der Kette ein durchgängiges Strategie-Dokument bauen ──
function factorLabel(f) { return f?.factorText || f?.text || f?.title || f?.label || (typeof f === 'string' ? f : '') }
function factorDesc(f) { return f?.description || '' }
function escHtml(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }

const TOOL_KEYWORDS = { '1/0': 'vision', '11/1': 'pestel', '3/0': 'swot', '2/0': 'tows', '4/0': 'distance', '5/0': 'market' }

async function fetchDoc(type, subType) {
  try {
    const docs = cachedByType(type, subType) || (await loadDocuments(type, subType))
    if (!docs || !docs.length) return null
    // Case- + Tool-Keyword bevorzugt (z. B. "PawCam" + "pestel"), dann nur Case, sonst erstes Dokument
    const caseName = (caseStore.activeCase?.name || '').toLowerCase()
    const kw = (TOOL_KEYWORDS[`${type}/${subType}`] || '').toLowerCase()
    const find = (t) => (d) => (d.title || (d.content || {}).name || (d.content || {}).title || '').toLowerCase().includes(t)
    if (caseName && kw) {
      const both = docs.filter(d => find(caseName)(d) && find(kw)(d))
      const fresh = both.filter(d => !/(legacy|draft|copy|kopie|entwurf)/i.test(d.title || ''))
      const pool = fresh.length ? fresh : both
      if (pool.length) return pool[0]
    }
    if (caseName) {
      const match = docs.find(find(caseName))
      if (match) return match
    }
    return docs[0]
  } catch { return null }
}

async function fetchDocById(id) {
  if (docById.has(id)) return docById.get(id)
  try {
    const docs = await client.fetchDocuments({ _id: id })
    if (docs && docs.length) docById.set(id, docs[0])
    return docs && docs.length ? docs[0] : null
  } catch { return null }
}

// Corporate-Values-Hierarchie: corporateValue -> issues -> goals -> activities -> norms
async function buildValues(valueIds) {
  const out = []
  for (const [vi, vid] of (valueIds || []).entries()) {
    const v = await fetchDocById(vid)
    if (!v) continue
    const vc = v.content || {}
    const vcode = `CV${vi + 1}`
    const issues = []
    let normCounter = 0
    for (const [ii, iid] of (vc.issues || []).entries()) {
      const issue = await fetchDocById(iid)
      if (!issue) continue
      const ic = issue.content || {}
      const icode = `${vcode}-I${ii + 1}`
      const goals = []
      for (const [gi, gid] of (ic.goals || []).entries()) {
        const goal = await fetchDocById(gid)
        if (!goal) continue
        const gc = goal.content || {}
        const gcode = `${icode}-G${gi + 1}`
        const activities = []
        for (const [ai, aid] of (gc.activities || []).entries()) {
          const act = await fetchDocById(aid)
          if (!act) continue
          const ac = act.content || {}
          const acode = `${gcode}-A${ai + 1}`
          const norms = []
          for (const nid of (ac.norms || [])) {
            const norm = await fetchDocById(nid)
            if (!norm) continue
            const nc = norm.content || {}
            normCounter++
            norms.push({ name: nc.name, desc: nc.description || '', code: `${acode}-N${norms.length + 1}`, short: `${vcode}N${normCounter}` })
          }
          activities.push({ name: ac.name, desc: ac.desc || '', code: acode, norms })
        }
        goals.push({ name: gc.Name || gc.name, desc: gc.desc || '', code: gcode, activities })
      }
      issues.push({ name: ic.name, desc: ic.desc || '', code: icode, goals })
    }
    out.push({ name: vc.name, desc: vc.desc || '', code: vcode, issues })
  }
  return out
}

async function buildStrategyReport() {
  const r = { vision: null, mission: null, values: [], pestel: {}, swot: {}, tows: { SO: [], ST: [], WO: [], WT: [] }, distance: null, market: null }
  const v = await fetchDoc(1, 0)   // VMCV normativeCore
  if (v) {
    const c = v.content || {}
    r.vision = c.vision || null
    r.mission = c.mission || null
    r.values = await buildValues(Array.isArray(c.values) ? c.values : [])
  }
  const p = await fetchDoc(11, 1) || await fetchDoc(11, 0)  // PESTEL stakeholder input
  if (p) {
    const c = p.content || {}
    ;['political','economic','social','technological','environmental','legal'].forEach(k => {
      r.pestel[k] = Array.isArray(c[k]) ? c[k] : []
    })
  }
  const s = await fetchDoc(3, 0)   // SWOT
  if (s) {
    const c = s.content || {}
    r.swot = { strengths: c.strengths || [], weaknesses: c.weaknesses || [], opportunities: c.opportunities || [], threats: c.threats || [] }
  }
  const t = await fetchDoc(2, 0)   // TOWS
  if (t) {
    const c = t.content || {}
    ;(c.strategies || []).forEach(st => {
      const k = String(st?.type || '').toUpperCase()
      if (r.tows[k]) r.tows[k].push(st)
    })
  }
  r.distance = (await fetchDoc(4, 0))?.content || null   // DistanceCore
  r.market = (await fetchDoc(5, 0))?.content || null      // TAM-SAM-SOM
  return r
}

const PESTEL_LABELS = { political: 'Political', economic: 'Economic', social: 'Social', technological: 'Technological', environmental: 'Environmental', legal: 'Legal' }
const SWOT_LABELS = { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }
const TOWS_LABELS = { SO: 'SO — Strengths × Opportunities', ST: 'ST — Strengths × Threats', WO: 'WO — Weaknesses × Opportunities', WT: 'WT — Weaknesses × Threats' }

// Corporate-Values-Hierarchie als verschachtelte Markdown-Liste (Ebenen klar gekennzeichnet)
function valuesMarkdown(values) {
  if (!values.length) return '_No values document._'
  const lines = []
  values.forEach(v => {
    lines.push(`**${v.name}**${v.desc ? ' — ' + v.desc : ''}`)
    v.issues.forEach(i => {
      lines.push(`  - **Issue:** ${i.name}${i.desc ? ' — ' + i.desc : ''}`)
      i.goals.forEach(g => {
        lines.push(`    - **Goal:** ${g.name}${g.desc ? ' — ' + g.desc : ''}`)
        g.activities.forEach(a => {
          lines.push(`      - **Activity:** ${a.name}${a.desc ? ' — ' + a.desc : ''}`)
          a.norms.forEach(n => {
            lines.push(`        - **Norm:** ${n.name}${n.desc ? ' — ' + n.desc : ''}`)
          })
        })
      })
    })
  })
  return lines.join('\n')
}

function valuesHTML(values) {
  if (!values.length) return '<p><i>No values document.</i></p>'
  let h = ''
  values.forEach(v => {
    h += `<h3>${escHtml(v.name)}</h3>${v.desc ? `<p>${escHtml(v.desc)}</p>` : ''}<ul>`
    v.issues.forEach(i => {
      h += `<li><b>Issue:</b> ${escHtml(i.name)}${i.desc ? ' — ' + escHtml(i.desc) : ''}<ul>`
      i.goals.forEach(g => {
        h += `<li><b>Goal:</b> ${escHtml(g.name)}${g.desc ? ' — ' + escHtml(g.desc) : ''}<ul>`
        g.activities.forEach(a => {
          h += `<li><b>Activity:</b> ${escHtml(a.name)}${a.desc ? ' — ' + escHtml(a.desc) : ''}<ul>`
          a.norms.forEach(n => {
            h += `<li><b>Norm:</b> ${escHtml(n.name)}${n.desc ? ' — ' + escHtml(n.desc) : ''}</li>`
          })
          h += '</ul></li>'
        })
        h += '</ul></li>'
      })
      h += '</ul></li>'
    })
    h += '</ul>'
  })
  return h
}

// ── Contribution Trace: von jedem Faktor im letzten Tool die ganze Historie vorgelagerter Beiträge ──
function buildContributionTrace(r) {
  const swotById = {}
  Object.entries(r.swot).forEach(([cat, list]) => list.forEach(f => {
    const id = f.id
    if (id) swotById[id] = { id, code: f.code || id, text: factorLabel(f), cat }
  }))
  const pestelById = {}
  Object.entries(r.pestel).forEach(([cat, list]) => list.forEach(f => {
    if (f.id) pestelById[f.id] = { cat, id: f.id, text: factorLabel(f), code: f.code }
  }))
  // SWOT-Faktoren mit Faktor-genauer Provenienz (via _from -> PESTEL)
  const swotProvenance = []
  Object.entries(r.swot).forEach(([cat, list]) => list.forEach(f => {
    if (f._from && pestelById[f._from.id]) {
      swotProvenance.push({ swot: { id: f.id, text: factorLabel(f), cat }, pestel: pestelById[f._from.id] })
    }
  }))
  const tows = []
  Object.entries(r.tows).forEach(([k, list]) => list.forEach(s => {
    tows.push({ id: s.id, code: s.code, title: s.title, history: s.history, type: k, linked: (s.linkedFactors || []).map(id => swotById[id] ? { id, code: swotById[id].code, text: swotById[id].text } : { id, code: id, text: id }) })
  }))
  const towsByCode = {}
  tows.forEach(s => { towsByCode[s.code] = s })
  const distanceOpps = ((r.distance && r.distance.opportunities) || []).map(o => {
    const linked = (o.linkedStrategies || []).map(code => towsByCode[code] ? { code, title: towsByCode[code].title } : { code, title: code }).filter(Boolean)
    return { code: o?.code, text: factorLabel(o), history: o?.history, linked }
  })
  const marketFields = []
  if (r.market) {
    const rows = [['Market','marketName'],['Target segment','targetText'],['Filter','filterText'],['Population','marketPopulation'],['Price / unit','pricePerUnit'],['SAM %','samPercentage'],['Timeframe','timeframe']]
    rows.forEach(([label, key]) => { if (r.market[key] != null && r.market[key] !== '') marketFields.push({ label, value: r.market[key], code: r.market.code, history: r.market.history }) })
  }
  const pestelFactors = []
  Object.entries(r.pestel).forEach(([k, list]) => list.forEach(f => pestelFactors.push({ cat: k, text: factorLabel(f), code: f.code })))
  return { tows, distanceOpps, marketFields, pestelFactors, swotProvenance, values: r.values }
}

// Heuristik: welchem normativen Element ein PESTEL-Faktor zuzuordnen ist
function relatesTo(text) {
  const t = (text || '').toLowerCase()
  if (/(privacy|gdpr|data|pixel|surveillance|biometric|consent)/.test(t)) return 'Corporate Value: Data Privacy & Tech Ethics'
  if (/(animal welfare|welfare|pet care|care|sitter)/.test(t)) return 'Corporate Value: Animal Welfare & Safety / Service Quality'
  if (/(trust|transparen|humaniz|family|anxiety)/.test(t)) return 'Corporate Value: Trust & Transparency'
  if (/(mission|purpose|combine|care|serve)/.test(t)) return 'Mission'
  if (/(vision|world|future|see)/.test(t)) return 'Vision'
  return 'Mission / Vision'
}

function traceMarkdown(t, r) {
  const code = (c, txt) => (c ? `**[${c}]** ${txt}` : txt)
  let md = `## 9. Traceability (from the last tool back to the Vision)\n\n`
  md += `### 9.1 TAM-SAM-SOM markets ← Distance-from-Core\n\n`
  md += `| Code | Market field | Value | ← Distance-from-Core |\n|---|---|---|---|\n`
  if (t.marketFields.length) t.marketFields.forEach(m => md += `| ${m.code || '—'} | ${m.label} | ${m.value} | mapped from Distance-from-Core |\n`)
  else md += `| — | _no market document_ | | |\n`
  md += `\n### 9.2 Distance-from-Core factors ← TOWS strategies\n\n`
  md += `| Code | Distance-from-Core factor | History | ← TOWS strategies |\n|---|---|---|---|\n`
  if (t.distanceOpps.length) t.distanceOpps.forEach(x => md += `| ${x.code || '—'} | ${x.text} | ${x.history || '—'} | ${x.linked.length ? x.linked.map(l => `${l.code} ${l.title}`).join('; ') : '—'} |\n`)
  else md += `| — | _no distance-from-core document_ | | |\n`
  md += `\n### 9.3 TOWS strategies ← SWOT factors\n\n`
  md += `| Code | Strategy | History | ← SWOT factors |\n|---|---|---|---|\n`
  if (t.tows.length) t.tows.forEach(s => md += `| ${s.code || '—'} | ${s.title} | ${s.history || '—'} | ${s.linked.map(x => code(x.code, x.text)).join('; ')} |\n`)
  else md += `| — | _no strategies_ | | |\n`
  const provBySwot = {}
  t.swotProvenance.forEach(p => { provBySwot[p.swot.id] = `[${p.pestel.code || p.pestel.cat}] ${p.pestel.text}` })
  const swotAll = {}
  t.tows.forEach(s => s.linked.forEach(f => { if (!swotAll[f.id]) swotAll[f.id] = { code: f.code, text: f.text } }))
  md += `\n### 9.4 SWOT factors ← PESTEL factors\n\n`
  md += `| Code | SWOT factor | ← PESTEL factor |\n|---|---|---|\n`
  const se = Object.entries(swotAll)
  if (se.length) se.forEach(([id, f]) => md += `| ${f.code} | ${f.text} | ${provBySwot[id] || '—'} |\n`)
  else md += `| — | _no SWOT factors_ | |\n`
  md += `\n### 9.5 PESTEL factors → normative foundation (Values / Mission / Vision)\n\n`
  md += `| Code | PESTEL factor | Category | Relates to |\n|---|---|---|---|\n`
  if (t.pestelFactors.length) t.pestelFactors.forEach(p => md += `| ${p.code || '—'} | ${p.text} | ${p.cat} | ${relatesTo(p.text)} |\n`)
  else md += `| — | _no PESTEL factors_ | | |\n`
  md += `\n### 9.6 Normative foundation\n`
  md += `**Vision [V]:** ${r.vision?.title || '—'}\n`
  md += `**Mission [M]:** ${r.mission?.title || '—'}\n`
  md += `**Corporate Values [CV]:**\n`
  t.values.forEach(v => {
    md += `- **[${v.code}] ${v.name}**${v.desc ? ' — ' + v.desc : ''}\n`
    v.issues.forEach(i => {
      md += `  - **[${i.code}] Issue:** ${i.name}${i.desc ? ' — ' + i.desc : ''}\n`
      i.goals.forEach(g => {
        md += `    - **[${g.code}] Goal:** ${g.name}${g.desc ? ' — ' + g.desc : ''}\n`
        g.activities.forEach(a => {
          md += `      - **[${a.code}] Activity:** ${a.name}${a.desc ? ' — ' + a.desc : ''}\n`
          a.norms.forEach(n => {
            md += `        - **[${n.code} (${n.short})] Norm:** ${n.name}${n.desc ? ' — ' + n.desc : ''}\n`
          })
        })
      })
    })
  })
  return md
}

function traceHTML(t, r) {
  const provBySwot = {}
  t.swotProvenance.forEach(p => { provBySwot[p.swot.id] = `[${p.pestel.code || p.pestel.cat}] ${p.pestel.text}` })
  const swotAll = {}
  t.tows.forEach(s => s.linked.forEach(f => { if (!swotAll[f.id]) swotAll[f.id] = { code: f.id, text: f.text } }))
  const tbl = () => '<table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;font-size:12px;width:100%">'
  let h = `<h2>9. Traceability (from the last tool back to the Vision)</h2>`
  h += `<h3>9.1 TAM-SAM-SOM markets ← Distance-from-Core</h3>${tbl()}<thead><tr bgcolor="#f6f8fa"><th>Code</th><th>Market field</th><th>Value</th><th>← Distance-from-Core</th></tr></thead><tbody>`
  if (t.marketFields.length) t.marketFields.forEach(m => h += `<tr><td>${escHtml(m.code || '—')}</td><td>${escHtml(m.label)}</td><td>${escHtml(m.value)}</td><td>mapped from Distance-from-Core</td></tr>`)
  else h += '<tr><td colspan="4">no market document</td></tr>'
  h += '</tbody></table>'
  h += `<h3>9.2 Distance-from-Core factors ← TOWS strategies</h3>${tbl()}<thead><tr bgcolor="#f6f8fa"><th>Code</th><th>Factor</th><th>History</th><th>← TOWS strategies</th></tr></thead><tbody>`
  if (t.distanceOpps.length) t.distanceOpps.forEach(x => h += `<tr><td>${escHtml(x.code || '—')}</td><td>${escHtml(x.text)}</td><td>${escHtml(x.history || '—')}</td><td>${escHtml(x.linked.map(l => `${l.code} ${l.title}`).join('; '))}</td></tr>`)
  else h += '<tr><td colspan="4">no distance-from-core document</td></tr>'
  h += '</tbody></table>'
  h += `<h3>9.3 TOWS strategies ← SWOT factors</h3>${tbl()}<thead><tr bgcolor="#f6f8fa"><th>Code</th><th>Strategy</th><th>History</th><th>← SWOT factors</th></tr></thead><tbody>`
  if (t.tows.length) t.tows.forEach(s => h += `<tr><td>${escHtml(s.code || '—')}</td><td>${escHtml(s.title)}</td><td>${escHtml(s.history || '—')}</td><td>${escHtml(s.linked.map(x => `[${x.code}] ${x.text}`).join('; '))}</td></tr>`)
  else h += '<tr><td colspan="4">no strategies</td></tr>'
  h += '</tbody></table>'
  h += `<h3>9.4 SWOT factors ← PESTEL factors</h3>${tbl()}<thead><tr bgcolor="#f6f8fa"><th>Code</th><th>SWOT factor</th><th>← PESTEL factor</th></tr></thead><tbody>`
  const se = Object.entries(swotAll)
  if (se.length) se.forEach(([id, f]) => h += `<tr><td>${escHtml(f.code)}</td><td>${escHtml(f.text)}</td><td>${escHtml(provBySwot[id] || '—')}</td></tr>`)
  else h += '<tr><td colspan="3">no SWOT factors</td></tr>'
  h += '</tbody></table>'
  h += `<h3>9.5 PESTEL factors → normative foundation (Values / Mission / Vision)</h3>${tbl()}<thead><tr bgcolor="#f6f8fa"><th>Code</th><th>PESTEL factor</th><th>Category</th><th>Relates to</th></tr></thead><tbody>`
  if (t.pestelFactors.length) t.pestelFactors.forEach(p => h += `<tr><td>${escHtml(p.code || '—')}</td><td>${escHtml(p.text)}</td><td>${escHtml(p.cat)}</td><td>${escHtml(relatesTo(p.text))}</td></tr>`)
  else h += '<tr><td colspan="4">no PESTEL factors</td></tr>'
  h += '</tbody></table>'
  h += `<h3>9.6 Normative foundation</h3><p><b>Vision [V]:</b> ${escHtml(r.vision?.title || '—')} · <b>Mission [M]:</b> ${escHtml(r.mission?.title || '—')}</p><ul>`
  t.values.forEach(v => {
    h += `<li><b>[${escHtml(v.code)}] ${escHtml(v.name)}</b>${v.desc ? ' — ' + escHtml(v.desc) : ''}<ul>`
    v.issues.forEach(i => {
      h += `<li><b>[${escHtml(i.code)}] Issue:</b> ${escHtml(i.name)}${i.desc ? ' — ' + escHtml(i.desc) : ''}<ul>`
      i.goals.forEach(g => {
        h += `<li><b>[${escHtml(g.code)}] Goal:</b> ${escHtml(g.name)}${g.desc ? ' — ' + escHtml(g.desc) : ''}<ul>`
        g.activities.forEach(a => {
          h += `<li><b>[${escHtml(a.code)}] Activity:</b> ${escHtml(a.name)}${a.desc ? ' — ' + escHtml(a.desc) : ''}<ul>`
          a.norms.forEach(n => {
            h += `<li><b>[${escHtml(n.code)} (${escHtml(n.short)})] Norm:</b> ${escHtml(n.name)}${n.desc ? ' — ' + escHtml(n.desc) : ''}</li>`
          })
          h += '</ul></li>'
        })
        h += '</ul></li>'
      })
      h += '</ul></li>'
    })
    h += '</ul></li>'
  })
  h += '</ul>'
  return h
}

function renderMarkdown(r, caseName) {
  const quote = (o) => o && (o.title || o.text)
    ? `> **${o.title || ''}**${o.text ? '\n>\n> ' + o.text : ''}`
    : null
  let md = `# Strategic Assessment — ${caseName || 'Toolchain'}\n\n`
  md += `## 1. Vision\n\n${quote(r.vision) || '_No vision document._'}\n\n`
  md += `## 2. Mission\n\n${quote(r.mission) || '_No mission document._'}\n\n`
  md += `## 3. Corporate Values\n\n${valuesMarkdown(r.values)}\n\n## 4. External Environment (PESTEL)\n\n`
  const hasPestel = Object.values(r.pestel).some(a => a.length)
  if (hasPestel) {
    Object.keys(r.pestel).forEach(k => {
      const items = r.pestel[k]
      if (!items.length) return
      md += `### ${PESTEL_LABELS[k]}\n${items.map(f => `- ${factorLabel(f)}${factorDesc(f) ? ' — ' + factorDesc(f) : ''}`).join('\n')}\n\n`
    })
  } else md += '_No PESTEL document._\n\n'
  md += `## 5. SWOT Analysis\n\n`
  const hasSwot = Object.values(r.swot).some(a => a.length)
  if (hasSwot) {
    Object.keys(r.swot).forEach(k => {
      const items = r.swot[k]
      if (!items.length) return
      md += `### ${SWOT_LABELS[k]}\n${items.map(f => `- ${factorLabel(f)}${factorDesc(f) ? ' — ' + factorDesc(f) : ''}`).join('\n')}\n\n`
    })
  } else md += '_No SWOT document._\n\n'
  md += `## 6. Strategy Portfolio (TOWS)\n\n`
  const hasTows = Object.values(r.tows).some(a => a.length)
  if (hasTows) {
    Object.keys(r.tows).forEach(k => {
      const items = r.tows[k]
      if (!items.length) return
      md += `### ${TOWS_LABELS[k]}\n${items.map(x => `- **${x.title}** — ${x.description || ''}`).join('\n')}\n\n`
    })
  } else md += '_No TOWS document._\n\n'
  md += `## 7. Distance from Core\n\n`
  if (r.distance) {
    if (Array.isArray(r.distance.coreElements) && r.distance.coreElements.length) md += `**Core elements:** ${r.distance.coreElements.join(', ')}\n\n`
    if (Array.isArray(r.distance.opportunities) && r.distance.opportunities.length) md += `**Opportunities:**\n${r.distance.opportunities.map(x => `- ${factorLabel(x)}`).join('\n')}\n\n`
    const keys = ['customerSegments','products','geographies','capabilities','verticalIntegration','channels','needs']
    keys.forEach(k => { if (r.distance[k]) md += `- **${k}:** ${r.distance[k]}\n` })
    md += '\n'
  } else md += '_No distance-from-core document._\n\n'
  md += `## 8. Market Assessment (TAM-SAM-SOM)\n\n`
  if (r.market) {
    const rows = [['Market','marketName'],['Sector','marketSector'],['Population','marketPopulation'],['Price / unit','pricePerUnit'],['SAM %','samPercentage'],['Target segment','targetText'],['Timeframe','timeframe'],['Filter','filterText']]
    rows.forEach(([label, key]) => { if (r.market[key] != null && r.market[key] !== '') md += `- **${label}:** ${r.market[key]}\n` })
  } else md += '_No market document._\n'
  md += '\n' + traceMarkdown(buildContributionTrace(r), r)
  return md
}

function renderHTML(r, caseName) {
  const list = (items, fn) => items.length ? `<ul>${items.map(x => `<li>${fn(x)}</li>`).join('')}</ul>` : ''
  let h = `<html><head><title>Strategic Assessment — ${escHtml(caseName || 'Toolchain')}</title>
    <style>
      body{font-family:Helvetica,Arial,sans-serif;margin:30px;color:#222;line-height:1.5}
      h1{color:#2b6cb0;border-bottom:2px solid #2b6cb0;padding-bottom:6px}
      h2{color:#2c3e50;margin-top:26px;border-bottom:1px solid #eee;padding-bottom:4px}
      h3{color:#2b6cb0;margin-top:16px}
      blockquote{color:#444;font-style:italic;border-left:4px solid #2b6cb0;margin:8px 0;padding:6px 14px;background:#f7fafc}
      ul{margin:6px 0;padding-left:22px}
      li{margin:3px 0}
      @media print{body{margin:10mm}}
    </style></head><body>
    <h1>Strategic Assessment — ${escHtml(caseName || 'Toolchain')}</h1>`
  h += `<h2>1. Vision</h2>${r.vision && (r.vision.title || r.vision.text)
    ? `<blockquote><b>${escHtml(r.vision.title || '')}</b>${r.vision.text ? '<br>' + escHtml(r.vision.text) : ''}</blockquote>`
    : '<p><i>No vision document.</i></p>'}`
  h += `<h2>2. Mission</h2>${r.mission && (r.mission.title || r.mission.text)
    ? `<blockquote><b>${escHtml(r.mission.title || '')}</b>${r.mission.text ? '<br>' + escHtml(r.mission.text) : ''}</blockquote>`
    : '<p><i>No mission document.</i></p>'}`
  h += `<h2>3. Corporate Values</h2>${valuesHTML(r.values)}`
  h += `<h2>4. External Environment (PESTEL)</h2>`
  const hasPestel = Object.values(r.pestel).some(a => a.length)
  if (hasPestel) {
    Object.keys(r.pestel).forEach(k => {
      const items = r.pestel[k]
      if (!items.length) return
      h += `<h3>${PESTEL_LABELS[k]}</h3>${list(items, f => `<b>${escHtml(factorLabel(f))}</b>${factorDesc(f) ? ' — ' + escHtml(factorDesc(f)) : ''}`)}`
    })
  } else h += '<p><i>No PESTEL document.</i></p>'
  h += `<h2>5. SWOT Analysis</h2>`
  const hasSwot = Object.values(r.swot).some(a => a.length)
  if (hasSwot) {
    Object.keys(r.swot).forEach(k => {
      const items = r.swot[k]
      if (!items.length) return
      h += `<h3>${SWOT_LABELS[k]}</h3>${list(items, f => `<b>${escHtml(factorLabel(f))}</b>${factorDesc(f) ? ' — ' + escHtml(factorDesc(f)) : ''}`)}`
    })
  } else h += '<p><i>No SWOT document.</i></p>'
  h += `<h2>6. Strategy Portfolio (TOWS)</h2>`
  const hasTows = Object.values(r.tows).some(a => a.length)
  if (hasTows) {
    Object.keys(r.tows).forEach(k => {
      const items = r.tows[k]
      if (!items.length) return
      h += `<h3>${TOWS_LABELS[k]}</h3>${list(items, x => `<b>${escHtml(x.title)}</b> — ${escHtml(x.description || '')}`)}`
    })
  } else h += '<p><i>No TOWS document.</i></p>'
  h += `<h2>7. Distance from Core</h2>`
  if (r.distance) {
    if (Array.isArray(r.distance.coreElements) && r.distance.coreElements.length) h += `<p><b>Core elements:</b> ${escHtml(r.distance.coreElements.join(', '))}</p>`
    if (Array.isArray(r.distance.opportunities) && r.distance.opportunities.length) h += `<h3>Opportunities</h3>${list(r.distance.opportunities, x => escHtml(factorLabel(x)))}`
    const keys = ['customerSegments','products','geographies','capabilities','verticalIntegration','channels','needs']
    keys.forEach(k => { if (r.distance[k]) h += `<p><b>${escHtml(k)}:</b> ${escHtml(r.distance[k])}</p>` })
  } else h += '<p><i>No distance-from-core document.</i></p>'
  h += `<h2>8. Market Assessment (TAM-SAM-SOM)</h2>`
  if (r.market) {
    h += '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-size:13px">'
    const rows = [['Market','marketName'],['Sector','marketSector'],['Population','marketPopulation'],['Price / unit','pricePerUnit'],['SAM %','samPercentage'],['Target segment','targetText'],['Timeframe','timeframe'],['Filter','filterText']]
    rows.forEach(([label, key]) => { if (r.market[key] != null && r.market[key] !== '') h += `<tr><th align="left" bgcolor="#f6f8fa">${label}</th><td>${escHtml(r.market[key])}</td></tr>` })
    h += '</table>'
  } else h += '<p><i>No market document.</i></p>'
  h += traceHTML(buildContributionTrace(r), r)
  h += '</body></html>'
  return h
}

async function exportMarkdown() {
  try {
    const r = await buildStrategyReport()
    const md = renderMarkdown(r, caseStore.activeCase?.name)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'strategic-assessment.md'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('Export failed: ' + (e?.message || e))
  }
}

async function exportPDF() {
  try {
    const r = await buildStrategyReport()
    const html = renderHTML(r, caseStore.activeCase?.name)
    const win = window.open('', '_blank')
    if (!win) { alert('Popup blocked'); return }
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => { try { win.print() } catch (e) { /* ignore */ } }, 400)
  } catch (e) {
    alert('Export failed: ' + (e?.message || e))
  }
}

// ── Trace-Pfad (Call-Stack-Ansicht): Faktor anklicken -> Pfad von der Vision bis zum Faktor ──
const traceReport = ref(null)
const activeTraceCode = ref('')
const traceTree = ref(null)
const traceOptionsList = ref([])
const reportStatus = ref('loading')
const reportError = ref('')

function traceResolve(r, code) {
  if (code === 'V') return { code: 'V', label: r.vision?.title || 'Vision', type: 'vision' }
  if (code === 'M') return { code: 'M', label: r.mission?.title || 'Mission', type: 'mission' }
  if (code === 'MKT1' && r.market) return { code: 'MKT1', label: r.market.marketName || 'Market', type: 'market' }
  if (code === 'CV1') {
    const v = r.values[0]
    return { code: 'CV1', label: v ? `Corporate Value: ${v.name}` : 'Corporate Value', type: 'value' }
  }
  for (const [cat, list] of Object.entries(r.pestel)) {
    const f = list.find(x => x.code === code)
    if (f) return { code, label: factorLabel(f), type: 'pestel', cat }
  }
  const d = (r.distance?.opportunities || []).find(x => x.code === code)
  if (d) return { code, label: factorLabel(d), type: 'distance' }
  for (const [k, list] of Object.entries(r.tows)) {
    const s = list.find(x => x.code === code)
    if (s) return { code, label: s.title, type: 'tows' }
  }
  for (const [cat, list] of Object.entries(r.swot)) {
    const f = list.find(x => x.code === code)
    if (f) return { code, label: factorLabel(f), type: 'swot', cat }
  }
  return null
}

function traceSources(r, node) {
  const t = node.type
  if (t === 'market') return (r.distance?.opportunities || []).map(o => ({ code: o.code }))
  if (t === 'distance') {
    const o = (r.distance?.opportunities || []).find(x => x.code === node.code)
    return (o?.linkedStrategies || []).map(c => ({ code: c }))
  }
  if (t === 'tows') {
    for (const list of Object.values(r.tows)) {
      const s = list.find(x => x.code === node.code)
      if (s) return (s.linkedFactors || []).map(id => {
        for (const flist of Object.values(r.swot)) {
          const f = flist.find(x => x.id === id)
          if (f) return { code: f.code || id }
        }
        return { code: id }
      })
    }
  }
  if (t === 'swot') {
    for (const flist of Object.values(r.swot)) {
      const f = flist.find(x => x.code === node.code)
      if (f) return f._from && f._from.code ? [{ code: f._from.code }] : []
    }
  }
  if (t === 'pestel') {
    for (const flist of Object.values(r.pestel)) {
      const f = flist.find(x => x.code === node.code)
      if (f) {
        const rel = relatesTo(factorLabel(f))
        if (/Vision/.test(rel)) return [{ code: 'V' }]
        if (/Mission/.test(rel)) return [{ code: 'M' }]
        return [{ code: 'CV1' }]
      }
    }
  }
  if (t === 'value') return [{ code: 'M' }]
  if (t === 'mission') return [{ code: 'V' }]
  return []
}

function buildTracePathNode(r, code, depth = 0) {
  if (depth > 30) return null
  const node = traceResolve(r, code)
  if (!node) return null
  const srcs = traceSources(r, node)
  return {
    ...node,
    target: depth === 0,
    children: srcs.length ? [buildTracePathNode(r, srcs[0].code, depth + 1)].filter(Boolean) : [],
    extra: srcs.slice(1).map(s => buildTracePathNode(r, s.code, depth + 1)).filter(Boolean),
  }
}

function buildTraceOptions(r) {
  const opts = []
  if (r.market) opts.push({ code: 'MKT1', label: `Market — ${r.market.marketName || 'TAM-SAM-SOM'}` })
  ;(r.distance?.opportunities || []).forEach(o => opts.push({ code: o.code, label: `Distance [${o.code}] — ${factorLabel(o)}` }))
  Object.values(r.tows).forEach(list => list.forEach(s => opts.push({ code: s.code, label: `Strategy [${s.code}] — ${s.title}` })))
  Object.entries(r.swot).forEach(([cat, list]) => list.forEach(f => opts.push({ code: f.code, label: `${SWOT_LABELS[cat]} [${f.code}] — ${factorLabel(f)}` })))
  Object.entries(r.pestel).forEach(([cat, list]) => list.forEach(f => opts.push({ code: f.code, label: `${PESTEL_LABELS[cat]} [${f.code}] — ${factorLabel(f)}` })))
  opts.push({ code: 'CV1', label: 'Corporate Values [CV1]' })
  opts.push({ code: 'M', label: 'Mission [M]' })
  opts.push({ code: 'V', label: 'Vision [V]' })
  return opts
}

async function loadTraceTree() {
  try {
    reportStatus.value = 'loading'
    const r = await buildStrategyReport()
    traceReport.value = r
    traceOptionsList.value = buildTraceOptions(r)
    reportStatus.value = 'ok'
    if (!activeTraceCode.value) activeTraceCode.value = traceOptionsList.value[0]?.code || ''
    else buildTraceTree()
  } catch (e) {
    reportError.value = e?.message || String(e)
    reportStatus.value = 'error'
    console.error('buildStrategyReport failed:', e)
  }
}

const reportSummary = computed(() => {
  if (!traceReport.value) return null
  const r = traceReport.value
  return {
    case: caseStore.activeCase?.name || '—',
    vision: r.vision?.title || '—',
    mission: r.mission?.title || '—',
    values: r.values.length,
    pestel: Object.values(r.pestel || {}).flat().length,
    swot: Object.values(r.swot || {}).flat().length,
    tows: Object.values(r.tows || {}).flat().length,
    distance: (r.distance?.opportunities || []).length,
    market: r.market?.marketName || '—',
  }
})

onErrorCaptured((err, instance, info) => {
  reportError.value = err?.message || String(err)
  reportStatus.value = 'error'
  console.error('Captured view error:', err, info)
  return false
})

function buildTraceTree() {
  if (!traceReport.value || !activeTraceCode.value) return
  traceTree.value = buildTracePathNode(traceReport.value, activeTraceCode.value)
}

watch(activeTraceCode, () => buildTraceTree())

function onSunburstSelect(code) {
  if (!code) return
  activeTraceCode.value = code
  const el = document.querySelector('#trace-path-section')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// Strukturen des Quell-Tools dieser Verbindung
function sourceStructuresFor(conn) {
  return toolStructures(toolName(conn.startId))
}

// Daten-Felder einer Struktur (Meta-Felder bei hideMeta ausgeblendet;
// bereits genutzte Felder dieser Verbindung zuerst)
function structureFields(conn, s) {
  const used = new Set()
  mappingsFor(conn).forEach(m => (m.fieldMappings || []).forEach(fm => used.add(fm.source)))
  const fields = (s.fields || []).map(x => x.name).filter(n => !hideMeta.value || !META_FIELDS.has(n))
  return [...fields].sort((a, b) =>
    (Number(used.has(b)) - Number(used.has(a))) || a.localeCompare(b)
  )
}

function canAdd(conn) {
  const f = form[conn.id]
  return f && f.targetField && f.selectedFields && f.selectedFields.length > 0
}

// ── Data Import Templates (DIT): was ein Tool von welcher Struktur importiert und WIE ──
const showDitForm = ref(false)
const ditForm = reactive({ name: '', sourceTool: '', sourceStructure: '', targetTool: '', mappings: {} })

const ditToolOptions = computed(() => {
  const list = toolsStore.registeredTools.length ? toolsStore.registeredTools : toolchain.placedTools
  return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
})

const ditStructures = computed(() => (ditForm.sourceTool ? toolStructures(ditForm.sourceTool) : []))

const ditFields = computed(() => {
  const s = ditStructures.value.find(x => x.name === ditForm.sourceStructure)
  return s ? (s.fields || []).map(f => f.name) : []
})

// Zielfelder des importierenden Tools (für die Feld-Zuordnung)
const ditTargetFields = computed(() => {
  if (!ditForm.targetTool) return []
  const set = new Set()
  toolStructures(ditForm.targetTool).forEach(s => { (s.fields || []).forEach(f => set.add(f.name)) })
  return [...set]
})

const canSaveDit = computed(() =>
  ditForm.name.trim() && ditForm.sourceTool && ditForm.sourceStructure && ditForm.targetTool &&
  Object.keys(ditForm.mappings).length > 0
)

function toggleDitForm() {
  showDitForm.value = !showDitForm.value
  if (!showDitForm.value) resetDitForm()
}

function resetDitForm() {
  ditForm.name = ''
  ditForm.sourceTool = ''
  ditForm.sourceStructure = ''
  ditForm.targetTool = ''
  ditForm.mappings = {}
}

function saveDit() {
  const s = ditStructures.value.find(x => x.name === ditForm.sourceStructure)
  if (!s) return
  const mappings = Object.entries(ditForm.mappings)
    .filter(([, target]) => target)
    .map(([source, target]) => ({ source, target }))
  toolchain.addDit({
    name: ditForm.name.trim(),
    sourceTool: ditForm.sourceTool,
    sourceStructure: s.name,
    sourceType: s.type,
    sourceSubType: s.subType,
    targetTool: ditForm.targetTool,
    mappings,
  })
  resetDitForm()
  showDitForm.value = false
}

function removeDit(id) {
  if (confirm('DIT wirklich löschen?')) toolchain.removeDit(id)
}

// DITs, deren Quelle UND Ziel zu dieser Verbindung passen (als Template anwendbar)
function ditPresetsFor(conn) {
  const srcStructs = new Set(sourceStructuresFor(conn).map(s => s.name))
  const startName = toolName(conn.startId)
  const endName = toolName(conn.endId)
  return toolchain.dits.filter(d =>
    srcStructs.has(d.sourceStructure) && d.sourceTool === startName && d.targetTool === endName
  )
}

// Template anwenden: legt die Datenfluss-Mappings direkt an (gruppiert nach Zielfeld)
function applyDitPreset(conn, ditId) {
  if (!ditId) return
  const dit = toolchain.dits.find(d => d.id === ditId)
  if (!dit) return
  // Legacy-DITs (vor Feld-Zuordnung): Felder ohne Ziel -> best effort 1:1
  const mappings = (dit.mappings && dit.mappings.length)
    ? dit.mappings
    : (dit.fields || []).map(f => ({ source: f, target: dit.targetField || f }))
  const byTarget = {}
  mappings.forEach(({ source, target }) => {
    if (!target || !source) return
    ;(byTarget[target] = byTarget[target] || []).push(source)
  })
  let added = 0
  Object.entries(byTarget).forEach(([targetField, sources]) => {
    const exists = toolchain.dataFlow.some(m =>
      m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId &&
      m.sourceStructure === dit.sourceStructure && m.targetField === targetField &&
      sources.every(s => (m.fieldMappings || []).some(fm => fm.source === s && fm.target === targetField)))
    if (exists) return
    toolchain.addDataFlowMapping({
      sourceInstanceId: conn.startId,
      targetInstanceId: conn.endId,
      sourceToolName: dit.sourceTool,
      targetToolName: dit.targetTool,
      sourceStructure: dit.sourceStructure,
      sourceType: dit.sourceType,
      sourceSubType: dit.sourceSubType,
      targetField,
      forwarded: false,
      fieldMappings: sources.map(source => ({ source, target: targetField })),
    })
    added++
  })
  if (added === 0) alert('No new mappings added (already present).')
}

const mappingsFor = (conn) =>
  toolchain.dataFlow.filter(m => m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId)

// Aktuelle Auswahl (Struktur + Felder + Zielfeld) des Verbindungs-Editors als DIT-Template speichern
function saveCurrentAsDit(conn) {
  const f = form[conn.id]
  if (!canAdd(conn)) return
  const targetField = f.targetField
  const byStructure = {}
  ;(f.selectedFields || []).forEach((v) => {
    const idx = v.lastIndexOf('::')
    const structName = v.slice(0, idx)
    const field = v.slice(idx + 2)
    if (!byStructure[structName]) byStructure[structName] = []
    byStructure[structName].push(field)
  })
  const srcName = toolName(conn.startId)
  const tgtName = toolName(conn.endId)
  Object.entries(byStructure).forEach(([structName, fields]) => {
    const st = structures.value.find(s => s.name === structName)
    const defaultName = `${tgtName} ← ${structName}`
    const name = prompt('DIT name', defaultName)?.trim()
    if (!name) return
    toolchain.addDit({
      name,
      sourceTool: srcName,
      sourceStructure: structName,
      sourceType: st?.type,
      sourceSubType: st?.subType,
      targetTool: tgtName,
      mappings: fields.map(source => ({ source, target: targetField })),
    })
  })
}

const targetLabel = (m) => {
  const fms = (m.fieldMappings || []).map(fm => fm.target)
  return [...new Set(fms)].join(', ') || (m.targetField || '?')
}

function addMapping(conn) {
  const f = form[conn.id]
  if (!canAdd(conn)) return
  // Getickte Felder nach Quell-Struktur gruppieren -> je Struktur ein Mapping
  const byStructure = {}
  ;(f.selectedFields || []).forEach((v) => {
    const idx = v.lastIndexOf('::')
    const structName = v.slice(0, idx)
    const field = v.slice(idx + 2)
    if (!byStructure[structName]) byStructure[structName] = []
    byStructure[structName].push(field)
  })
  Object.entries(byStructure).forEach(([structName, fields]) => {
    const st = structures.value.find(s => s.name === structName)
    toolchain.addDataFlowMapping({
      sourceInstanceId: conn.startId,
      targetInstanceId: conn.endId,
      sourceToolName: toolName(conn.startId),
      targetToolName: toolName(conn.endId),
      sourceStructure: structName,
      sourceType: st ? st.type : undefined,
      sourceSubType: st ? st.subType : undefined,
      targetField: f.targetField,
      forwarded: !!f.forwarded,
      fieldMappings: fields.map(name => ({ source: name, target: f.targetField })),
    })
  })
  f.targetField = ''
  f.forwarded = false
  f.selectedFields = []
}

function removeMapping(id) {
  toolchain.removeDataFlowMapping(id)
}
</script>

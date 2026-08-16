<template>
  <div class="px-6 py-6 space-y-6">
    <!-- DEBUG: Zustandsanzeige, damit wir sehen, was geladen ist -->
    <div class="bg-amber-50 border border-amber-300 rounded-lg p-3 text-xs text-gray-700 font-mono">
      DEBUG: loggedIn={{ auth.loggedIn }} | cases={{ caseStore.cases.length }} | tools={{ toolsStore.tools.length }}
      | structures={{ structures.length }} | connections={{ toolchain.connections.length }} | placed={{ toolchain.placedTools.length }}
      <div v-if="structuresError" class="text-red-600">Structures error: {{ structuresError }}</div>
    </div>

    <div>
      <h2 class="text-2xl font-bold text-gray-900">🔀 Data Flow</h2>
      <p class="text-sm text-gray-500 mt-1">
        Ticke die Felder eines Quell-Tools, die als Input in das nächste Tool fliessen.
        Weitervererbte (forwarded) Daten reichen bis ans Ende der Kette.
      </p>
      <label class="inline-flex items-center gap-1.5 text-xs text-gray-600 mt-2">
        <input type="checkbox" v-model="hideMeta" /> Metadaten ausblenden (name, desc, title, …)
      </label>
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
            <span class="font-medium text-gray-700">Input in {{ toolName(conn.endId) }}:</span>
            <select v-model="form[conn.id].targetField"
                    class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white">
              <option value="" disabled>target field…</option>
              <option v-for="f in targetFields(conn.endId)" :key="f" :value="f">{{ f }}</option>
            </select>
            <label class="flex items-center gap-1 text-xs text-gray-600">
              <input type="checkbox" v-model="form[conn.id].forwarded" /> forwarded
            </label>
            <button @click="addMapping(conn)" :disabled="!canAdd(conn)"
                    class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              + Add mapping
            </button>
            <button @click="toggleStructures(conn.id)"
                    class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50">
              {{ collapsed[conn.id] ? '▸ Strukturen zeigen' : '▾ Strukturen verbergen' }}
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
              Keine Strukturen für {{ toolName(conn.startId) }} registriert.
            </p>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="bg-white rounded-xl border border-gray-200 shadow-sm p-4 text-sm text-gray-400">
      No connections yet. Link tools in the Workspace first.
    </div>

    <!-- documents used (traceability) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">📄 Referenz-Dokumente der Mappings</h3>
      <div v-if="refDocs.length === 0 && Object.keys(toolchain.documentsUsed).length === 0"
           class="text-sm text-gray-400">
        Noch keine Mappings (oder keine Quell-Dokumente gefunden). Nach dem Anlegen eines Mappings
        erscheint hier das aktuellste Dokument der Quell-Struktur.
      </div>
      <div class="space-y-2">
        <div v-for="r in refDocs" :key="r.mappingId"
             class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">
            {{ r.sourceToolName }} → {{ r.targetToolName }}
            <span class="text-xs text-gray-400">({{ r.sourceStructure }})</span>
          </div>
          <div class="text-xs text-gray-500">📄 {{ r.docId }} — {{ r.title || 'ohne Titel' }}</div>
        </div>
        <div v-for="(info, instanceId) in toolchain.documentsUsed" :key="'used-' + instanceId"
             class="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">#{{ instanceId }} — {{ info.toolName || '?' }} (importiert)</div>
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
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, watch } from 'vue'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { useCaseStore } from '../stores/caseStore.js'
import { useAuthStore } from '../stores/auth.js'
import { listStructures, loadDocuments } from '../services/docpouchService.js'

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
      const docs = await loadDocuments(m.sourceType, m.sourceSubType)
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

async function loadAll() {
  if (!caseStore.cases.length) await caseStore.loadCases()
  toolchain.loadForCase(caseStore.activeCaseId)
  if (!toolsStore.tools.length) await toolsStore.loadTools()
  await loadStructures()
  await loadReferencedDocs()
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

const mappingsFor = (conn) =>
  toolchain.dataFlow.filter(m => m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId)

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

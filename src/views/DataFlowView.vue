<template>
  <div class="px-6 py-6 space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">🔀 Data Flow</h2>
      <p class="text-sm text-gray-500 mt-1">
        Define which structures and fields of an upstream tool flow into the next tool.
        Inherited (forwarded) data keeps flowing further down the chain.
      </p>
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
            <span class="text-gray-700">{{ m.targetField }}</span>
            <span v-if="m.forwarded" class="ml-auto text-xs px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">↗ forwarded</span>
            <button @click="removeMapping(m.id)" class="ml-auto text-red-500 hover:text-red-700 text-xs" title="Remove mapping">✕</button>
          </div>
        </div>
        <p v-else class="text-xs text-gray-400 mb-3">No data flow defined for this connection yet.</p>

        <!-- add mapping form -->
        <div class="flex flex-wrap items-center gap-2 text-sm">
          <select v-model="form[conn.id].sourceStructure"
                  class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm flex-1 min-w-[200px] bg-white">
            <option value="" disabled>source structure…</option>
            <option v-for="s in structures" :key="s._id" :value="s.name">
              {{ s.name }} ({{ s.type }}/{{ s.subType }})
            </option>
          </select>
          <span class="text-gray-400">→</span>
          <input v-model="form[conn.id].targetField" placeholder="target field (e.g. company)"
                 class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm flex-1 min-w-[150px]" />
          <label class="flex items-center gap-1 text-xs text-gray-600">
            <input type="checkbox" v-model="form[conn.id].forwarded" /> forwarded
          </label>
          <button @click="addMapping(conn)" class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700">
            + Add mapping
          </button>
        </div>
      </div>
    </div>
    <div v-else class="bg-white rounded-xl border border-gray-200 shadow-sm p-4 text-sm text-gray-400">
      No connections yet. Link tools in the Workspace first.
    </div>

    <!-- documents used (traceability) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">📄 Documents used</h3>
      <div v-if="Object.keys(toolchain.documentsUsed).length === 0" class="text-sm text-gray-400">
        No documents recorded yet. Imported data will be listed here.
      </div>
      <div v-else class="space-y-2">
        <div v-for="(info, instanceId) in toolchain.documentsUsed" :key="instanceId"
             class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">#{{ instanceId }} — {{ info.toolName || '?' }}</div>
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
import { reactive, onMounted, ref } from 'vue'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { listStructures } from '../services/docpouchService.js'

const toolchain = useToolchainStore()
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
onMounted(loadStructures)

const toolName = (instanceId) => {
  const t = toolchain.placedTools.find(x => x.instanceId === instanceId)
  return t ? t.name : ('#' + instanceId)
}

const mappingsFor = (conn) =>
  toolchain.dataFlow.filter(m => m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId)

function addMapping(conn) {
  const f = form[conn.id]
  if (!f || !f.sourceStructure.trim() || !f.targetField.trim()) return
  const st = structures.value.find(s => s.name === f.sourceStructure)
  toolchain.addDataFlowMapping({
    sourceInstanceId: conn.startId,
    targetInstanceId: conn.endId,
    sourceToolName: toolName(conn.startId),
    targetToolName: toolName(conn.endId),
    sourceStructure: f.sourceStructure.trim(),
    sourceType: st ? st.type : undefined,
    sourceSubType: st ? st.subType : undefined,
    targetField: f.targetField.trim(),
    forwarded: !!f.forwarded,
    fieldMappings: [{ source: f.sourceStructure.trim(), target: f.targetField.trim() }],
  })
  f.sourceStructure = ''
  f.targetField = ''
  f.forwarded = false
}

function removeMapping(id) {
  toolchain.removeDataFlowMapping(id)
}

// Initialisieren: pro Verbindung ein Formular-Slot anlegen
toolchain.connections.forEach((c) => {
  if (!form[c.id]) form[c.id] = { sourceStructure: '', targetField: '', forwarded: false }
})
</script>

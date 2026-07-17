<template>
  <div class="flex gap-0" style="height: calc(100vh - 64px)">

    <!-- ══════════════════════════════════════════════════════════
         LINKE SPALTE: Tool-Bibliothek (kompakt, dragbar)
    ═══════════════════════════════════════════════════════════════ -->
    <div class="w-72 flex-shrink-0 flex flex-col bg-white border-r border-gray-200">

      <div class="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide">🧩 Bibliothek</h2>
        <span class="text-xs text-gray-400">{{ tools.length }} Tools</span>
      </div>

      <div class="flex-1 overflow-y-auto p-3 space-y-2">
        <div v-for="tool in tools" :key="tool.id"
             draggable="true"
             @dragstart="onDragStart($event, tool)"
             class="p-3 rounded-lg border border-gray-200 cursor-move hover:shadow-md
                    hover:border-indigo-300 transition-all bg-white select-none">
          <div class="flex items-center gap-2">
            <span class="text-xl flex-shrink-0">{{ tool.icon }}</span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-900 truncate leading-tight">{{ tool.name }}</p>
              <div class="flex gap-1 mt-1">
                <span class="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                      :class="typeBadgeClass(tool.type)">
                  {{ typeLabel(tool.type) }}
                </span>
                <span class="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-full">
                  W{{ tool.week }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         RECHTE SPALTE: Canvas (Drop-Zone für Tools + Verbindungen)
    ═══════════════════════════════════════════════════════════════ -->
    <div class="flex-1 flex flex-col bg-gray-50">

      <!-- Canvas Header -->
      <div class="bg-white border-b border-gray-200 px-5 py-3 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide">🔗 Canvas</h2>
        <div class="flex items-center gap-2">
          <button v-if="isConnecting" @click="cancelConnection"
                  class="px-3 py-1.5 text-xs bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors">
            ✕ Verbindung abbrechen
          </button>
          <button @click="toolchain.clearAll"
                  class="px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
            🗑 Leeren
          </button>
        </div>
      </div>

      <!-- Canvas Area -->
      <div ref="canvasRef"
           class="flex-1 relative overflow-hidden"
           @dragover="onDragOver"
           @dragenter="onDragEnter"
           @dragleave="onDragLeave"
           @drop="onDrop"
           :class="{ 'bg-blue-50': isDragOver }">

        <!-- SVG Verbindungslinien -->
        <svg class="absolute inset-0 w-full h-full pointer-events-none select-none"
             style="z-index: 1">
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7"
                    refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#3B82F6"/>
            </marker>
          </defs>
          <g v-for="conn in connections" :key="conn.id">
            <line :x1="conn.startTool.x + 100" :y1="conn.startTool.y + 42"
                  :x2="conn.endTool.x + 100" :y2="conn.endTool.y + 42"
                  stroke="#3B82F6" stroke-width="2" marker-end="url(#arrowhead)"/>
            <circle :cx="(conn.startTool.x + conn.endTool.x) / 2 + 100 - 12"
                    :cy="(conn.startTool.y + conn.endTool.y) / 2 + 42"
                    r="8" fill="#6366F1" class="cursor-pointer"
                    style="pointer-events: all"
                    @click.stop="openMappingDialog(conn)"/>
            <text :x="(conn.startTool.x + conn.endTool.x) / 2 + 100 - 12"
                  :y="(conn.startTool.y + conn.endTool.y) / 2 + 47"
                  text-anchor="middle" fill="white" font-size="10" font-weight="bold"
                  class="cursor-pointer" style="pointer-events: all"
                  @click.stop="openMappingDialog(conn)">
              <title>Feld-Mapping konfigurieren</title>⚙
            </text>
            <circle :cx="(conn.startTool.x + conn.endTool.x) / 2 + 100 + 12"
                    :cy="(conn.startTool.y + conn.endTool.y) / 2 + 42"
                    r="8" fill="#EF4444" class="cursor-pointer"
                    style="pointer-events: all"
                    @click.stop="removeConnection(conn.id)"/>
            <text :x="(conn.startTool.x + conn.endTool.x) / 2 + 100 + 12"
                  :y="(conn.startTool.y + conn.endTool.y) / 2 + 47"
                  text-anchor="middle" fill="white" font-size="10" font-weight="bold"
                  class="cursor-pointer" style="pointer-events: all"
                  @click.stop="removeConnection(conn.id)">
              <title>Verbindung entfernen</title>×
            </text>
          </g>
        </svg>

        <!-- Empty State -->
        <div v-if="placedTools.length === 0"
             class="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
          <div class="text-center text-gray-400">
            <div class="text-4xl mb-3">📥</div>
            <p class="text-sm font-medium">Tools aus der Bibliothek hierher ziehen</p>
            <p v-if="!activeCaseExists" class="text-xs mt-2 text-amber-500">Erstelle oder wähle zuerst einen Case im Header</p>
          </div>
        </div>

        <!-- Platzierte Tools -->
        <div v-for="tool in placedTools" :key="tool.instanceId"
             class="absolute bg-white rounded-xl border-2 shadow-md p-3 select-none"
             :class="toolBorderClass(tool)"
             :style="{ left: tool.x + 'px', top: tool.y + 'px', width: '200px', zIndex: canvasToolZ }"
             @mousedown.prevent="startMoveTool($event, tool)">

          <!-- Delete Button -->
          <button @click.stop="removeTool(tool.instanceId)"
                  class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white
                         rounded-full text-xs font-bold hover:bg-red-600
                         shadow transition-colors z-20">
            ×
          </button>

          <div class="flex items-center gap-2 mb-2 pr-4">
            <span class="text-lg">{{ tool.icon }}</span>
            <p class="text-sm font-semibold text-gray-900 truncate">{{ tool.name }}</p>
          </div>

          <div class="flex gap-1">
            <router-link :to="tool.link" title="Im Dashboard öffnen"
                         class="flex-1 text-center px-2 py-1 text-xs bg-indigo-600 text-white
                                rounded-lg hover:bg-indigo-700 font-medium transition-colors">
              Öffnen
            </router-link>
            <button @click.stop="startConnection(tool)"
                    :title="isConnecting && connectionStart?.instanceId === tool.instanceId
                      ? 'Verbindung abbrechen' : 'Mit anderem Tool verbinden'"
                    class="px-2 py-1 text-xs rounded-lg font-medium transition-colors border"
                    :class="isConnecting && connectionStart?.instanceId === tool.instanceId
                      ? 'bg-yellow-500 text-white border-yellow-500'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-300'">
              {{ isConnecting && connectionStart?.instanceId === tool.instanceId ? '⛓️' : '🔗' }}
            </button>
          </div>
        </div>

        <!-- Drag-Preview (wird beim Verschieben auf dem Canvas eingeblendet) -->
      </div>

      <!-- Fusszeile -->
      <div class="bg-white border-t border-gray-200 px-5 py-3 flex items-center justify-between">
        <span class="text-xs text-gray-500">
          {{ placedTools.length }} Tools · {{ connections.length }} Verbindungen
        </span>
        <div class="flex gap-2">
          <button @click="runToolchain" :disabled="placedTools.length === 0"
                  class="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg
                         hover:bg-emerald-700 transition-colors font-medium
                         disabled:opacity-40 disabled:cursor-not-allowed">
            ▶ Toolchain ausführen
          </button>
          <router-link to="/library"
                       class="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded-lg
                              hover:bg-gray-200 transition-colors font-medium">
            📚 Bibliothek
          </router-link>

        </div>
      </div>

    </div>

  <!-- Mapping-Dialog -->
  <ConnectionMappingDialog
    :visible="mappingDialogVisible"
    :connection="mappingConnection"
    :srcTool="mappingSrcTool"
    :tgtTool="mappingTgtTool"
    @close="mappingDialogVisible = false"
    @save="onMappingSave"
  />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCaseStore } from '@/stores/caseStore.js'
import { useToolchainStore } from '@/stores/toolchainStore.js'
import { useToolsStore } from '@/stores/toolsStore.js'
import ConnectionMappingDialog from '@/components/ConnectionMappingDialog.vue'

const router = useRouter()
const caseStore  = useCaseStore()
const toolchain  = useToolchainStore()
const toolsStore = useToolsStore()
const { placedTools, connections } = storeToRefs(toolchain)

onMounted(() => toolsStore.loadTools())
const tools = computed(() => toolsStore.tools)
const activeCaseExists = computed(() => caseStore.activeCase !== null)

// ── Drag & Drop (aus Bibliothek auf Canvas) ────────────────────
const draggedTool = ref(null)
const isDragOver  = ref(false)
const canvasRef   = ref(null)

const onDragStart = (e, tool) => {
  draggedTool.value = tool
  e.dataTransfer.setData('text/plain', tool.id ?? '')
  e.dataTransfer.effectAllowed = 'copy'
}

const onDragOver = (e) => {
  e.preventDefault()
  e.dataTransfer.dropEffect = 'copy'
  isDragOver.value = true
}
const onDragEnter = (e) => {
  e.preventDefault()
  isDragOver.value = true
}
const onDragLeave = (e) => {
  if (!e.currentTarget.contains(e.relatedTarget)) {
    isDragOver.value = false
  }
}

const onDrop = (e) => {
  e.preventDefault()
  isDragOver.value = false
  if (!draggedTool.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  const x = Math.max(0, e.clientX - rect.left - 100)
  const y = Math.max(0, e.clientY - rect.top - 20)
  toolchain.addTool(draggedTool.value, x, y)
  draggedTool.value = null
}

// ── Tools auf Canvas verschieben ──────────────────────────────
const movingTool = ref(null)
const moveOffset = ref({ x: 0, y: 0 })
const canvasToolZ = ref(20)

const startMoveTool = (e, tool) => {
  if (e.button !== 0) return
  movingTool.value = tool
  moveOffset.value = {
    x: e.clientX - tool.x,
    y: e.clientY - tool.y
  }
  canvasToolZ.value++
}

const onMouseMove = (e) => {
  if (!movingTool.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  const x = Math.max(0, e.clientX - moveOffset.value.x)
  const y = Math.max(0, e.clientY - moveOffset.value.y)
  toolchain.moveTool(movingTool.value.instanceId, x, y)
}

const onMouseUp = () => {
  movingTool.value = null
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', onMouseUp)
})

// ── Verbindungen ──────────────────────────────────────────────
const isConnecting      = ref(false)
const connectionStart   = ref(null)

const startConnection = (tool) => {
  if (isConnecting.value && connectionStart.value) {
    if (connectionStart.value.instanceId !== tool.instanceId) {
      toolchain.addConnection(connectionStart.value, tool)
    }
    isConnecting.value = false
    connectionStart.value = null
  } else {
    isConnecting.value = true
    connectionStart.value = tool
  }
}

const cancelConnection = () => {
  isConnecting.value = false
  connectionStart.value = null
}

const removeConnection = (id) => {
  toolchain.removeConnection(id)
}

// ── Mapping-Dialog ───────────────────────────────────────────
const mappingDialogVisible = ref(false)
const mappingConnection    = ref(null)
const mappingSrcTool       = ref(null)
const mappingTgtTool       = ref(null)

const openMappingDialog = (conn) => {
  mappingConnection.value = conn
  mappingSrcTool.value    = conn.startTool ?? null
  mappingTgtTool.value    = conn.endTool ?? null
  mappingDialogVisible.value = true
}

const onMappingSave = (connId, mapping) => {
  toolchain.updateMapping(connId, mapping)
  mappingDialogVisible.value = false
}

const removeTool = (instanceId) => {
  toolchain.removeTool(instanceId)
}

// ── Toolchain ausführen ─────────────────────────────────────
const runToolchain = () => {
  if (toolchain.chainDoc) {
    if (!confirm('Bereits vorhandene Feldverknüpfungen (in Verbindungen & Ausführen) gehen dabei verloren. Trotzdem fortfahren?')) return
  }
  const doc = toolchain.executeToolchain()
  if (doc) router.push('/toolchain')
}

// ── Hilfsfunktionen ──────────────────────────────────────────
const typeLabel = (type) =>
  ({ normative: 'Normativ', strategic: 'Strategisch', operative: 'Operativ' })[type] ?? type

const typeBadgeClass = (type) => ({
  normative:  'bg-amber-100 text-amber-700',
  strategic:  'bg-blue-100 text-blue-700',
  operative:  'bg-green-100 text-green-700',
})[type] ?? 'bg-gray-100 text-gray-600'

const toolBorderClass = (tool) => {
  if (!isConnecting.value) return 'border-gray-300'
  if (connectionStart.value?.instanceId === tool.instanceId) return 'border-yellow-400 shadow-lg shadow-yellow-100'
  return 'border-blue-400 hover:border-blue-500'
}
</script>

<template>
  <div class="bg-gray-50 flex" style="height: calc(100vh - 64px)">

    <!-- ──────────────────────────────────────────────────────────
         LINKE SPALTE: Tool-Bibliothek (schmaler, kleinere Kacheln)
    ─────────────────────────────────────────────────────────────-->
    <div class="w-64 bg-white border-r border-gray-200 p-3 flex flex-col">
      <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
        Tool-Bibliothek
      </h2>

      <div class="space-y-2 overflow-y-auto flex-1">
        <div
            v-for="tool in toolLibrary"
            :key="tool.id"
            class="p-2 border border-gray-200 rounded-lg cursor-move hover:shadow-md transition-shadow"
            :style="{ backgroundColor: tool.color }"
            draggable="true"
            @dragstart="startDrag(tool)"
        >
          <!-- Tool-Name + Icon -->
          <h3 class="font-semibold text-xs">{{ tool.icon }} {{ tool.name }}</h3>
          <p class="text-xs text-gray-600 mt-0.5 leading-tight">{{ tool.description }}</p>

          <!-- Buttons: Hinzufügen & Verketten -->
          <div class="flex gap-1 mt-2">
            <button
                @click="addToolToWorkspace(tool)"
                class="flex-1 py-0.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                title="Ins Workspace hinzufügen"
            >
              + Add
            </button>
            <button
                @click="chainTool(tool)"
                class="flex-1 py-0.5 bg-purple-600 text-white text-xs rounded hover:bg-purple-700"
                title="Tool verketten: fügt hinzu und startet Link-Modus"
            >
              🔗 Kette
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ──────────────────────────────────────────────────────────
         MITTE: ToolChain Workspace (Canvas)
    ─────────────────────────────────────────────────────────────-->
    <div class="flex-1 flex flex-col">

      <!-- Header -->
      <div class="bg-white border-b border-gray-200 px-4 py-2 flex justify-between items-center">
        <div class="flex items-center gap-3">
          <h1 class="text-base font-semibold">ToolChain Workspace</h1>
          <!-- Hinweis wenn Verbindungsmodus aktiv -->
          <span
              v-if="isConnecting"
              class="text-xs bg-yellow-100 border border-yellow-400 text-yellow-800 px-2 py-1 rounded"
          >
            🔗 Verbindungsmodus: Klicken Sie auf ein Ziel-Tool
          </span>
        </div>
        <div class="flex gap-2">
          <button
              v-if="isConnecting"
              @click="cancelConnection"
              class="px-3 py-1.5 bg-gray-500 text-white text-xs rounded hover:bg-gray-600"
          >
            Abbrechen
          </button>
          <button
              @click="clearWorkspace"
              class="px-3 py-1.5 bg-red-500 text-white text-xs rounded hover:bg-red-600"
          >
            Leeren
          </button>
        </div>
      </div>

      <!-- Canvas-Bereich -->
      <div
          class="flex-1 relative overflow-hidden transition-colors duration-200"
          :class="{
            'bg-blue-50': isDragging,
            'bg-yellow-50': isConnecting,
            'bg-gray-100': !isDragging && !isConnecting
          }"
          @drop="handleDrop"
          @dragover="handleDragOver"
          @mousemove="moveWorkspaceTool"
          @mouseup="endToolDrag"
          @mouseleave="endToolDrag"
      >

        <!-- Leerer Zustand -->
        <div
            v-if="placedTools.length === 0 && !isDragging"
            class="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div class="text-center text-gray-400">
            <div class="text-5xl mb-3">🔗</div>
            <p class="text-sm font-medium">Tools hierher ziehen</p>
            <p class="text-xs mt-1">oder "Add" / "Kette" klicken</p>
          </div>
        </div>

        <!-- SVG: Elastische Bézierkurven als Verbindungslinien -->
        <svg class="absolute inset-0 w-full h-full pointer-events-none" style="z-index:1">
          <defs>
            <!-- Pfeilspitze -->
            <marker id="arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#7C3AED" />
            </marker>
            <!-- Glüh-Effekt für die Linie -->
            <filter id="glow">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g v-for="conn in connections" :key="conn.id">
            <!-- Schatten-Kurve (dicker, transparent) für elastischen Look -->
            <path
                :d="bezierPath(conn)"
                fill="none"
                stroke="#7C3AED"
                stroke-width="6"
                stroke-opacity="0.15"
                stroke-linecap="round"
            />
            <!-- Haupt-Kurve -->
            <path
                :d="bezierPath(conn)"
                fill="none"
                stroke="#7C3AED"
                stroke-width="2.5"
                stroke-linecap="round"
                marker-end="url(#arrow)"
                filter="url(#glow)"
            />
            <!-- Label in der Mitte der Kurve -->
            <text
                :x="bezierMid(conn).x"
                :y="bezierMid(conn).y - 8"
                text-anchor="middle"
                fill="#7C3AED"
                font-size="9"
                font-weight="bold"
                paint-order="stroke"
                stroke="white"
                stroke-width="3"
            >Output → Input</text>
            <!-- ×-Button zum Entfernen -->
            <circle
                :cx="bezierMid(conn).x"
                :cy="bezierMid(conn).y + 8"
                r="8"
                fill="#EF4444"
                class="cursor-pointer"
                style="pointer-events:all"
                @click="removeConnection(conn.id)"
            />
            <text
                :x="bezierMid(conn).x"
                :y="bezierMid(conn).y + 13"
                text-anchor="middle"
                fill="white"
                font-size="11"
                font-weight="bold"
                class="cursor-pointer"
                style="pointer-events:all"
                @click="removeConnection(conn.id)"
            >×</text>
          </g>
        </svg>

        <!-- Platzierte Tool-Kacheln im Workspace -->
        <div
            v-for="tool in placedTools"
            :key="tool.instanceId"
            class="absolute rounded-lg shadow-md border-2 transition-shadow hover:shadow-lg"
            :class="{
              'border-yellow-400 ring-2 ring-yellow-300': isConnecting && connectionStart?.instanceId === tool.instanceId,
              'border-purple-400 cursor-crosshair': isConnecting && connectionStart?.instanceId !== tool.instanceId,
              'border-gray-300 cursor-grab': !isConnecting,
              'cursor-grabbing': draggedWorkspaceTool?.instanceId === tool.instanceId
            }"
            :style="{
              left: tool.x + 'px',
              top: tool.y + 'px',
              width: TOOL_W + 'px',
              backgroundColor: tool.color,
              zIndex: 10,
              userSelect: 'none'
            }"
            @mousedown="startToolDrag($event, tool)"
            @click.stop="isConnecting && connectionStart?.instanceId !== tool.instanceId ? finishConnection(tool) : null"
        >
          <!-- Entfernen -->
          <button
              @click.stop="removeTool(tool.instanceId)"
              class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs font-bold hover:bg-red-600 leading-none"
          >×</button>

          <!-- Inhalt -->
          <div class="p-3 pr-6">
            <div class="text-lg leading-none">{{ tool.icon }}</div>
            <h3 class="font-bold text-xs mt-1">{{ tool.name }}</h3>
            <p class="text-xs text-gray-600 mt-0.5 leading-tight">{{ tool.description }}</p>
          </div>

          <!-- Link-Button unten -->
          <div class="px-3 pb-2 flex gap-1">
            <button
                @click.stop="startConnection(tool)"
                class="flex-1 py-0.5 text-white text-xs rounded transition-colors"
                :class="isConnecting && connectionStart?.instanceId === tool.instanceId
                  ? 'bg-yellow-500 hover:bg-yellow-600'
                  : 'bg-purple-600 hover:bg-purple-700'"
            >
              {{ isConnecting && connectionStart?.instanceId === tool.instanceId ? '⏹ Stop' : '🔗 Link' }}
            </button>
            <button
                @click.stop="openTool(tool)"
                class="flex-1 py-0.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
              Open
            </button>
          </div>
        </div>
      </div>

      <!-- Status-Leiste -->
      <div class="bg-white border-t border-gray-100 px-4 py-2 flex justify-between items-center">
        <span class="text-xs text-gray-500">
          {{ toolCount }} Tools · {{ connectionCount }} Verbindungen
        </span>
        <button class="px-4 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700">
          ▶ Toolchain ausführen
        </button>
      </div>
    </div>

    <!-- ──────────────────────────────────────────────────────────
         RECHTE SPALTE: Output-Dokumente
    ─────────────────────────────────────────────────────────────-->
    <div class="w-56 bg-white border-l border-gray-200 p-3">
      <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
        Output-Dokumente
      </h2>

      <div v-if="outputDocuments.length === 0" class="text-center text-gray-400 mt-8">
        <div class="text-2xl mb-1">📄</div>
        <p class="text-xs">Keine Dokumente</p>
      </div>

      <div v-else class="space-y-2">
        <div
            v-for="doc in outputDocuments"
            :key="doc.id"
            class="p-2 border border-gray-200 rounded-lg hover:shadow cursor-pointer"
            :style="{ borderLeftColor: doc.color, borderLeftWidth: '3px' }"
        >
          <p class="font-medium text-xs">{{ doc.toolName }}</p>
          <p class="text-xs text-gray-400 mt-0.5">{{ doc.filename }}</p>
          <!-- Wenn dieses Tool Input von einem anderen erhält -->
          <p v-if="doc.inputFrom" class="text-xs text-purple-600 mt-0.5">
            ← Input von: {{ doc.inputFrom }}
          </p>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToolchainStore } from '../stores/toolchainStore.js'

const router = useRouter()
const store  = useToolchainStore()

// Konstanten für Tool-Kachel-Grösse im Workspace
const TOOL_W = 160
const TOOL_H = 110

// ── storeToRefs: behält Reaktivität, .value funktioniert korrekt ──
const { placedTools, connections } = storeToRefs(store)

// ── Tool-Bibliothek ──────────────────────────────────────────
const toolLibrary = ref([])

const loadToolsFromJSON = async () => {
  try {
    const response = await fetch('/data/management-tools.json')
    if (!response.ok) throw new Error()
    const data = await response.json()
    toolLibrary.value = data.tools || data
  } catch {
    toolLibrary.value = [
      { id: 1, name: 'SWOT',        icon: '🔲', description: 'Stärken, Schwächen, Chancen, Risiken', color: '#FFCDD2', link: '/swot' },
      { id: 2, name: 'PESTEL',      icon: '🌍', description: 'Externe Einflussfaktoren',              color: '#C8E6C9', link: '/pestel' },
      { id: 3, name: 'TOWS',        icon: '♟️', description: 'Strategien aus SWOT ableiten',          color: '#C5CAE9', link: '/tows' },
      { id: 4, name: 'Scoring',     icon: '🎯', description: 'Optionen nach Kriterien bewerten',      color: '#FFF9C4', link: '/scoring' },
      { id: 5, name: 'SysConsens',  icon: '🤝', description: 'Systemischer Konsens-Prozess',          color: '#E1BEE7', link: '/sysconsens' },
      { id: 6, name: 'Vision',      icon: '🏛️', description: 'Vision, Mission & Values',              color: '#D7CCC8', link: '/vision' },
      { id: 7, name: 'DistanceCore',icon: '📐', description: 'Kern-Distanz Analyse',                  color: '#B2EBF2', link: '/distancecore' },
    ]
  }
}

onMounted(loadToolsFromJSON)

// ── UI-only State (kein Speichern nötig) ─────────────────────
const isDragging           = ref(false)
const draggedTool          = ref(null)
const draggedWorkspaceTool = ref(null)
const dragOffset           = ref({ x: 0, y: 0 })
const isConnecting         = ref(false)
const connectionStart      = ref(null)

// ── Computed ─────────────────────────────────────────────────
const toolCount       = computed(() => placedTools.value.length)
const connectionCount = computed(() => connections.value.length)

const outputDocuments = computed(() => {
  return placedTools.value.map(tool => {
    const incoming = connections.value.find(c => c.endId === tool.instanceId)
    const inputFrom = incoming
        ? placedTools.value.find(t => t.instanceId === incoming.startId)?.name
        : null
    return {
      id: tool.instanceId,
      toolName: tool.name,
      color: tool.color,
      filename: `${tool.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-output.json`,
      inputFrom
    }
  })
})

// ── Tool hinzufügen / öffnen ─────────────────────────────────
const addToolToWorkspace = (tool) => store.addTool(tool)

const openTool = (tool) => {
  if (tool.link) router.push(tool.link)
}

// ── "Verketten"-Button ───────────────────────────────────────
const chainTool = (tool) => {
  const newTool = addToolToWorkspace(tool)
  if (isConnecting.value && connectionStart.value) {
    store.addConnection(connectionStart.value, newTool)
    isConnecting.value = false
    connectionStart.value = null
  } else {
    isConnecting.value = true
    connectionStart.value = newTool
  }
}

// ── Verbindungen ─────────────────────────────────────────────
const startConnection = (tool) => {
  if (isConnecting.value && connectionStart.value?.instanceId === tool.instanceId) {
    cancelConnection()
  } else {
    isConnecting.value = true
    connectionStart.value = tool
  }
}

const finishConnection = (targetTool) => {
  if (!connectionStart.value) return
  store.addConnection(connectionStart.value, targetTool)
  isConnecting.value = false
  connectionStart.value = null
}

const cancelConnection = () => {
  isConnecting.value = false
  connectionStart.value = null
}

const removeConnection = (id) => store.removeConnection(id)

// ── Tool entfernen / Workspace leeren ────────────────────────
const removeTool = (instanceId) => store.removeTool(instanceId)

const clearWorkspace = () => {
  if (placedTools.value.length > 0 && confirm('Workspace wirklich leeren? (Kann nicht rückgängig gemacht werden)')) {
    store.clearAll()
  }
}

// ── Bézierkurven-Helfer ──────────────────────────────────────
const bezierPath = (conn) => {
  const x1 = conn.startTool.x + TOOL_W / 2, y1 = conn.startTool.y + TOOL_H / 2
  const x2 = conn.endTool.x   + TOOL_W / 2, y2 = conn.endTool.y   + TOOL_H / 2
  const offset = Math.max(80, Math.abs(x2 - x1) * 0.5)
  return `M ${x1} ${y1} C ${x1+offset} ${y1}, ${x2-offset} ${y2}, ${x2} ${y2}`
}

const bezierMid = (conn) => {
  const x1 = conn.startTool.x + TOOL_W / 2, y1 = conn.startTool.y + TOOL_H / 2
  const x2 = conn.endTool.x   + TOOL_W / 2, y2 = conn.endTool.y   + TOOL_H / 2
  const offset = Math.max(80, Math.abs(x2 - x1) * 0.5)
  const cx1 = x1 + offset, cx2 = x2 - offset
  return {
    x: 0.125*x1 + 0.375*cx1 + 0.375*cx2 + 0.125*x2,
    y: 0.125*y1 + 0.375*y1  + 0.375*y2  + 0.125*y2
  }
}

// ── Drag & Drop aus Bibliothek ───────────────────────────────
const startDrag = (tool) => { draggedTool.value = tool; isDragging.value = true }

const handleDrop = (event) => {
  event.preventDefault()
  if (draggedTool.value) {
    addToolToWorkspace(draggedTool.value)
    draggedTool.value = null
    isDragging.value = false
  }
}

const handleDragOver = (event) => event.preventDefault()

// ── Tool im Canvas verschieben (Drag per Maus) ───────────────
const startToolDrag = (event, tool) => {
  if (event.target.tagName === 'BUTTON') return
  if (isConnecting.value) return   // im Link-Modus nicht verschieben

  draggedWorkspaceTool.value = tool
  const rect = event.currentTarget.getBoundingClientRect()
  dragOffset.value = { x: event.clientX - rect.left, y: event.clientY - rect.top }
  event.preventDefault()
}

const moveWorkspaceTool = (event) => {
  if (!draggedWorkspaceTool.value) return
  const rect = event.currentTarget.getBoundingClientRect()
  const newX = event.clientX - rect.left - dragOffset.value.x
  const newY = event.clientY - rect.top  - dragOffset.value.y
  draggedWorkspaceTool.value.x = Math.max(0, Math.min(newX, rect.width  - TOOL_W))
  draggedWorkspaceTool.value.y = Math.max(0, Math.min(newY, rect.height - TOOL_H))
}

const endToolDrag = () => {
  draggedWorkspaceTool.value = null
}
</script>
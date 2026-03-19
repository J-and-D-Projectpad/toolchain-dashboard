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
          <!-- Tool-Name als Link zum Pantek-Tool -->
          <a
              :href="tool.toolUrl"
              target="_blank"
              class="font-semibold text-xs hover:underline hover:text-blue-700"
              @click.stop
              :title="'Tool öffnen: ' + tool.name"
          >{{ tool.icon }} {{ tool.name }} ↗</a>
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

        <!-- SVG: Bézierkurven -->
        <svg class="absolute inset-0 w-full h-full pointer-events-none" style="z-index:1">
          <defs>
            <marker id="arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#7C3AED" />
            </marker>
          </defs>
          <g v-for="conn in connections" :key="conn.id">
            <path :d="bezierPath(conn)" fill="none" stroke="#7C3AED" stroke-width="2.5"
                  stroke-linecap="round" marker-end="url(#arrow)" />
            <circle :cx="bezierMid(conn).x" :cy="bezierMid(conn).y + 8" r="8"
                    fill="#EF4444" class="cursor-pointer" style="pointer-events:all"
                    @click="removeConnection(conn.id)" />
            <text :x="bezierMid(conn).x" :y="bezierMid(conn).y + 13"
                  text-anchor="middle" fill="white" font-size="11" font-weight="bold"
                  class="cursor-pointer" style="pointer-events:all"
                  @click="removeConnection(conn.id)">×</text>
          </g>
        </svg>

        <!-- Platzierte Tool-Kacheln -->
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
            :style="{ left: tool.x + 'px', top: tool.y + 'px', width: TOOL_W + 'px',
                      backgroundColor: tool.color, zIndex: 10, userSelect: 'none' }"
            @mousedown="startToolDrag($event, tool)"
            @click.stop="isConnecting && connectionStart?.instanceId !== tool.instanceId ? finishConnection(tool) : null"
        >
          <button @click.stop="removeTool(tool.instanceId)"
                  class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs font-bold hover:bg-red-600 leading-none">
            ×
          </button>
          <div class="p-3 pr-6">
            <div class="text-lg leading-none">{{ tool.icon }}</div>
            <h3 class="font-bold text-xs mt-1">{{ tool.name }}</h3>
            <p class="text-xs text-gray-600 mt-0.5 leading-tight">{{ tool.description }}</p>
          </div>
          <div class="px-3 pb-2 flex gap-1">
            <button @click.stop="startConnection(tool)"
                    class="flex-1 py-0.5 text-white text-xs rounded transition-colors"
                    :class="isConnecting && connectionStart?.instanceId === tool.instanceId
                      ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-purple-600 hover:bg-purple-700'">
              {{ isConnecting && connectionStart?.instanceId === tool.instanceId ? '⏹ Stop' : '🔗 Link' }}
            </button>
            <button @click.stop="openTool(tool)"
                    class="flex-1 py-0.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
              Open
            </button>
          </div>
        </div>
      </div>  <!-- schliesst Canvas -->

      <!-- Status-Leiste -->
      <div class="bg-white border-t border-gray-100 px-4 py-2 flex justify-between items-center">
        <span class="text-xs text-gray-500">
          {{ toolCount }} Tools · {{ connectionCount }} Verbindungen
        </span>
        <button @click="executeToolchain" class="px-4 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700">
          ▶ Toolchain ausführen
        </button>
      </div>
    </div>  <!-- schliesst mittlere Spalte (flex-1 flex flex-col) -->

    <!-- Rechte Spalte: Dokumente -->
    <div class="w-64 bg-white border-l border-gray-200 p-3 flex flex-col">
      <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Dokumente</h2>

      <div class="space-y-2 overflow-y-auto flex-1">
        <div v-if="outputDocuments.length === 0" class="text-center text-gray-400 mt-8">
          <div class="text-3xl mb-2">📄</div>
          <p class="text-xs">Keine Dokumente</p>
        </div>

        <div
            v-for="doc in outputDocuments"
            :key="doc.id"
            class="p-3 border border-gray-200 rounded-lg hover:shadow-md hover:border-blue-400 transition-shadow cursor-pointer"
            @click.stop="openDoc(doc)"
        >
          <div class="flex-1">
            <h3 class="font-medium text-sm">{{ doc.toolName }}</h3>
            <p class="text-xs text-gray-500">{{ doc.title }}</p>
            <p class="text-xs text-blue-500">→ DocPouch</p>
          </div>
        </div>
      </div>
    </div>  <!-- schliesst rechte Spalte -->

  </div>  <!-- schliesst äusserstes flex-div -->
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToolchainStore } from '../stores/toolchainStore.js'

import { loadDocuments } from '@/services/docpouchService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'
import { useRouter } from 'vue-router'

// DocPouch Dokumente
const docpouchDocs = ref([])

const openDoc = (doc) => {
  const route = router.resolve('/docpouch')
  window.open(route.href, '_blank')
}

const docTypeMap = [
  { name: 'Vision',       route: '/vision',       docType: DOC_TYPES.VISION_MISSION_VALUES },
  { name: 'SWOT',         route: '/swot',          docType: DOC_TYPES.SWOT },
  { name: 'PESTEL',       route: '/pestel',        docType: DOC_TYPES.PESTEL },
  { name: 'TOWS',         route: '/tows',          docType: DOC_TYPES.TOWS },
  { name: 'Scoring',      route: '/scoring',       docType: DOC_TYPES.SCORING },
  { name: 'DistanceCore', route: '/distancecore',  docType: DOC_TYPES.DISTANCE_CORE },
  { name: 'SysConsens',   route: '/sysconsens',    docType: DOC_TYPES.SYS_CONSENS },
]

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
    const T = 'https://tapassio.pantek.ch/Tools'
    toolLibrary.value = [
      { id: 1, name: 'SWOT',        icon: '🔲', description: 'Stärken, Schwächen, Chancen, Risiken', color: '#FFCDD2', link: '/swot',        toolUrl: `${T}/SWOT/` },
      { id: 2, name: 'PESTEL',      icon: '🌍', description: 'Externe Einflussfaktoren',              color: '#C8E6C9', link: '/pestel',      toolUrl: `${T}/PESTEL/` },
      { id: 3, name: 'TOWS',        icon: '♟️', description: 'Strategien aus SWOT ableiten',          color: '#C5CAE9', link: '/tows',        toolUrl: `${T}/TOWS/` },
      { id: 4, name: 'Scoring',     icon: '🎯', description: 'Optionen nach Kriterien bewerten',      color: '#FFF9C4', link: '/scoring',     toolUrl: `${T}/Scoring/` },
      { id: 5, name: 'SysConsens',  icon: '🤝', description: 'Systemischer Konsens-Prozess',          color: '#E1BEE7', link: '/sysconsens',  toolUrl: `${T}/SysConsens/` },
      { id: 6, name: 'Vision',      icon: '🏛️', description: 'Vision, Mission & Values',              color: '#D7CCC8', link: '/vision',      toolUrl: `${T}/VisionMissionValues/` },
      { id: 7, name: 'DistanceCore',icon: '📐', description: 'Kern-Distanz Analyse',                  color: '#B2EBF2', link: '/distancecore',toolUrl: `${T}/DistanceCore/` },
    ]
  }
}

onMounted(async () => {
  loadToolsFromJSON()

  // DocPouch Dokumente laden
  for (const entry of docTypeMap) {
    try {
      const docs = await loadDocuments(entry.docType.type, entry.docType.subType)
      for (const doc of docs) {
        docpouchDocs.value.push({
          id: doc._id,
          toolName: entry.name,
          title: doc.title,
          route: entry.route,
        })
      }
    } catch (e) {
      console.warn('DocPouch nicht erreichbar:', entry.name)
    }
  }
})   // ← schliessende Klammer!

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

const outputDocuments = computed(() => docpouchDocs.value)


// ── Tool hinzufügen / öffnen ─────────────────────────────────
const addToolToWorkspace = (tool) => { return store.addTool(tool) }

const openTool = (tool) => {
  if (tool.toolUrl) window.open(tool.toolUrl, '_blank')
  else if (tool.link) router.push(tool.link)
}

// ── Toolchain ausführen → Gesamtdokument bauen & zur Toolchain-Seite ────
const executeToolchain = () => {
  if (!placedTools.value.length) {
    alert('Keine Tools im Workspace. Bitte zuerst Tools hinzufügen.')
    return
  }

  // IDs als Strings normalisieren (robust nach localStorage-Reload)
  const toStr = (id) => String(id)

  const connected = new Set()
  connections.value.forEach(c => {
    connected.add(toStr(c.startId))
    connected.add(toStr(c.endId))
  })

  // Tools die Teil der Kette sind (oder alle, falls keine Verbindungen)
  const chainedTools = connections.value.length
      ? placedTools.value.filter(t => connected.has(toStr(t.instanceId)))
      : [...placedTools.value]

  // Falls keine verbundenen Tools gefunden → alle nehmen
  const toolsToOrder = chainedTools.length ? chainedTools : [...placedTools.value]

  // Reihenfolge bestimmen: startId ohne eingehende Verbindung = erster
  const incomingIds = new Set(connections.value.map(c => toStr(c.endId)))
  const roots = toolsToOrder.filter(t => !incomingIds.has(toStr(t.instanceId)))

  // Kette der Reihe nach aufbauen (BFS)
  const ordered = []
  const visited = new Set()
  const queue = roots.length ? [...roots] : [...toolsToOrder]
  while (queue.length) {
    const current = queue.shift()
    if (visited.has(toStr(current.instanceId))) continue
    visited.add(toStr(current.instanceId))
    ordered.push(current)
    const next = connections.value
        .filter(c => toStr(c.startId) === toStr(current.instanceId))
        .map(c => placedTools.value.find(t => toStr(t.instanceId) === toStr(c.endId)))
        .filter(Boolean)
    queue.push(...next)
  }

  // Alle nicht-besuchten Tools ans Ende
  for (const t of toolsToOrder) {
    if (!visited.has(toStr(t.instanceId))) ordered.push(t)
  }

  console.log('executeToolchain: ordered =', ordered.map(t => t.name))

  // Gesamtdokument als JSON im Store speichern
  const chainDoc = {
    createdAt: new Date().toISOString(),
    steps: ordered.map((tool, idx) => ({
      step: idx + 1,
      toolName: tool.name,
      toolId: tool.id,
      instanceId: tool.instanceId,
      description: tool.description,
      outputFile: `${tool.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-output.json`
    })),
    connections: connections.value.map(c => ({
      from: placedTools.value.find(t => t.instanceId === c.startId)?.name,
      to:   placedTools.value.find(t => t.instanceId === c.endId)?.name
    }))
  }

  // Im Store speichern, dann zur Toolchain-Ansicht navigieren
  store.setChainDoc(chainDoc)
  router.push('/toolchain')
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
// Koordinaten IMMER live aus placedTools lesen (nicht aus conn.startTool)
// damit verschobene Kacheln korrekte Linien haben
const livePos = (instanceId) => {
  const t = placedTools.value.find(t => String(t.instanceId) === String(instanceId))
  return t ? { x: t.x + TOOL_W / 2, y: t.y + TOOL_H / 2 } : { x: 0, y: 0 }
}

const bezierPath = (conn) => {
  const p1 = livePos(conn.startId)
  const p2 = livePos(conn.endId)
  const offset = Math.max(80, Math.abs(p2.x - p1.x) * 0.5)
  return `M ${p1.x} ${p1.y} C ${p1.x+offset} ${p1.y}, ${p2.x-offset} ${p2.y}, ${p2.x} ${p2.y}`
}

const bezierMid = (conn) => {
  const p1 = livePos(conn.startId)
  const p2 = livePos(conn.endId)
  const offset = Math.max(80, Math.abs(p2.x - p1.x) * 0.5)
  const cx1 = p1.x + offset, cx2 = p2.x - offset
  return {
    x: 0.125*p1.x + 0.375*cx1 + 0.375*cx2 + 0.125*p2.x,
    y: 0.125*p1.y + 0.375*p1.y + 0.375*p2.y + 0.125*p2.y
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
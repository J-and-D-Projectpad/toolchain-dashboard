import { ref, computed } from 'vue'

export default {
setup() {
// Tool-Definitionen (wie in der Python-App)
const toolLibrary = ref([
{ id: 1, name: "SWOT-Analyse", description: "Analyse von Stärken, Schwächen, Chancen und Risiken", color: "#BBDEFB" },
{ id: 2, name: "Porter's Five Forces", description: "Analyse des Wettbewerbsumfelds", color: "#C8E6C9" },
{ id: 3, name: "Balanced Scorecard", description: "Performance-Messung auf verschiedenen Ebenen", color: "#FFF9C4" },
{ id: 4, name: "BCG-Matrix", description: "Portfolio-Analyse nach Boston Consulting Group", color: "#FFCDD2" },
{ id: 5, name: "PESTEL-Analyse", description: "Analyse externer Einflussfaktoren", color: "#E1BEE7" },
{ id: 6, name: "Value Chain", description: "Analyse der Wertschöpfungskette", color: "#C5CAE9" }
])

// Platzierte Tools im Workspace
const placedTools = ref([])
const nextInstanceId = ref(1)

// Verbindungen zwischen Tools
const connections = ref([])
const nextConnectionId = ref(1)

// Drag & Drop State
const draggedTool = ref(null)
const isDragging = ref(false)

// Verbindungs-State
const isConnecting = ref(false)
const connectionStart = ref(null)

// Berechnete Werte
const toolCount = computed(() => placedTools.value.length)
const connectionCount = computed(() => connections.value.length)

// Tool zum Workspace hinzufügen
const addToolToWorkspace = (tool) => {
const newTool = {
...tool,
instanceId: nextInstanceId.value++,
x: Math.random() * 400 + 50,
y: Math.random() * 300 + 50
}
placedTools.value.push(newTool)
}

// Tool entfernen
const removeTool = (instanceId) => {
const index = placedTools.value.findIndex(t => t.instanceId === instanceId)
if (index !== -1) {
// Alle Verbindungen zu diesem Tool entfernen
connections.value = connections.value.filter(
conn => conn.startId !== instanceId && conn.endId !== instanceId
)
placedTools.value.splice(index, 1)
}
}

// Workspace leeren
const clearWorkspace = () => {
if (placedTools.value.length > 0 && confirm('Workspace wirklich leeren?')) {
placedTools.value = []
connections.value = []
}
}

// Verbindung starten
const startConnection = (tool) => {
if (isConnecting.value && connectionStart.value) {
// Verbindung beenden
if (connectionStart.value.instanceId !== tool.instanceId) {
// Prüfen ob Verbindung bereits existiert
const exists = connections.value.some(
conn =>
(conn.startId === connectionStart.value.instanceId && conn.endId === tool.instanceId) ||
(conn.startId === tool.instanceId && conn.endId === connectionStart.value.instanceId)
)

if (!exists) {
connections.value.push({
id: nextConnectionId.value++,
startId: connectionStart.value.instanceId,
endId: tool.instanceId,
startTool: connectionStart.value,
endTool: tool
})
}
}
// Verbindungsmodus beenden
isConnecting.value = false
connectionStart.value = null
} else {
// Verbindung starten
isConnecting.value = true
connectionStart.value = tool
}
}

// Verbindung abbrechen
const cancelConnection = () => {
isConnecting.value = false
connectionStart.value = null
}

// Verbindung entfernen
const removeConnection = (connectionId) => {
connections.value = connections.value.filter(conn => conn.id !== connectionId)
}

// Drag & Drop Funktionen
const startDrag = (tool) => {
draggedTool.value = tool
isDragging.value = true
}

const handleDrop = (event) => {
event.preventDefault()
if (draggedTool.value) {
addToolToWorkspace(draggedTool.value)
draggedTool.value = null
isDragging.value = false
}
}

const handleDragOver = (event) => {
event.preventDefault()
}

return {
toolLibrary,
placedTools,
connections,
toolCount,
connectionCount,
isConnecting,
connectionStart,
addToolToWorkspace,
removeTool,
clearWorkspace,
startDrag,
handleDrop,
handleDragOver,
isDragging,
startConnection,
cancelConnection,
removeConnection
}
},

template: `
<div class="min-h-screen bg-gray-50 flex">
<!-- Tool-Bibliothek (Links) -->
<div class="w-80 bg-white border-r border-gray-200 p-4">
  <h2 class="text-lg font-semibold mb-4">Management-Tool Bibliothek</h2>

  <div class="space-y-3">
    <div
        v-for="tool in toolLibrary"
        :key="tool.id"
        class="p-3 border border-gray-200 rounded-lg cursor-move hover:shadow-md transition-shadow"
        :style="{ backgroundColor: tool.color }"
        draggable="true"
        @dragstart="startDrag(tool)"
    >
      <h3 class="font-medium text-sm">{{ tool.name }}</h3>
      <p class="text-xs text-gray-700 mt-1">{{ tool.description }}</p>
      <button
          @click="addToolToWorkspace(tool)"
          class="mt-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
      >
        Hinzufügen
      </button>
    </div>
  </div>
</div>

<!-- Workspace (Rechts) -->
<div class="flex-1 flex flex-col">
  <!-- Header -->
  <div class="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
    <h1 class="text-xl font-semibold">ToolChain Workspace</h1>
    <div class="flex gap-2">
      <button
          v-if="isConnecting"
          @click="cancelConnection"
          class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
      >
        Verbindung abbrechen
      </button>
      <button
          @click="clearWorkspace"
          class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
      >
        Workspace leeren
      </button>
    </div>
  </div>

  <!-- Canvas Area -->
  <div
      class="flex-1 relative bg-gray-100 overflow-hidden"
      @drop="handleDrop"
      @dragover="handleDragOver"
      :class="{
            'bg-blue-50 border-2 border-dashed border-blue-300': isDragging,
            'bg-yellow-50 border-2 border-dashed border-yellow-300': isConnecting
          }"
  >
    <!-- Verbindungshinweis -->
    <div
        v-if="isConnecting"
        class="absolute top-4 left-4 bg-yellow-200 border border-yellow-400 rounded p-2 text-sm"
    >
      Klicken Sie auf ein Ziel-Tool um die Verbindung zu erstellen
    </div>

    <!-- SVG für Verbindungslinien -->
    <svg
        class="absolute inset-0 w-full h-full pointer-events-none"
        style="z-index: 1"
    >
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="7"
                refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="#3B82F6" />
        </marker>
      </defs>

      <g v-for="connection in connections" :key="connection.id">
        <line
            :x1="connection.startTool.x + 100"
            :y1="connection.startTool.y + 40"
            :x2="connection.endTool.x + 100"
            :y2="connection.endTool.y + 40"
            stroke="#3B82F6"
            stroke-width="2"
            marker-end="url(#arrowhead)"
            class="drop-shadow-sm"
        />
        <!-- Verbindung entfernen Button -->
        <circle
            :cx="(connection.startTool.x + connection.endTool.x) / 2 + 100"
            :cy="(connection.startTool.y + connection.endTool.y) / 2 + 40"
            r="8"
            fill="#EF4444"
            class="cursor-pointer"
            style="pointer-events: all"
            @click="removeConnection(connection.id)"
        />
        <text
            :x="(connection.startTool.x + connection.endTool.x) / 2 + 100"
            :y="(connection.startTool.y + connection.endTool.y) / 2 + 45"
            text-anchor="middle"
            fill="white"
            font-size="10"
            font-weight="bold"
            class="cursor-pointer"
            style="pointer-events: all"
            @click="removeConnection(connection.id)"
        >×</text>
      </g>
    </svg>
    <!-- Drop-Zone Hinweis -->
    <div
        v-if="placedTools.length === 0 && !isDragging"
        class="absolute inset-0 flex items-center justify-center"
    >
      <div class="text-center text-gray-500">
        <div class="text-4xl mb-4 font-bold">→</div>
        <p class="text-lg font-medium">Ziehen Sie Tools hierher</p>
        <p class="text-sm">oder klicken Sie auf "Hinzufügen"</p>
      </div>
    </div>

    <!-- Platzierte Tools -->
    <div
        v-for="tool in placedTools"
        :key="tool.instanceId"
        class="absolute bg-white border-2 border-gray-300 rounded-lg p-4 shadow-md hover:shadow-lg transition-all"
        :class="{
              'border-yellow-400 shadow-yellow-200': isConnecting && connectionStart?.instanceId === tool.instanceId,
              'border-blue-400': isConnecting && connectionStart?.instanceId !== tool.instanceId
            }"
        :style="{
              left: tool.x + 'px',
              top: tool.y + 'px',
              backgroundColor: tool.color,
              width: '200px',
              zIndex: 10
            }"
    >
      <!-- Remove Button -->
      <button
          @click="removeTool(tool.instanceId)"
          class="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs font-bold hover:bg-red-600"
      >
        ×
      </button>

      <!-- Tool Content -->
      <h3 class="font-semibold text-sm pr-8">{{ tool.name }}</h3>
      <p class="text-xs text-gray-700 mt-2">{{ tool.description }}</p>

      <!-- Action Buttons -->
      <div class="flex gap-2 mt-3">
        <button class="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
          Open
        </button>
        <button
            @click="startConnection(tool)"
            :class="[
                  'px-2 py-1 text-white text-xs rounded transition-colors',
                  isConnecting && connectionStart?.instanceId === tool.instanceId
                    ? 'bg-yellow-600 hover:bg-yellow-700'
                    : 'bg-green-600 hover:bg-green-700'
                ]"
        >
          {{ isConnecting && connectionStart?.instanceId === tool.instanceId ? 'Cancel' : 'Link' }}
        </button>
      </div>
    </div>
  </div>

  <!-- Status Bar -->
  <div class="bg-white border-t border-gray-200 p-3 flex justify-between items-center">
          <span class="text-sm text-gray-600">
            {{ toolCount }} Tools platziert | {{ connectionCount }} Verbindungen
          </span>
    <button class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
      Toolchain ausführen
    </button>
  </div>
</div>
</div>
`
}
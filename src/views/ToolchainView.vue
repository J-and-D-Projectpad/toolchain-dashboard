<template>
  <div class="bg-gray-50 flex h-full">
    <!-- LINKE SPALTE: Tool-Bibliothek -->
    <div
      class="w-64 bg-white border-r border-gray-200 p-3 flex flex-col flex-shrink-0"
    >
      <h2
        class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3"
      >
        Tool Library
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
          <h3 class="font-semibold text-xs">{{ tool.icon }} {{ tool.name }}</h3>
          <p class="text-xs text-gray-600 mt-0.5 leading-tight">
            {{ tool.purpose || tool.description }}
          </p>
          <div
            v-if="portGraph.loaded"
            class="mt-1 text-[10px] font-medium"
            :class="portForTool(tool) ? 'text-emerald-700' : 'text-amber-900'"
          >
            {{
              portForTool(tool)
                ? `manifest ✓ · ${portForTool(tool).provides.length} Rolle(n)`
                : "⚠ kein Manifest"
            }}
          </div>
          <div class="flex gap-1 mt-2">
            <button
              @click="addToolToWorkspace(tool)"
              class="w-14 py-0.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
              title="Ins Workspace hinzufügen"
            >
              + Add
            </button>
            <a
              v-if="tool.toolUrl"
              :href="openToolUrl(tool)"
              target="_blank"
              rel="noopener noreferrer"
              class="w-6 h-6 flex items-center justify-center rounded bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold"
              title="Tool in neuem Tab öffnen"
              >↗</a
            >
          </div>
        </div>
      </div>
    </div>

    <!-- MITTE: Workspace Canvas -->
    <div class="flex-1 flex flex-col">
      <!-- Header -->
      <div
        class="bg-white border-b border-gray-200 px-4 py-2 flex justify-between items-center"
      >
        <div class="flex items-center gap-3">
          <h1 class="text-base font-semibold">
            ToolChain Workspace
            <span class="text-gray-500 font-normal text-sm">
              · {{ caseStore.activeCase?.name || "Case" }}
              <template v-if="!editingDate">
                <span class="text-gray-500"> · {{ formattedDate }}</span>
                <button
                  v-if="formattedDate"
                  @click="editingDate = true"
                  class="text-xs text-indigo-500 hover:text-indigo-700 align-middle"
                  title="Erstellungsdatum ändern"
                >
                  ✎
                </button>
              </template>
              <template v-else>
                <input
                  type="date"
                  :value="formattedDate"
                  @change="saveCreatedDate($event)"
                  class="ml-1 px-2 py-0.5 border border-gray-300 rounded text-xs"
                />
                <button
                  @click="editingDate = false"
                  class="text-xs text-gray-500 ml-1"
                >
                  ✓
                </button>
              </template>
            </span>
          </h1>
          <span
            v-if="isConnecting"
            class="text-xs bg-yellow-100 border border-yellow-400 text-yellow-800 px-2 py-1 rounded"
          >
            🔗 Connection mode: click target tool
          </span>
        </div>
        <div class="flex gap-2">
          <button
            v-if="isConnecting"
            @click="cancelConnection"
            class="px-3 py-1.5 bg-gray-500 text-white text-xs rounded hover:bg-gray-600"
          >
            Cancel
          </button>
        </div>
      </div>

      <!-- Canvas -->
      <div
        ref="canvasRef"
        class="flex-1 relative overflow-hidden transition-colors duration-200"
        :class="{
          'bg-blue-50': isDragging,
          'bg-yellow-50': isConnecting,
          'bg-gray-100': !isDragging && !isConnecting,
        }"
        @drop="handleDrop"
        @dragover="handleDragOver"
      >
        <!-- Leer-Zustand -->
        <div
          v-if="placedTools.length === 0 && !isDragging"
          class="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div class="text-center text-gray-500">
            <div class="text-5xl mb-3">🔗</div>
            <p class="text-sm font-medium">Drag tools here</p>
            <p class="text-xs mt-1">or click "Add"</p>
          </div>
        </div>

        <!-- SVG Verbindungen -->
        <svg
          class="absolute inset-0 w-full h-full pointer-events-none"
          style="z-index: 1"
        >
          <defs>
            <marker
              id="arrow"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#7C3AED" />
            </marker>
          </defs>
          <g v-for="conn in connections" :key="conn.id">
            <path
              :d="bezierPath(conn)"
              fill="none"
              stroke="#7C3AED"
              stroke-width="2.5"
              stroke-linecap="round"
              marker-end="url(#arrow)"
            />
            <circle
              :cx="bezierMid(conn).x"
              :cy="bezierMid(conn).y + 8"
              r="8"
              fill="#EF4444"
              class="cursor-pointer"
              style="pointer-events: all"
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
              style="pointer-events: all"
              @click="removeConnection(conn.id)"
            >
              ×
            </text>
            <text
              v-if="edgeInfoLabel(conn)"
              :x="bezierMid(conn).x"
              :y="bezierMid(conn).y - 10"
              text-anchor="middle"
              font-size="9"
              font-weight="bold"
              fill="#374151"
              style="pointer-events: none"
            >
              {{ edgeInfoLabel(conn) }}
            </text>
          </g>
        </svg>

        <!-- Tool-Kacheln -->
        <div
          v-for="tool in placedTools"
          :key="tool.instanceId"
          class="absolute rounded-lg shadow-md border-2 transition-shadow hover:shadow-lg"
          :class="{
            'border-yellow-400 ring-2 ring-yellow-300':
              isConnecting && connectionStart?.instanceId === tool.instanceId,
            'border-purple-400 cursor-crosshair':
              isConnecting && connectionStart?.instanceId !== tool.instanceId,
            'border-gray-300 cursor-grab': !isConnecting,
            'cursor-grabbing':
              draggedWorkspaceTool?.instanceId === tool.instanceId,
          }"
          :style="{
            left: tool.x + 'px',
            top: tool.y + 'px',
            width: TOOL_W + 'px',
            backgroundColor: tool.color,
            zIndex: 10,
            userSelect: 'none',
          }"
          @mousedown="startToolDrag($event, tool)"
          @click.stop="
            isConnecting && connectionStart?.instanceId !== tool.instanceId
              ? finishConnection(tool)
              : null
          "
        >
          <button
            @click.stop="removeTool(tool.instanceId)"
            class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs font-bold hover:bg-red-600 leading-none"
          >
            ×
          </button>
          <div class="p-3 pr-6">
            <div class="text-lg leading-none">{{ tool.icon }}</div>
            <h2 class="font-bold text-xs mt-1">{{ tool.name }}</h2>
            <p class="text-xs text-gray-600 mt-0.5 leading-tight">
              {{ tool.purpose || tool.description }}
            </p>
          </div>
          <div class="px-3 pb-2 flex gap-1">
            <button
              @click.stop="startConnection(tool)"
              class="flex-1 py-0.5 text-white text-xs rounded transition-colors"
              :class="
                isConnecting && connectionStart?.instanceId === tool.instanceId
                  ? 'bg-yellow-500 hover:bg-yellow-600'
                  : 'bg-purple-600 hover:bg-purple-700'
              "
            >
              {{
                isConnecting && connectionStart?.instanceId === tool.instanceId
                  ? "⏹ Stop"
                  : "🔗 Link"
              }}
            </button>
            <button
              @click.stop="openTool(tool)"
              class="w-6 h-6 flex items-center justify-center rounded bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold"
              title="Tool in neuem Tab öffnen"
            >
              ↗
            </button>
          </div>
        </div>
      </div>

      <!-- Status -->
      <div
        class="bg-white border-t border-gray-100 px-4 py-2 flex justify-between items-center"
      >
        <span class="text-xs text-gray-500">
          {{ toolCount }} tools · {{ connectionCount }} connections ·
          <span
            :class="
              portGraph.manifestCount ? 'text-emerald-700' : 'text-amber-900'
            "
            >{{ portGraph.manifestCount }} manifests</span
          >
        </span>
        <div class="flex gap-2">
          <span
            v-if="saveMsg"
            :class="saveMsgType === 'ok' ? 'text-emerald-700' : 'text-red-600'"
            class="text-xs"
            >{{ saveMsg }}</span
          >
          <span v-if="runMsg" class="text-xs text-gray-600">{{ runMsg }}</span>
          <button
            @click="runChain"
            :disabled="running"
            class="px-4 py-1.5 bg-emerald-700 text-white text-xs rounded hover:bg-emerald-700 disabled:opacity-50"
          >
            ▶ Run
          </button>
          <button
            @click="saveChain"
            class="px-4 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700"
          >
            💾 Save
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { useToolchainStore } from "../stores/toolchainStore.js";
import { useToolsStore } from "../stores/toolsStore.js";
import { usePortGraphStore } from "../stores/portGraphStore.js";
import { buildRunPlan } from "../utils/chainRunner.js";
import { useCaseStore } from "../stores/caseStore.js";
import { openToolUrl } from "../utils/toolUrl.js";

const router = useRouter();
const store = useToolchainStore();
const toolsStore = useToolsStore();
const caseStore = useCaseStore();
const portGraph = usePortGraphStore();

const TOOL_W = 160;
const TOOL_H = 110;

const placedTools = storeToRefs(store).placedTools;
const connections = storeToRefs(store).connections;

const canvasRef = ref(null);
const toolLibrary = ref([]);
const isDragging = ref(false);
const draggedTool = ref(null);
const draggedWorkspaceTool = ref(null);
const dragOffset = ref({ x: 0, y: 0 });
const isConnecting = ref(false);
const connectionStart = ref(null);
const saveMsg = ref("");
const saveMsgType = ref("ok");

const toolCount = computed(() => placedTools.value.length);
const connectionCount = computed(() => connections.value.length);

const editingDate = ref(false);

// Erstellungszeitpunkt im Format Jahr-Monat-Tag (YYYY-MM-DD)
const formattedDate = computed(() => {
  const iso = store.createdAt || "";
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
});

function saveCreatedDate(event) {
  const v = event.target.value; // 'YYYY-MM-DD'
  if (v) store.setCreatedAt(v);
  editingDate.value = false;
}

// ── Tools laden ──
async function loadTools() {
  await toolsStore.loadTools();
  toolLibrary.value = toolsStore.registeredTools.length
    ? [...toolsStore.registeredTools]
    : [];
  // Port-Graph (Manifeste + kompatible Rollen) parallel laden – Fehler sind
  // unkritisch, Tools ohne Manifest werden im UI markiert.
  portGraph.load(toolLibrary.value).catch((e) => console.warn("portGraph:", e));
}

// ── Port-Graph Helfer ──
const portForTool = (tool) => portGraph.portForTool(tool);

const edgeInfo = (conn) =>
  portGraph.forwardEdgeBetween(
    placedById(conn.startId),
    placedById(conn.endId),
  );

const edgeInfoLabel = (conn) => {
  const e = edgeInfo(conn);
  if (e) return `${e.fromRole} → ${e.toRole} (${e.score})`;
  const rev = portGraph.forwardEdgeBetween(
    placedById(conn.endId),
    placedById(conn.startId),
  );
  if (rev) return `⟲ ${rev.toRole} → ${rev.fromRole} (${rev.score})`;
  return portGraph.loaded ? "kein Port-Match" : "";
};

onMounted(async () => {
  await loadTools();
  if (caseStore.activeCaseId)
    store.loadForCase(caseStore.activeCaseId, caseStore.activeCase?.toolchain);
  // No automatic fixed example chain: an empty workspace stays empty. Users can
  // load the PawCam example explicitly via the "Example" button (D15).
});

watch(
  () => caseStore.activeCaseId,
  (id) => {
    if (id) store.loadForCase(id, caseStore.activeCase?.toolchain);
  },
);

// ── Tool Aktionen ──
const addToolToWorkspace = (tool) => store.addTool(tool);

const caseDocId = computed(() => caseStore.activeCase?.docId || "");

// Öffnet ein platziertes Tool im Case-/Instanz-Kontext (dynamischer Datenfluss).
const buildContextUrl = (tool) => {
  const base = openToolUrl(tool);
  if (!base) return base;
  const params = new URLSearchParams();
  if (caseDocId.value) params.set("case", caseDocId.value);
  params.set("instance", tool.instanceId);
  const sep = base.includes("?") ? "&" : "?";
  return base + sep + params.toString();
};

const openTool = (tool) => {
  // Bevorzugt das externe Standalone-Tool im Case-/Instanz-Kontext (dynamischer Datenfluss).
  const external =
    tool.toolUrl ||
    (tool.link && /^https?:\/\//i.test(tool.link) ? tool.link : null);
  if (external) {
    window.open(
      buildContextUrl({ ...tool, toolUrl: external }),
      "_blank",
      "noopener",
    );
  } else if (tool.link) {
    router.push({
      path: tool.link,
      query: { case: caseDocId.value || undefined, instance: tool.instanceId },
    });
  }
};

// ── Verbindungen ──
const startConnection = (tool) => {
  if (
    isConnecting.value &&
    connectionStart.value?.instanceId === tool.instanceId
  ) {
    cancelConnection();
  } else {
    isConnecting.value = true;
    connectionStart.value = tool;
  }
};

const finishConnection = (targetTool) => {
  if (!connectionStart.value) return;
  store.addConnection(connectionStart.value, targetTool);
  isConnecting.value = false;
  connectionStart.value = null;
};

const cancelConnection = () => {
  isConnecting.value = false;
  connectionStart.value = null;
};

const removeConnection = (id) => store.removeConnection(id);

const removeTool = (instanceId) => store.removeTool(instanceId);

// ── Bezier Kurven ──
// Zeichnung ist ID-basiert: Koordinaten immer aus dem AKTUELLEN Tool-Objekt
// (placedTools) ableiten; das veraltete conn.startTool wird nur noch als
// Fallback für persistierte Legacy-Verbindungen verwendet.
const placedById = (id) =>
  placedTools.value.find((t) => t.instanceId === id) || null;

const endpointOf = (conn, side) => {
  const anchor = side === "start" ? conn.startId : conn.endId;
  const tool =
    placedById(anchor) || (side === "start" ? conn.startTool : conn.endTool);
  if (!tool || tool.x === undefined) return { x: 0, y: 0 };
  return { x: tool.x + TOOL_W / 2, y: tool.y + TOOL_H / 2 };
};

const bezierPath = (conn) => {
  const p1 = endpointOf(conn, "start");
  const p2 = endpointOf(conn, "end");
  const { x: x1, y: y1 } = p1,
    { x: x2, y: y2 } = p2;
  const offset = Math.max(80, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + offset} ${y1}, ${x2 - offset} ${y2}, ${x2} ${y2}`;
};

const bezierMid = (conn) => {
  const p1 = endpointOf(conn, "start");
  const p2 = endpointOf(conn, "end");
  const { x: x1, y: y1 } = p1,
    { x: x2, y: y2 } = p2;
  const offset = Math.max(80, Math.abs(x2 - x1) * 0.5);
  const cx1 = x1 + offset,
    cx2 = x2 - offset;
  return {
    x: 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2,
    y: 0.125 * y1 + 0.375 * y1 + 0.375 * y2 + 0.125 * y2,
  };
};

// ── Drag & Drop aus Bibliothek ──
const startDrag = (tool) => {
  draggedTool.value = tool;
  isDragging.value = true;
};

const handleDrop = (event) => {
  event.preventDefault();
  if (draggedTool.value) {
    addToolToWorkspace(draggedTool.value);
    draggedTool.value = null;
    isDragging.value = false;
  }
};

const handleDragOver = (event) => event.preventDefault();

// ── Tool im Canvas verschieben (document-level für flüssiges Drag) ──
function _onMove(e) {
  if (!draggedWorkspaceTool.value || !canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  draggedWorkspaceTool.value.x = Math.max(
    0,
    Math.min(e.clientX - rect.left - dragOffset.value.x, rect.width - TOOL_W),
  );
  draggedWorkspaceTool.value.y = Math.max(
    0,
    Math.min(e.clientY - rect.top - dragOffset.value.y, rect.height - TOOL_H),
  );
}

function _onUp() {
  draggedWorkspaceTool.value = null;
  document.removeEventListener("mousemove", _onMove);
  document.removeEventListener("mouseup", _onUp);
}

const startToolDrag = (event, tool) => {
  if (event.target.tagName === "BUTTON") return;
  if (isConnecting.value) return;
  draggedWorkspaceTool.value = tool;
  const rect = canvasRef.value?.getBoundingClientRect();
  if (!rect) return;
  dragOffset.value = {
    x: event.clientX - rect.left - tool.x,
    y: event.clientY - rect.top - tool.y,
  };
  document.addEventListener("mousemove", _onMove);
  document.addEventListener("mouseup", _onUp);
  event.preventDefault();
};

// ── Speichern ──
async function saveChain() {
  try {
    saveMsg.value = "Saving…";
    saveMsgType.value = "ok";
    // Port-Metadaten live anreichern (Persistenz mit Kompatibilitätsinfo)
    const enriched = connections.value.map((c) => {
      const e = portGraph.forwardEdgeBetween(
        placedById(c.startId),
        placedById(c.endId),
      );
      const slim = { id: c.id, startId: c.startId, endId: c.endId };
      return e
        ? {
            ...slim,
            port: {
              fromRole: e.fromRole,
              fromRoleKey: e.fromRoleKey,
              toRole: e.toRole,
              score: e.score,
            },
          }
        : slim;
    });
    const content = {
      placedTools: JSON.parse(JSON.stringify(placedTools.value)),
      connections: enriched,
      runs: JSON.parse(JSON.stringify(store.runs)),
      dataFlow: JSON.parse(JSON.stringify(store.dataFlow)),
      documentsUsed: JSON.parse(JSON.stringify(store.documentsUsed)),
      createdAt: new Date().toISOString(),
    };
    store.setChainDoc(content);
    await caseStore.saveToolchain(content);
    saveMsg.value = "✅ Saved";
  } catch (e) {
    saveMsg.value = "❌ " + e.message;
    saveMsgType.value = "error";
  }
  setTimeout(() => (saveMsg.value = ""), 2000);
}

// ── Ausführen ──
const runMsg = ref("");
const running = ref(false);

async function runChain() {
  if (running.value) return;
  if (!placedTools.value.length) {
    runMsg.value = "Keine Tools im Workspace";
    return;
  }
  running.value = true;
  runMsg.value = "Manifeste laden…";
  try {
    if (!portGraph.loaded) await portGraph.load(toolLibrary.value);
    runMsg.value = "Ausführungsplan…";
    const plan = await buildRunPlan({
      placedTools: placedTools.value,
      connections: connections.value,
      portGraph,
    });
    store.setRuns(plan);
    await saveChain();
    runMsg.value = `Plan: ${plan.steps.length} Steps · ${plan.totalInputs} Inputs (${plan.okInputs} via Port-Mapping)`;
  } catch (e) {
    runMsg.value = "❌ " + e.message;
  } finally {
    running.value = false;
    setTimeout(() => (runMsg.value = ""), 6000);
  }
}
</script>

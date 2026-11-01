<template>
  <div class="p-6">
    <!-- ── Header ──────────────────────────────────────────────── -->
    <div class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">🧩 Tool Library</h1>
          <p class="text-sm text-gray-500 mt-0.5">
            {{ tools.length }} tools available
          </p>
        </div>
        <!-- Case-Auswahl -->
        <div class="flex items-center gap-2 pl-4 border-l border-gray-200">
          <label class="text-xs text-gray-400 font-medium">Case:</label>
          <select
            v-model="caseStore.activeCaseId"
            @change="onCaseChange"
            class="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white font-medium text-gray-700"
          >
            <option v-for="c in caseStore.cases" :key="c.id" :value="c.id">
              {{ c.name }}
            </option>
          </select>
          <button
            @click="showNewCaseInput = !showNewCaseInput"
            class="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
          >
            + New
          </button>
        </div>
        <!-- Neuer Case (inline) -->
        <div v-if="showNewCaseInput" class="flex items-center gap-2">
          <input
            v-model="newCaseName"
            @keyup.enter="createNewCase"
            placeholder="Case name"
            class="text-sm border border-gray-300 rounded-lg px-3 py-1.5"
          />
          <button
            @click="createNewCase"
            class="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700"
          >
            Create
          </button>
          <button
            @click="
              showNewCaseInput = false;
              newCaseName = '';
            "
            class="text-xs text-gray-400"
          >
            ✕
          </button>
        </div>
      </div>
    </div>

    <!-- ── Filter & Sortierung ──────────────────────────────────── -->
    <div class="flex flex-wrap gap-2 mb-6">
      <!-- Typ-Filter -->
      <button
        v-for="t in typeFilters"
        :key="t.value"
        @click="activeType = t.value"
        :class="[
          'px-3 py-1.5 text-xs font-medium rounded-full border transition-colors',
          activeType === t.value
            ? 'bg-indigo-600 text-white border-indigo-600'
            : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400',
        ]"
      >
        {{ t.label }}
      </button>

      <!-- Trennlinie -->
      <div class="w-px bg-gray-200 mx-1"></div>

      <!-- Sortierung -->
      <button @click="sortBy = 'name'" :class="sortBtnClass('name')">
        By Name
      </button>

      <!-- Trennlinie -->
      <div class="w-px bg-gray-200 mx-1"></div>

      <!-- Ansicht: Grid / Liste -->
      <button
        @click="viewMode = 'grid'"
        :class="viewBtnClass('grid')"
        title="Grid view"
      >
        ▦ Grid
      </button>
      <button
        @click="viewMode = 'list'"
        :class="viewBtnClass('list')"
        title="List view"
      >
        ☰ List
      </button>
    </div>

    <!-- ── Tool-Grid ─────────────────────────────────────────────── -->
    <div
      v-if="viewMode === 'grid'"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      <div
        v-for="tool in filteredTools"
        :key="tool.id"
        class="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all group"
      >
        <!-- Farbiger Header-Streifen -->
        <div
          class="h-2 rounded-t-xl"
          :style="{ backgroundColor: tool.color }"
        ></div>

        <div class="p-4">
          <!-- Icon + Name + Typ-Badge -->
          <div class="flex items-start justify-between mb-2">
            <div class="flex items-center gap-2">
              <span class="text-2xl">{{ tool.icon }}</span>
              <div>
                <h3 class="text-sm font-semibold text-gray-900">
                  {{ tool.name }}
                </h3>
                <span
                  :class="typeBadgeClass(tool.type)"
                  class="text-xs px-2 py-0.5 rounded-full font-medium"
                >
                  {{ typeLabel(tool.type) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Zweck -->
          <p class="text-xs text-gray-600 leading-relaxed mb-3">
            {{ tool.purpose }}
          </p>

          <!-- Input / Output -->
          <div class="flex gap-3 mb-4 text-xs">
            <div v-if="tool.inputDocs?.length" class="flex-1">
              <p class="text-gray-400 font-medium mb-1">📥 Input</p>
              <div
                v-for="d in tool.inputDocs"
                :key="d"
                class="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded mb-0.5 truncate"
              >
                {{ d }}
              </div>
            </div>
            <div v-if="tool.outputDocs?.length" class="flex-1">
              <p class="text-gray-400 font-medium mb-1">📤 Output</p>
              <div
                v-for="d in tool.outputDocs"
                :key="d"
                class="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded mb-0.5 truncate"
              >
                {{ d }}
              </div>
            </div>
          </div>

          <!-- Aktions-Buttons -->
          <div class="flex gap-2">
            <router-link
              :to="tool.link"
              title="Open the tool view inside this dashboard"
              class="flex-1 text-center text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
            >
              Open
            </router-link>
            <a
              :href="openToolUrl(tool)"
              target="_blank"
              rel="noopener noreferrer"
              title="Open the hosted tool app in a new tab"
              class="text-xs px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 font-medium"
            >
              ↗
            </a>

            <button
              @click="addToChain(tool)"
              :title="
                inChain(tool.id) ? 'Already in toolchain' : 'Add to toolchain'
              "
              :class="[
                'text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors',
                inChain(tool.id)
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'border-gray-300 text-gray-600 hover:bg-gray-50',
              ]"
            >
              {{ inChain(tool.id) ? "✓" : "+" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Tool-Liste ────────────────────────────────────────────── -->
    <div
      v-else
      class="divide-y divide-gray-200 bg-white rounded-xl border border-gray-200 shadow-sm"
    >
      <div
        v-for="tool in filteredTools"
        :key="tool.id"
        class="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors"
      >
        <span class="text-2xl">{{ tool.icon }}</span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <h3 class="font-semibold text-gray-900">{{ tool.name }}</h3>
            <span
              class="text-xs px-2 py-0.5 rounded-full"
              :class="typeBadgeClass(tool.type)"
            >
              {{ typeLabel(tool.type) }}
            </span>
          </div>
          <p class="text-sm text-gray-500 truncate">{{ tool.purpose }}</p>
        </div>
        <router-link
          :to="tool.link"
          title="Open the tool view inside this dashboard"
          class="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex-shrink-0"
        >
          Open
        </router-link>
        <a
          :href="openToolUrl(tool)"
          target="_blank"
          rel="noopener noreferrer"
          title="Open the hosted tool app in a new tab"
          class="text-xs px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 font-medium flex-shrink-0"
        >
          ↗
        </a>
        <button
          @click="addToChain(tool)"
          :title="
            inChain(tool.id) ? 'Already in toolchain' : 'Add to toolchain'
          "
          class="text-xs px-3 py-1.5 rounded-lg font-medium border flex-shrink-0 transition-colors"
          :class="
            inChain(tool.id)
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : 'border-gray-300 text-gray-600 hover:bg-gray-50'
          "
        >
          {{ inChain(tool.id) ? "✓" : "+" }}
        </button>
      </div>
    </div>

    <!-- Smart Linking: Vorschläge -->
    <div
      v-if="suggestions.length > 0"
      class="mt-6 p-4 bg-indigo-50 border border-indigo-200 rounded-xl"
    >
      <p class="text-xs font-semibold text-indigo-700 mb-2">
        💡 Recommended next tools after
        <strong>{{ toolchain.placedTools.at(-1)?.name }}</strong
        >:
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="s in suggestions"
          :key="s.id"
          @click="addToChain(s)"
          class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-300 text-indigo-700 text-xs rounded-lg hover:bg-indigo-100 font-medium"
        >
          {{ s.icon }} {{ s.name }} <span class="text-indigo-400">+</span>
        </button>
      </div>
    </div>

    <!-- Leerer Zustand -->
    <div
      v-if="filteredTools.length === 0"
      class="text-center py-16 text-gray-400"
    >
      <div class="text-4xl mb-3">🔍</div>
      <p class="text-sm">No tools found for this filter.</p>
    </div>

    <!-- ── Toolchain-Vorschau (Fusszeile) ───────────────────────── -->
    <div
      v-if="chainTools.length > 0"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-3 z-40"
    >
      <span class="text-xs text-gray-400">Toolchain:</span>
      <div class="flex items-center gap-1">
        <span
          v-for="(t, i) in chainTools"
          :key="t.id"
          class="flex items-center gap-1"
        >
          <span class="text-sm">{{ t.icon }} {{ t.name }}</span>
          <span v-if="i < chainTools.length - 1" class="text-gray-500 text-xs"
            >→</span
          >
        </span>
      </div>
      <router-link
        to="/toolchain"
        class="ml-2 px-3 py-1 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700"
      >
        🧩 Workspace →
      </router-link>
      <button
        @click="clearChain"
        class="text-xs text-gray-400 hover:text-white"
      >
        ✕
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useToolchainStore } from "../stores/toolchainStore.js";
import { useToolsStore, isToolManager } from "../stores/toolsStore.js";
import { useCaseStore } from "../stores/caseStore.js";
import { openToolUrl } from "../utils/toolUrl.js";

const toolchain = useToolchainStore();
const toolsStore = useToolsStore();
const caseStore = useCaseStore();

onMounted(async () => {
  await toolsStore.loadTools();
  if (!caseStore.cases.length) await caseStore.loadCases();
  if (caseStore.activeCaseId) {
    toolchain.loadForCase(caseStore.activeCaseId);
  }
});

function onCaseChange() {
  toolchain.loadForCase(caseStore.activeCaseId);
}

const showNewCaseInput = ref(false);
const newCaseName = ref("");

async function createNewCase() {
  const name = newCaseName.value.trim();
  if (!name) return;
  await caseStore.createCase(name);
  newCaseName.value = "";
  showNewCaseInput.value = false;
  toolchain.loadForCase(caseStore.activeCaseId);
}

const tools = computed(() => toolsStore.tools.filter((t) => !isToolManager(t)));

// ── Filter & Sortierung ───────────────────────────────────────
const activeType = ref("all");
const sortBy = ref("name");
const viewMode = ref("grid");

const typeFilters = [
  { value: "all", label: "🔎 All" },
  { value: "normative", label: "🏛️ Normative" },
  { value: "strategic", label: "♟️ Strategic" },
  { value: "operative", label: "⚙️ Operational" },
];

const filteredTools = computed(() => {
  let list =
    activeType.value === "all"
      ? [...tools.value]
      : tools.value.filter((t) => t.type === activeType.value);

  if (sortBy.value === "name")
    list.sort((a, b) => a.name.localeCompare(b.name));

  return list;
});

const sortBtnClass = (val) => [
  "px-3 py-1.5 text-xs font-medium rounded-full border transition-colors",
  sortBy.value === val
    ? "bg-gray-800 text-white border-gray-800"
    : "bg-white text-gray-600 border-gray-300 hover:border-gray-500",
];

const viewBtnClass = (val) => [
  "px-3 py-1.5 text-xs font-medium rounded-full border transition-colors",
  viewMode.value === val
    ? "bg-gray-800 text-white border-gray-800"
    : "bg-white text-gray-600 border-gray-300 hover:border-gray-500",
];

const typeLabel = (type) =>
  ({
    normative: "Normative",
    strategic: "Strategic",
    operative: "Operational",
  })[type] ?? type;

const typeBadgeClass = (type) =>
  ({
    normative: "bg-amber-100 text-amber-900",
    strategic: "bg-blue-100 text-blue-700",
    operative: "bg-green-100 text-green-700",
  })[type] ?? "bg-gray-100 text-gray-600";

// ── Toolchain-Schnellauswahl ─────────────────────────────────
const inChain = (id) => toolchain.placedTools.some((t) => t.id === id);

const chainTools = computed(() =>
  toolchain.placedTools
    .map((p) => tools.value.find((t) => t.id === p.id))
    .filter(Boolean),
);

const addToChain = (tool) => {
  if (inChain(tool.id)) return;
  toolchain.addTool(tool);
};

const clearChain = () => {
  toolchain.placedTools = [];
};

const suggestions = computed(() => toolchain.getSuggestions(tools.value));
</script>

<template>
  <div class="space-y-6 px-6">
    <h2 class="text-2xl font-bold text-gray-900">DocPouch</h2>

    <table class="w-full border-collapse">
      <thead>
        <tr class="border-b-2 border-gray-200">
          <th
            class="text-left py-3 px-4 text-sm font-semibold text-gray-600 w-48"
          >
            Tool
          </th>
          <th class="text-left py-3 px-4 text-sm font-semibold text-gray-600">
            Documents
          </th>
          <th
            class="text-right py-3 px-4 text-sm font-semibold text-gray-600 w-32"
          >
            Action
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="docType in docTypes"
          :key="docType.name"
          class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
        >
          <!-- Spalte 1: Tool-Name → öffnet Tool-Seite mit allen Dokumenten -->
          <td class="py-4 px-4 align-top">
            <button
              @click="openToolDocs(docType)"
              class="text-left hover:text-blue-600 transition-colors"
            >
              <p class="font-bold text-sm">{{ docType.name }}</p>
              <p class="text-xs text-gray-400 mt-0.5">
                {{ docType.description }}
              </p>
            </button>
          </td>

          <!-- Spalte 2: Dokument-Liste → jedes klickbar, öffnet direkt dieses Dokument -->
          <td class="py-4 px-4 align-top">
            <div
              v-if="docType.documents.length === 0"
              class="text-gray-400 text-sm italic"
            >
              No documents available yet.
            </div>
            <div
              v-for="doc in docType.documents"
              :key="doc._id"
              class="flex items-center gap-2 py-1 group"
            >
              <span
                class="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0"
              ></span>
              <button
                @click="openDocument(docType, doc)"
                class="text-sm text-left hover:text-blue-600 hover:underline transition-colors"
              >
                {{ doc.title }}
              </button>
              <span
                class="text-xs text-gray-300 group-hover:text-gray-400 font-mono"
              >
                {{ doc._id?.slice(0, 12) }}
              </span>
            </div>
          </td>

          <!-- Spalte 3: Button → öffnet das Tool selbst (neuer Tab) -->
          <td class="py-4 px-4 align-top text-right">
            <button
              @click="openToolNewTab(docType)"
              class="px-3 py-1.5 text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 rounded hover:bg-indigo-100 transition-colors whitespace-nowrap"
              title="Open tool in new tab"
            >
              🔗 Open tool ↗
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { loadDocuments } from "@/services/docpouchService.js";
import { DOC_TYPES } from "@/services/setupDocPouch.js";
import { toolchainToolBase } from "@/utils/toolBase.js";

const router = useRouter();

const BASE = toolchainToolBase();

const docTypes = ref([
  {
    name: "VisionMissionValues",
    description: "Vision, Mission and Corporate Values",
    route: "/vision",
    toolUrl: `${BASE}/VisionMissionValues/`,
    docType: DOC_TYPES.VISION_MISSION_VALUES,
    documents: [],
  },
  {
    name: "SWOT",
    description: "Strengths, weaknesses, opportunities, threats",
    route: "/swot",
    toolUrl: `${BASE}/SWOT/`,
    docType: DOC_TYPES.SWOT,
    documents: [],
  },
  {
    name: "PESTEL",
    description: "External influencing factors",
    route: "/pestel",
    toolUrl: `${BASE}/PESTEL/`,
    docType: DOC_TYPES.PESTEL,
    documents: [],
  },
  {
    name: "TOWS",
    description: "Strategy development from SWOT",
    route: "/tows",
    toolUrl: `${BASE}/TOWS/`,
    docType: DOC_TYPES.TOWS,
    documents: [],
  },
  {
    name: "Scoring",
    description: "Evaluation matrix",
    route: "/scoring",
    toolUrl: `${BASE}/Scoring/`,
    docType: DOC_TYPES.SCORING,
    documents: [],
  },
  {
    name: "DistanceCore",
    description: "Distance from core mapper",
    route: "/distancecore",
    toolUrl: `${BASE}/DistanceCore/`,
    docType: DOC_TYPES.DISTANCE_CORE,
    documents: [],
  },
  {
    name: "SysConsens",
    description: "Systemic consensus",
    route: "/sysconsens",
    toolUrl: `${BASE}/SysConsens/`,
    docType: DOC_TYPES.SYS_CONSENS,
    documents: [],
  },
]);

onMounted(async () => {
  for (const tool of docTypes.value) {
    tool.documents = await loadDocuments(
      tool.docType.type,
      tool.docType.subType,
    );
  }
});

// 1. Klick auf Tool-Name → zur Tool-Seite (zeigt alle Dokumente dieses Tools)
const openToolDocs = (docType) => {
  router.push(docType.route);
};

// 2. Klick auf Dokument-Name → zur Tool-Seite mit Dokument-ID als Query-Parameter
//    Die Tool-Seite kann dann ?docId=... auslesen und dieses Dokument direkt laden
const openDocument = (docType, doc) => {
  router.push({ path: docType.route, query: { docId: doc._id } });
};

// 3. Button "Tool öffnen ↗" → öffnet das Tool direkt auf dem Pantek-Server (neuer Tab)
const openToolNewTab = (docType) => {
  window.open(docType.toolUrl, "_blank");
};
</script>

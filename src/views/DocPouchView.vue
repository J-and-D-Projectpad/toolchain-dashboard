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
          :key="docType.key"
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
              v-if="docType.toolUrl"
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
// Übersicht: alle registrierten Tools mit ihren Dokumenten.
// Die Liste kommt dynamisch aus dem toolsStore (DocPouch).
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { loadDocuments } from "@/services/docpouchService.js";
import { useToolsStore } from "@/stores/toolsStore.js";
import { writableRoles } from "@/utils/toolLookup.js";

const router = useRouter();
const toolsStore = useToolsStore();
const docTypes = ref([]);

onMounted(async () => {
  if (!toolsStore.tools.length) await toolsStore.loadTools();
  // Eine Zeile pro Tool und beschreibbarer Rolle (aus den assignments).
  docTypes.value = toolsStore.registeredTools.flatMap((t) => {
    const roles = writableRoles(t);
    const base = `/tool/${encodeURIComponent(t.slug || t.name)}`;
    if (!roles.length)
      return [
        {
          key: t.name,
          name: t.name,
          description: "⚠️ no data structure assigned",
          route: base,
          toolUrl: t.toolUrl,
          docType: null,
          documents: [],
        },
      ];
    return roles.map((r) => ({
      key: t.name + ":" + r.key,
      name: roles.length > 1 ? `${t.name} · ${r.key}` : t.name,
      description: t.description ?? t.purpose ?? "",
      route: base,
      role: r.key,
      toolUrl: t.toolUrl,
      docType: { type: r.type, subType: r.subType },
      documents: [],
    }));
  });
  for (const entry of docTypes.value) {
    if (!entry.docType) continue;
    try {
      entry.documents = await loadDocuments(
        entry.docType.type,
        entry.docType.subType,
      );
    } catch (e) {
      console.warn("DocPouchView:", entry.name, e.message);
    }
  }
});

// 1. Klick auf Tool-Name → zur Tool-Seite (zeigt alle Dokumente dieses Tools)
const openToolDocs = (docType) => {
  router.push({ path: docType.route, query: { role: docType.role } });
};

// 2. Klick auf Dokument-Name → zur Tool-Seite mit Dokument-ID als Query-Parameter
const openDocument = (docType, doc) => {
  router.push({
    path: docType.route,
    query: { docId: doc._id, role: docType.role },
  });
};

// 3. Button "Tool öffnen ↗" → öffnet das eigenständige Tool (neuer Tab)
const openToolNewTab = (docType) => {
  if (docType.toolUrl) window.open(docType.toolUrl, "_blank", "noopener");
};
</script>

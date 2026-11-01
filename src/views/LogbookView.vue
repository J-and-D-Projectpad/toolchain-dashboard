<template>
  <div class="p-6 max-w-3xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">📓 Logbook</h1>
        <p class="text-sm text-gray-500 mt-0.5">
          {{ logbook.entries.length }} entries
        </p>
      </div>
      <button
        v-if="logbook.entries.length"
        @click="exportCSV"
        class="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
      >
        ⬇ CSV Export
      </button>
    </div>

    <!-- Leer -->
    <div v-if="!logbook.entries.length" class="text-center py-20 text-gray-400">
      <div class="text-4xl mb-3">📭</div>
      <p class="text-sm">No entries yet. Open a tool to get started.</p>
    </div>

    <!-- Einträge -->
    <div
      v-for="entry in logbook.entries"
      :key="entry.id"
      class="bg-white border border-gray-200 rounded-xl p-4 mb-3 shadow-sm"
    >
      <div class="flex items-center justify-between mb-2">
        <span class="font-semibold text-gray-800">{{ entry.toolName }}</span>
        <span class="text-xs text-gray-400">{{
          formatDate(entry.timestamp)
        }}</span>
      </div>
      <textarea
        v-model="entry.reflection"
        @input="logbook.updateReflection(entry.id, entry.reflection)"
        placeholder="Add reflection…"
        rows="2"
        class="w-full text-sm text-gray-600 border border-gray-200 rounded-lg p-2 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-400"
      >
      </textarea>
    </div>
  </div>
</template>

<script setup>
import { useLogbookStore } from "../stores/logbookStore.js";

const logbook = useLogbookStore();

const formatDate = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const exportCSV = () => {
  const rows = [["Tool", "Timestamp", "Reflection"]];
  logbook.entries.forEach((e) =>
    rows.push([e.toolName, e.timestamp, e.reflection]),
  );
  const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "logbook.csv";
  a.click();
};
</script>

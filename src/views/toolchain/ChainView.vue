<template>
  <div v-if="!chainDoc" class="flex-1 flex items-center justify-center text-gray-400">
    <div class="text-center">
      <div class="text-4xl mb-3">📋</div>
      <p class="text-sm">Noch keine Toolchain gespeichert.</p>
      <p class="text-xs text-gray-300 mt-1">Speichere eine Toolchain im Builder, um sie hier zu sehen.</p>
    </div>
  </div>
  <div v-else class="flex-1 overflow-y-auto p-6 space-y-4">
    <div class="bg-white border border-gray-200 rounded-xl p-4">
      <h3 class="text-sm font-bold text-gray-700 mb-3">📋 Gespeicherte Toolchain</h3>
      <p class="text-xs text-gray-400 mb-4">Erstellt am {{ chainDoc.createdAt ? new Date(chainDoc.createdAt).toLocaleString() : '–' }}</p>
      <div class="flex flex-wrap gap-2 mb-4">
        <span v-for="t in chainDoc.placedTools" :key="t.instanceId"
              class="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-medium text-indigo-700">
          {{ t.icon }} {{ getToolName(t) }}
        </span>
      </div>
      <div v-if="chainDoc.connections?.length" class="border-t border-gray-100 pt-3">
        <p class="text-xs text-gray-500 font-medium mb-2">Verbindungen:</p>
        <div v-for="conn in chainDoc.connections" :key="conn.id" class="text-xs text-gray-600 flex items-center gap-2 py-0.5">
          <span>{{ findToolName(conn.startId) }}</span>
          <span class="text-indigo-400">→</span>
          <span>{{ findToolName(conn.endId) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  chainDoc: { type: Object, default: null }
})
function getToolName(t) { return t?.name || t?.toolName || 'Tool' }
function findToolName(id) {
  if (!props.chainDoc?.placedTools) return '?'
  const t = props.chainDoc.placedTools.find(p => p.instanceId === id)
  return getToolName(t)
}
</script>

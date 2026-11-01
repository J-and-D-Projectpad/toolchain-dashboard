<template>
  <div
    v-if="!chainDoc"
    class="flex-1 flex items-center justify-center text-gray-400"
  >
    <div class="text-center">
      <div class="text-4xl mb-3">📋</div>
      <p class="text-sm">No toolchain saved yet.</p>
      <p class="text-xs text-gray-300 mt-1">
        Save a toolchain in the Builder to see it here.
      </p>
    </div>
  </div>
  <div v-else class="flex-1 overflow-y-auto p-6 space-y-4">
    <div class="bg-white border border-gray-200 rounded-xl p-4">
      <h3 class="text-sm font-bold text-gray-700 mb-3">📋 Saved Toolchain</h3>
      <p class="text-xs text-gray-400 mb-4">
        Created on
        {{
          chainDoc.createdAt
            ? new Date(chainDoc.createdAt).toLocaleString()
            : "–"
        }}
      </p>
      <div class="flex flex-wrap gap-2 mb-4">
        <span
          v-for="t in chainDoc.placedTools"
          :key="t.instanceId"
          class="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-medium text-indigo-700"
        >
          {{ t.icon }} {{ getToolName(t) }}
        </span>
      </div>
      <div
        v-if="chainDoc.connections?.length"
        class="border-t border-gray-100 pt-3"
      >
        <p class="text-xs text-gray-500 font-medium mb-2">Connections:</p>
        <div
          v-for="conn in chainDoc.connections"
          :key="conn.id"
          class="text-xs text-gray-600 flex items-center gap-2 py-0.5"
        >
          <span>{{ findToolName(conn.startId) }}</span>
          <span class="text-indigo-400">→</span>
          <span>{{ findToolName(conn.endId) }}</span>
          <span
            v-if="conn.port"
            class="text-emerald-600 font-medium"
            :title="`Rollen-Mapping: ${conn.port.fromRole} → ${conn.port.toRole}`"
          >
            ({{ conn.port.fromRole }} → {{ conn.port.toRole }},
            {{ conn.port.score }})
          </span>
          <span v-else class="text-amber-600">(kein Port-Match)</span>
        </div>
      </div>
      <div v-if="chainDoc.runs?.length" class="border-t border-gray-100 pt-3">
        <p class="text-xs text-gray-500 font-medium mb-2">Runs:</p>
        <div
          v-for="(run, idx) in chainDoc.runs"
          :key="idx"
          class="bg-gray-50 border border-gray-200 rounded-lg p-2 mb-2"
        >
          <div class="text-xs font-semibold text-gray-700">
            {{
              run.generatedAt
                ? new Date(run.generatedAt).toLocaleString()
                : "Run"
            }}
            · {{ run.steps?.length }} Steps · {{ run.totalInputs }} Inputs ({{
              run.okInputs
            }}
            via Port-Mapping)
          </div>
          <div
            v-for="(step, sIdx) in run.steps"
            :key="sIdx"
            class="text-xs text-gray-600 ml-3"
          >
            · {{ step.name }}
            <span v-if="step.incoming.length" class="text-gray-500">
              ←
              {{
                step.incoming
                  .map((i) =>
                    i.status === "ok"
                      ? `${i.from}:${i.role} (${i.docCount} docs)`
                      : `${i.from}: ${i.status}`,
                  )
                  .join(", ")
              }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  chainDoc: { type: Object, default: null },
});
function getToolName(t) {
  return t?.name || t?.toolName || "Tool";
}
function findToolName(id) {
  if (!props.chainDoc?.placedTools) return "?";
  const t = props.chainDoc.placedTools.find((p) => p.instanceId === id);
  return getToolName(t);
}
</script>

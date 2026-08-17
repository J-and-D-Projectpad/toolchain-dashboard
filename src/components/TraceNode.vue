<template>
  <div class="trace-node">
    <TraceNode
      v-for="(c, i) in node.children"
      :key="'c' + i"
      :node="c"
      :depth="depth + 1"
    />
    <details
      v-if="node.extra.length"
      class="trace-extra"
      :open="depth < 1"
    >
      <summary class="trace-summary">
        <span class="trace-code">{{ node.extra.length }}</span> further sources
      </summary>
      <TraceNode
        v-for="(x, i) in node.extra"
        :key="'x' + i"
        :node="x"
        :depth="depth + 1"
      />
    </details>
    <div
      class="trace-line"
      :class="{ 'trace-target': node.target }"
      :style="{ 'padding-left': depth * 18 + 'px' }"
    >
      <span class="trace-code">[{{ node.code }}]</span>
      <span class="trace-label">{{ node.label }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  node: { type: Object, required: true },
  depth: { type: Number, default: 0 },
})
</script>

<style scoped>
.trace-node {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  line-height: 1.55;
}
.trace-line {
  display: flex;
  gap: 8px;
  align-items: baseline;
  padding: 2px 0;
  border-left: 2px solid transparent;
}
.trace-line:hover {
  background: #f7fafc;
}
.trace-target {
  font-weight: 700;
  background: #eef2ff;
  border-left: 3px solid #6366f1;
  padding-left: calc(1em + 3px);
}
.trace-code {
  color: #6366f1;
  font-weight: 600;
  white-space: nowrap;
  min-width: 2ch;
}
.trace-label {
  color: #1a202c;
}
.trace-extra {
  margin: 2px 0;
}
.trace-summary {
  cursor: pointer;
  color: #718096;
  font-size: 11px;
  padding: 1px 0;
  user-select: none;
}
.trace-summary .trace-code {
  color: #a0aec0;
  font-size: 11px;
}
</style>
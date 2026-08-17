<template>
  <div class="tool-shell">
    <ToolHeader
      :tool-name="toolName"
      :subtitle="subtitle"
      :logo="logo"
      :metrics="metrics"
      :home-path="homePath"
    >
      <slot name="header-actions" />
    </ToolHeader>

    <div class="tool-controls" v-if="$slots.controls">
      <slot name="controls" />
    </div>

    <main class="tool-main">
      <slot />
    </main>

    <ToolFooter
      :tool-name="toolName"
      :connected="connected"
      :config-loaded="configLoaded"
      :config-doc-id="configDocId"
      :config-load-error="configLoadError"
    />
  </div>
</template>

<script setup>
import ToolHeader from './ToolHeader.vue'
import ToolFooter from './ToolFooter.vue'

defineProps({
  toolName:   { type: String, required: true },
  subtitle:   { type: String, default: '' },
  logo:       { type: String, default: '🛠️' },
  metrics:    { type: String, default: '' },
  homePath:   { type: String, default: '/' },
  connected:  { type: Boolean, default: null },
  configLoaded:  { type: Boolean, default: null },
  configDocId:   { type: String, default: '' },
  configLoadError: { type: String, default: '' },
})
</script>

<style scoped>
.tool-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f8f9fa;
  font-family: 'Inter', system-ui, sans-serif;
}
.tool-controls {
  background: #ffffff;
  border-bottom: 1px solid #e9ecef;
  padding: 10px 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.tool-main {
  flex: 1;
  padding: 24px;
  max-width: 1100px;
  width: 100%;
  margin: 0 auto;
  box-sizing: border-box;
}
</style>
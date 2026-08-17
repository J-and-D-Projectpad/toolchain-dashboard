<template>
  <div class="tool-shell">
    <!-- Kopfbereich (Header) – einheitlich für alle Tools -->
    <header class="tool-header">
      <div class="tool-header-inner">
        <router-link to="/" class="tool-brand" v-if="homePath">
          <span class="tool-logo" v-if="logo">{{ logo }}</span>
          <h1 class="tool-title">{{ toolName }}</h1>
        </router-link>
        <h1 class="tool-title" v-else>{{ toolName }}</h1>
        <p class="tool-subtitle">{{ subtitle }}</p>
        <!-- Metriken / Zusatzinfo (z. B. Anzahl Faktoren) -->
        <p class="tool-metrics" v-if="metrics">{{ metrics }}</p>
      </div>
      <!-- Optionale Aktionen im Header (z. B. + New, Help, Export) -->
      <div class="tool-header-actions">
        <slot name="header-actions" />
      </div>
    </header>

    <!-- Bedienleiste / Controls (optional) -->
    <div class="tool-controls" v-if="$slots.controls">
      <slot name="controls" />
    </div>

    <!-- Hauptinhalt -->
    <main class="tool-main">
      <slot />
    </main>

    <!-- Fussbereich (Footer) – einheitlich für alle Tools -->
    <footer class="tool-footer">
      <p>
        © 2026 {{ toolName }} · Toolchain
        <template v-if="connected !== null">
          <span v-if="connected">· DocPouch: connected</span>
          <span v-else>· DocPouch: not connected</span>
        </template>
        <template v-if="configLoaded !== null">
          <span v-if="configLoaded"> · configuration loaded (doc <code>{{ configDocId }}</code>)</span>
          <span v-else-if="connected === true"> · configuration not loaded<span v-if="configLoadError"> ({{ configLoadError }})</span></span>
        </template>
      </p>
    </footer>
  </div>
</template>

<script setup>
defineProps({
  toolName:   { type: String, required: true },
  subtitle:   { type: String, default: '' },
  logo:       { type: String, default: '🛠️' },
  metrics:    { type: String, default: '' },
  homePath:   { type: String, default: '/' },   // Ziel des Klicks auf den Tooltitel ('' = kein Link)
  connected:  { type: Boolean, default: null }, // null = Status nicht anzeigen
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

/* ── Header (einheitlicher Gradient, SWOT/Dashboard-Stil) ── */
.tool-header {
  position: relative;
  background: linear-gradient(90deg, #2e4154 0%, #32465b 100%);
  color: #fff;
  text-align: center;
  padding: 20px 24px;
}
.tool-header-inner {
  max-width: 1100px;
  margin: 0 auto;
}
.tool-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  text-decoration: none;
  transition: opacity 0.2s;
}
.tool-brand:hover { opacity: 0.9; }
.tool-logo { font-size: 26px; line-height: 1; }
.tool-title { font-size: 26px; font-weight: 700; margin: 0; line-height: 1.2; }
.tool-subtitle { font-size: 14px; color: rgba(255, 255, 255, 0.75); margin: 4px 0 0; }
.tool-metrics { font-size: 12px; color: rgba(255, 255, 255, 0.55); margin: 6px 0 0; }

/* ── Bedienleiste ── */
.tool-controls {
  background: #ffffff;
  border-bottom: 1px solid #e9ecef;
  padding: 10px 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* ── Inhalt ── */
.tool-main {
  flex: 1;
  padding: 24px;
  max-width: 1100px;
  width: 100%;
  margin: 0 auto;
  box-sizing: border-box;
}

/* ── Footer ── */
.tool-footer {
  background: #2c3e50;
  color: #fff;
  text-align: center;
  padding: 16px 24px;
  font-size: 14px;
}
.tool-footer p { margin: 0; }
.tool-footer code { background: rgba(255, 255, 255, 0.15); border-radius: 4px; padding: 1px 5px; font-size: 12px; }
</style>
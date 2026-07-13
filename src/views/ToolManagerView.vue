<template>
  <div class="p-6 max-w-2xl mx-auto">

    <!-- Zugriffsschutz -->
    <div v-if="!auth.isAdmin" class="text-center py-16 text-gray-500">
      <div class="text-4xl mb-3">🔒</div>
      <p class="text-sm">Nur für Administratoren zugänglich.</p>
    </div>

    <div v-else>
      <h1 class="text-2xl font-bold text-gray-900 mb-1">⚙️ Tool-Verwaltung</h1>
      <p class="text-sm text-gray-500 mb-6">Neues Tool über seine URL hinzufügen.</p>

      <!-- Schritt 1: URL eingeben -->
      <div class="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <label class="text-sm font-semibold text-gray-700 mb-2 block">Tool-URL</label>
        <div class="flex gap-2">
          <input v-model="toolUrl" type="text" placeholder="https://beispiel.ch/Tools/MeinTool"
                 class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          <button @click="loadManifest" :disabled="!toolUrl || loading"
                  class="btn-primary text-sm disabled:opacity-50">
            {{ loading ? '⏳ Lädt…' : 'Manifest laden' }}
          </button>
        </div>
        <p v-if="errorMessage" class="text-red-600 text-xs mt-2">❌ {{ errorMessage }}</p>
      </div>

      <!-- Schritt 2: Vorschau + Zusatzfelder -->
      <div v-if="manifest" class="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div class="flex items-center gap-3 mb-4">
          <span class="text-3xl">{{ manifest.icon || '🧩' }}</span>
          <div>
            <h3 class="font-bold text-gray-900">{{ manifest.tool }}</h3>
            <p class="text-xs text-gray-500">Version {{ manifest.version || '–' }}</p>
          </div>
        </div>
        <p class="text-sm text-gray-600 mb-4">{{ manifest.description }}</p>

        <div v-if="manifest.roles?.length" class="mb-4">
          <p class="text-xs font-semibold text-gray-500 mb-1">Rollen im Manifest:</p>
          <div class="flex flex-wrap gap-1.5">
            <span v-for="r in manifest.roles" :key="r.key ?? r.name"
                  class="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              {{ r.display ?? r.displayName ?? r.name ?? r.key }}
            </span>
          </div>
        </div>

        <!-- Kurszuordnung: nicht im Manifest enthalten, muss der Admin ergänzen -->
        <div class="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label class="text-xs font-semibold text-gray-500 mb-1 block">Typ</label>
            <select v-model="toolType" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="normative">Normativ</option>
              <option value="strategic">Strategisch</option>
              <option value="operative">Operativ</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 mb-1 block">Lernwoche</label>
            <input v-model.number="toolWeek" type="number" min="1" max="14"
                   class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div class="flex gap-2">
          <button @click="confirmAdd" :disabled="saving"
                  class="btn-primary text-sm disabled:opacity-50">
            {{ saving ? '⏳ Speichert…' : '✅ Tool hinzufügen' }}
          </button>
          <button @click="reset" class="btn-secondary text-sm">Abbrechen</button>
        </div>
      </div>

      <!-- Erfolgsmeldung -->
      <p v-if="successMessage" class="text-emerald-600 text-sm mt-3">✅ {{ successMessage }}</p>

      <!-- Bestehende Tools -->
      <div class="mt-8">
        <h2 class="text-sm font-semibold text-gray-700 mb-3">Registrierte Tools ({{ toolsStore.tools.length }})</h2>
        <div class="divide-y divide-gray-200 bg-white border border-gray-200 rounded-xl">
          <div v-for="tool in toolsStore.tools" :key="tool.id"
               class="flex items-center gap-3 p-3">
            <span class="text-xl">{{ tool.icon }}</span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-900">{{ tool.name }}</p>
              <p class="text-xs text-gray-400 truncate">{{ tool.toolUrl }}</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { fetchManifest } from '../services/manifestService.js'
import { saveDocument } from '../services/docpouchService.js'

const auth       = useAuthStore()
const toolsStore = useToolsStore()

// DocPouch-Typ für Tool-Dokumente – identisch zu setupDocPouch.js / toolsStore.js
const TOOL_DOC_TYPE    = 0
const TOOL_DOC_SUBTYPE = 0

const toolUrl       = ref('')
const manifest       = ref(null)
const toolType       = ref('strategic')
const toolWeek        = ref(1)
const loading        = ref(false)
const saving         = ref(false)
const errorMessage   = ref('')
const successMessage = ref('')

const loadManifest = async () => {
  errorMessage.value   = ''
  successMessage.value = ''
  manifest.value       = null
  loading.value = true
  try {
    manifest.value = await fetchManifest(toolUrl.value)
  } catch (e) {
    errorMessage.value = e.message
  } finally {
    loading.value = false
  }
}

const slugify = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const confirmAdd = async () => {
  if (!manifest.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    const newTool = {
      id:          slugify(manifest.value.tool) + '-' + Date.now(),
      name:        manifest.value.tool,
      description: manifest.value.description ?? '',
      purpose:     manifest.value.description ?? '',
      icon:        manifest.value.icon || '🧩',
      color:       '#E0E0E0',
      link:        null,               // kein interner Vue-Router-Pfad – externes Tool
      toolUrl:     toolUrl.value.replace(/\/$/, ''),
      type:        toolType.value,
      week:        toolWeek.value,
      roles:       manifest.value.roles ?? [],
    }
    await saveDocument(newTool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, newTool)
    await toolsStore.loadTools()
    successMessage.value = `"${newTool.name}" wurde hinzugefügt.`
    reset()
  } catch (e) {
    errorMessage.value = 'Speichern fehlgeschlagen: ' + e.message
  } finally {
    saving.value = false
  }
}

const reset = () => {
  toolUrl.value = ''
  manifest.value = null
  toolType.value = 'strategic'
  toolWeek.value = 1
}
</script>

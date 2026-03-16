<template>
  <div class="space-y-8">

    <!-- Begrüssung -->
    <div>
      <h2 class="text-2xl font-bold text-gray-900">
        Willkommen, {{ auth.username }} 👋
      </h2>
      <p class="text-gray-500 mt-1">Wählen Sie ein Management-Tool oder starten Sie eine ToolChain.</p>
    </div>

    <!-- Ladezustand -->
    <div v-if="loading" class="text-center py-12 text-gray-400">
      Lade Tools von DocPouch...
    </div>

    <!-- Fehlermeldung -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
      {{ error }}
    </div>

    <!-- Tool-Karten -->
    <div v-else>
      <h3 class="text-lg font-semibold text-gray-700 mb-4">📚 Verfügbare Tools</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
            v-for="tool in tools"
            :key="tool._id"
            class="card cursor-pointer hover:shadow-lg transition-shadow"
            :style="{ borderLeftColor: tool.color || '#3B82F6', borderLeftWidth: '4px' }"
            @click="openTool(tool)"
        >
          <div class="flex items-start justify-between">
            <div>
              <h4 class="font-semibold text-gray-900">{{ tool.title }}</h4>
              <p class="text-sm text-gray-500 mt-1">{{ tool.description }}</p>
            </div>
            <span class="text-2xl ml-3">{{ tool.icon || '🔧' }}</span>
          </div>

          <div class="mt-4 flex items-center justify-between text-xs text-gray-400">
            <span>Woche {{ tool.week || '–' }}</span>
            <span class="bg-gray-100 px-2 py-0.5 rounded">{{ tool.type || 'Tool' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Letzte Dokumente -->
    <div>
      <h3 class="text-lg font-semibold text-gray-700 mb-4">🕐 Zuletzt verwendet</h3>
      <div v-if="recentDocs.length === 0" class="text-gray-400 text-sm">
        Noch keine Dokumente vorhanden.
      </div>
      <div v-else class="space-y-2">
        <div
            v-for="doc in recentDocs"
            :key="doc._id"
            class="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 hover:shadow-sm cursor-pointer"
            @click="openDocument(doc)"
        >
          <div>
            <span class="font-medium text-sm text-gray-800">{{ doc.title }}</span>
            <span class="text-xs text-gray-400 ml-3">{{ formatDate(doc.updatedAt) }}</span>
          </div>
          <span class="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded">JSON</span>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { listDocuments } from '../utils/docpouch.js'

const auth = useAuthStore()

const tools = ref([])
const recentDocs = ref([])
const loading = ref(true)
const error = ref(null)

// Tools und Dokumente beim Start laden
onMounted(async () => {
  try {
    const docs = await listDocuments()

    // Dokumente nach Typ aufteilen:
    // Tools = Dokumente mit type "tool" (oder nach Konvention im Titel)
    // Hier einfacher Ansatz: alle Dokumente laden, Tools haben type="tool"
    tools.value = docs.filter(d => d.type === 'tool')
    recentDocs.value = docs
        .filter(d => d.type !== 'tool')
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 5)  // nur die 5 neuesten

  } catch (e) {
    error.value = 'Dokumente konnten nicht geladen werden. Bitte prüfen Sie die Verbindung.'
    console.error(e)

    // Fallback: Demo-Tools anzeigen
    tools.value = [
      { _id: '1', title: 'SWOT-Analyse',       description: 'Stärken, Schwächen, Chancen, Risiken', icon: '🔲', color: '#BBDEFB', week: 2, type: 'Normativ' },
      { _id: '2', title: "Porter's Five Forces",description: 'Wettbewerbsumfeld analysieren',         icon: '⚔️', color: '#C8E6C9', week: 3, type: 'Strategisch' },
      { _id: '3', title: 'Balanced Scorecard',  description: 'Performance auf mehreren Ebenen messen',icon: '📊', color: '#FFF9C4', week: 5, type: 'Operativ' },
      { _id: '4', title: 'BCG-Matrix',          description: 'Portfolio-Analyse',                     icon: '📈', color: '#FFCDD2', week: 4, type: 'Strategisch' },
      { _id: '5', title: 'PESTEL-Analyse',      description: 'Externe Einflussfaktoren',              icon: '🌍', color: '#E1BEE7', week: 2, type: 'Normativ' },
      { _id: '6', title: 'Value Chain',         description: 'Wertschöpfungskette analysieren',       icon: '🔗', color: '#C5CAE9', week: 6, type: 'Operativ' },
    ]
  } finally {
    loading.value = false
  }
})

// Tool öffnen (später: Route zu /tools/:id)
const openTool = (tool) => {
  console.log('Tool öffnen:', tool.title)
  // TODO: router.push(`/tools/${tool._id}`)
}

// Dokument öffnen
const openDocument = (doc) => {
  console.log('Dokument öffnen:', doc.title)
  // TODO: router.push(`/documents/${doc._id}`)
}

// Datum formatieren
const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('de-CH', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })
}
</script>
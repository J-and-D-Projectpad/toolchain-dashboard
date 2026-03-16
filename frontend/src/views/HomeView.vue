<template>
  <div class="space-y-8">

    <!-- Begrüssung -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold text-gray-900">Willkommen 👋</h2>
        <p class="text-gray-500 mt-1">Wählen Sie ein Management-Tool.</p>
      </div>
      <button
          @click="showModal = true"
          class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
      >
        + Hinzufügen
      </button>
    </div>

    <!-- Tool-Kacheln -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <a
          v-for="tool in tools"
          :key="tool.id"
          :href="tool.link || '#'"
          class="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer block"
          :style="{ borderLeftColor: tool.color, borderLeftWidth: '4px' }"
      >
        <div class="flex items-start justify-between">
          <div>
            <h4 class="font-semibold text-gray-900">{{ tool.title }}</h4>
            <p class="text-sm text-gray-500 mt-1">{{ tool.description }}</p>
          </div>
          <span class="text-2xl ml-3">{{ tool.icon }}</span>
        </div>
        <div class="mt-4 flex items-center justify-between text-xs text-gray-400">
          <span>Woche {{ tool.week }}</span>
          <span class="bg-gray-100 px-2 py-0.5 rounded">{{ tool.category }}</span>
        </div>
      </a>
    </div>

    <!-- Modal: Neues Tool hinzufügen -->
    <div
        v-if="showModal"
        class="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50"
        @click.self="showModal = false"
    >
      <div class="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        <h3 class="text-lg font-semibold mb-4">Neues Tool hinzufügen</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
                v-model="newTool.title"
                placeholder="z.B. BCG-Matrix"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Beschreibung</label>
            <input
                v-model="newTool.description"
                placeholder="Kurze Beschreibung des Tools"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Link</label>
            <input
                v-model="newTool.link"
                placeholder="z.B. /bcg oder https://..."
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Emoji Icon</label>
            <input
                v-model="newTool.icon"
                placeholder="z.B. 📊"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div class="flex justify-end gap-2 mt-5">
          <button
              @click="showModal = false"
              class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
          >
            Abbrechen
          </button>
          <button
              @click="addTool"
              :disabled="!newTool.title"
              class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Hinzufügen
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'

const showModal = ref(false)

const newTool = reactive({ title: '', description: '', link: '', icon: '🔧' })

const colors = ['#BBDEFB', '#C8E6C9', '#FFF9C4', '#FFCDD2', '#E1BEE7', '#C5CAE9', '#D7CCC8', '#B2EBF2']

const tools = ref([
  { id: 1, title: 'DistanceCore',        description: 'Kern-Distanz Analyse',                   icon: '📐', color: '#BBDEFB', week: 1, category: 'Analytisch',  link: '/Tools/DistanceCore' },
  { id: 2, title: 'PESTEL',              description: 'Externe Einflussfaktoren analysieren',    icon: '🌍', color: '#C8E6C9', week: 2, category: 'Normativ',     link: '/Tools/PESTEL' },
  { id: 3, title: 'Scoring',             description: 'Optionen nach Kriterien bewerten',        icon: '🎯', color: '#FFF9C4', week: 3, category: 'Operativ',     link: '/Tools/Scoring' },
  { id: 4, title: 'SWOT',                description: 'Stärken, Schwächen, Chancen, Risiken',   icon: '🔲', color: '#FFCDD2', week: 4, category: 'Strategisch',  link: '/Tools/SWOT' },
  { id: 5, title: 'SysConsens',          description: 'Systemischer Konsens-Prozess',            icon: '🤝', color: '#E1BEE7', week: 5, category: 'Normativ',     link: '/Tools/SysConsens' },
  { id: 6, title: 'TOWS',                description: 'Strategieentwicklung aus SWOT ableiten',  icon: '♟️', color: '#C5CAE9', week: 6, category: 'Strategisch',  link: '/Tools/TOWS' },
  { id: 7, title: 'VisionMissionValues', description: 'Vision, Mission & Werte definieren',      icon: '🏛️', color: '#D7CCC8', week: 7, category: 'Normativ',     link: '/Tools/VisionMissionValues' },
])

const addTool = () => {
  if (!newTool.title) return
  tools.value.push({
    id: Date.now(),
    title: newTool.title,
    description: newTool.description,
    icon: newTool.icon || '🔧',
    color: colors[tools.value.length % colors.length],
    week: tools.value.length + 1,
    category: 'Neu',
    link: newTool.link
  })
  Object.assign(newTool, { title: '', description: '', link: '', icon: '🔧' })
  showModal.value = false
}
</script>
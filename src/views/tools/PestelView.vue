<template>
  <div class="space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">PESTEL-Analyse</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neue PESTEL-Analyse erstellen' }}</h3>

      <!-- Titel -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Titel</label>
        <input v-model="form.title" class="form-input col-span-2" placeholder="z.B. PawCam PESTEL Analysis" />
      </div>

      <!-- Die sechs PESTEL-Felder -->
      <div v-for="field in pestelFields" :key="field.key">
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">{{ field.icon }} {{ field.label }}</label>
          <button @click="addItem(field.key)" class="btn-secondary text-sm">+ Hinzufügen</button>
        </div>
        <div v-for="(item, idx) in form[field.key]" :key="idx"
             class="flex gap-2 items-center mb-2">
          <input v-model="form[field.key][idx]" class="form-input"
                 :placeholder="field.placeholder" />
          <button @click="removeItem(field.key, idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form[field.key].length === 0" class="text-sm text-gray-400 italic">
          Noch keine Einträge.
        </p>
      </div>

      <div class="flex justify-end">
        <button @click="saveDocument_" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">💾 Speichern</button>
      </div>
    </div>

    <!-- Gespeicherte Dokumente -->
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Gespeicherte Analysen</h3>

      <div v-if="documents.length === 0" class="text-gray-500 text-center py-4">
        Noch keine Dokumente vorhanden.
      </div>

      <div v-for="doc in documents" :key="doc._id"
           class="border border-gray-200 rounded-lg p-4 mb-3">

        <h4 class="font-bold text-gray-800 mb-3">
          {{ doc.content.structuredData?.title ?? doc.content.title }}
        </h4>

        <!-- 3x2 Raster für die 6 Felder -->
        <div class="grid grid-cols-3 gap-3">
          <div v-for="field in pestelFields" :key="field.key"
               class="rounded-lg p-3" :class="field.bgColor">
            <p class="font-semibold text-sm mb-2">{{ field.icon }} {{ field.label }}</p>
            <ul class="space-y-1">
              <li v-for="item in (doc.content.structuredData?.[field.key] ?? doc.content[field.key])"
                  :key="item" class="text-xs text-gray-700 flex gap-1">
                <span>•</span> {{ item }}
              </li>
            </ul>
          </div>
        </div>

        <div class="flex gap-2 mt-3">
          <button @click="editDocument(doc)" class="btn-secondary text-sm">✏️ Bearbeiten</button>
          <button @click="deleteDocument_(doc._id)" class="btn-secondary text-sm">🗑 Löschen</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLogbookEntry } from '../../composables/useLogbookEntry.js'
import { saveDocument, loadDocuments, deleteDocument, updateDocument }
  from '@/services/docpouchService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'

const route = useRoute()
useLogbookEntry()
const { type, subType } = DOC_TYPES.PESTEL

const pestelFields = [
  { key: 'political',     label: 'Political',     icon: '🏛️', placeholder: 'z.B. DSGVO-Anforderungen',       bgColor: 'bg-blue-50' },
  { key: 'economic',      label: 'Economic',      icon: '💰', placeholder: 'z.B. Wachsender Markt',          bgColor: 'bg-green-50' },
  { key: 'social',        label: 'Social',        icon: '👥', placeholder: 'z.B. Pet Humanisation Trend',    bgColor: 'bg-yellow-50' },
  { key: 'technological', label: 'Technological', icon: '💻', placeholder: 'z.B. KI-Bildanalyse ausgereift', bgColor: 'bg-purple-50' },
  { key: 'environmental', label: 'Environmental', icon: '🌿', placeholder: 'z.B. Batterie-Entsorgung',       bgColor: 'bg-emerald-50' },
  { key: 'legal',         label: 'Legal',         icon: '⚖️', placeholder: 'z.B. Produkthaftung Hardware',  bgColor: 'bg-orange-50' },
]

const showForm = ref(false)
const editingId = ref(null)
const documents = ref([])

const emptyForm = () => ({
  title: '',
  political: [],
  economic: [],
  social: [],
  technological: [],
  environmental: [],
  legal: []
})

const form = ref(emptyForm())

const toggleForm = () => {
  showForm.value = !showForm.value
  if (!showForm.value) {
    form.value = emptyForm()
    editingId.value = null
  }
}

const addItem = (key) => form.value[key].push('')
const removeItem = (key, idx) => form.value[key].splice(idx, 1)

const saveDocument_ = async () => {
  try {
    const content = {
      structureID: null,
      structuredData: { ...form.value }
    }
    if (editingId.value) {
      await updateDocument(editingId.value, { title: form.value.title, content })
      editingId.value = null
    } else {
      await saveDocument(form.value.title, type, subType, content)
    }
    form.value = emptyForm()
    showForm.value = false
    await loadAll()
  } catch (e) {
    alert('❌ Fehler: ' + e.message)
  }
}

const editDocument = (doc) => {
  const data = doc.content.structuredData ?? doc.content
  form.value = JSON.parse(JSON.stringify(data))
  editingId.value = doc._id
  showForm.value = true
  window.scrollTo(0, 0)
}

const deleteDocument_ = async (id) => {
  await deleteDocument(id)
  await loadAll()
}

const loadAll = async () => {
  documents.value = await loadDocuments(type, subType)
}

onMounted(async () => {
  await loadAll()
  // Wenn ?docId=... übergeben wurde (z.B. von DocPouch), dieses Dokument direkt öffnen
  if (route.query.docId) {
    const target = documents.value.find(d => d._id === route.query.docId)
    if (target) editDocument(target)
  }
})
</script>

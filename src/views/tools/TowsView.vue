<template>
  <div class="pt-6 pb-6 space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">TOWS-Strategien</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neue TOWS-Analyse erstellen' }}</h3>

      <!-- Titel -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Titel</label>
        <input v-model="form.title" class="form-input col-span-2" placeholder="z.B. PawCam TOWS Strategy Matrix" />
      </div>

      <!-- Die vier TOWS-Felder -->
      <div v-for="field in towsFields" :key="field.key">
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">{{ field.icon }} {{ field.label }}</label>
          <button @click="addItem(field.key)" class="btn-secondary text-sm">+ Strategie</button>
        </div>
        <div v-for="(item, idx) in form[field.key]" :key="idx"
             class="flex gap-2 items-start mb-2">
          <textarea v-model="form[field.key][idx]" class="form-input"
                    rows="2" :placeholder="field.placeholder" />
          <button @click="removeItem(field.key, idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm mt-1">✕</button>
        </div>
        <p v-if="form[field.key].length === 0" class="text-sm text-gray-400 italic">
          Noch keine Strategien.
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

        <!-- TOWS 2x2 Matrix -->
        <div class="grid grid-cols-2 gap-3">
          <div v-for="field in towsFields" :key="field.key"
               class="rounded-lg p-3" :class="field.bgColor">
            <p class="font-semibold text-sm mb-2">{{ field.icon }} {{ field.label }}</p>
            <p class="text-xs text-gray-500 mb-2 italic">{{ field.description }}</p>
            <ol class="space-y-1 list-decimal list-inside">
              <li v-for="item in (doc.content.structuredData?.[field.key] ?? doc.content[field.key])"
                  :key="item" class="text-xs text-gray-700">
                {{ item }}
              </li>
            </ol>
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
const { type, subType } = DOC_TYPES.TOWS

const towsFields = [
  {
    key: 'so_strategies',
    label: 'SO-Strategien',
    icon: '🚀',
    description: 'Stärken nutzen, um Chancen zu ergreifen',
    placeholder: 'z.B. Marktführerschaft durch KI-Vorteil ausbauen',
    bgColor: 'bg-green-50'
  },
  {
    key: 'st_strategies',
    label: 'ST-Strategien',
    icon: '🛡️',
    description: 'Stärken nutzen, um Risiken abzuwehren',
    placeholder: 'z.B. Markenvertrauen als Schutz vor Nachahmern',
    bgColor: 'bg-blue-50'
  },
  {
    key: 'wo_strategies',
    label: 'WO-Strategien',
    icon: '🔧',
    description: 'Schwächen abbauen, um Chancen zu nutzen',
    placeholder: 'z.B. Skalierung durch Franchise-Modell',
    bgColor: 'bg-yellow-50'
  },
  {
    key: 'wt_strategies',
    label: 'WT-Strategien',
    icon: '⚠️',
    description: 'Schwächen minimieren, Risiken vermeiden',
    placeholder: 'z.B. Datensicherheitsstandard als Schutz',
    bgColor: 'bg-red-50'
  }
]

const showForm = ref(false)
const editingId = ref(null)
const documents = ref([])

const emptyForm = () => ({
  title: 'PawCam TOWS Strategy Matrix',
  so_strategies: ['SO1: Use AI recognition strength (S) to capture the growing premium pet market (O) before large competitors enter', 'SO2: Leverage privacy-by-design (S) to market directly into the pet-humanisation trend (O) as \'the trustworthy pet cam\''],
  st_strategies: ['ST1: Use privacy-by-design strength (S) to pre-empt GDPR biometric-data risk (T) — turn compliance into a selling point', 'ST2: Use certified-partner network (S) to reduce hardware liability exposure (T) through contractual quality standards'],
  wo_strategies: ['WO1: Use growing market demand (O) to attract VC funding and reduce hardware cost (W) through scale'],
  wt_strategies: ['WT1: Diversify dog-sitter partner base (reduce W) to limit product-liability exposure per partner (T)']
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
    const content = { ...form.value }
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

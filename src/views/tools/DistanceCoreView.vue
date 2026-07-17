<template>
  <div class="pt-6 pb-6 space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">Distance-from-Core</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neue Analyse erstellen' }}</h3>

      <!-- Titel -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Titel</label>
        <input v-model="form.title" class="form-input col-span-2"
               placeholder="z.B. PawCam Distance-from-Core Analysis" />
      </div>

      <!-- Hinweis -->
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
        💡 Beschreibe jedes Feld mit drei Zonen: <strong>CORE</strong> (heute),
        <strong>ADJACENT</strong> (nah dran), <strong>DISTANT</strong> (weit entfernt).
      </div>

      <!-- Die 7 Dimensionsfelder -->
      <div v-for="field in coreFields" :key="field.key"
           class="grid grid-cols-3 gap-4 items-start">
        <label class="form-label pt-2">{{ field.icon }} {{ field.label }}</label>
        <textarea v-model="form[field.key]" class="form-input col-span-2" rows="3"
                  :placeholder="field.placeholder" />
      </div>

      <!-- Opportunities -->
      <div>
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">🎯 Opportunities</label>
          <button @click="addOpportunity" class="btn-secondary text-sm">+ Hinzufügen</button>
        </div>
        <div v-for="(opp, idx) in form.opportunities" :key="idx"
             class="flex gap-2 items-center mb-2">
          <input v-model="form.opportunities[idx]" class="form-input"
                 placeholder="z.B. Partner with top 10 dog-sitting facilities" />
          <button @click="removeOpportunity(idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form.opportunities.length === 0" class="text-sm text-gray-400 italic">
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

        <!-- Dimensionen als Tabelle -->
        <div class="overflow-x-auto mb-3">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th class="text-left p-2 bg-gray-100 border border-gray-200 w-40">Dimension</th>
                <th class="p-2 bg-green-100 border border-gray-200 text-center">🟢 CORE</th>
                <th class="p-2 bg-yellow-100 border border-gray-200 text-center">🟡 ADJACENT</th>
                <th class="p-2 bg-red-100 border border-gray-200 text-center">🔴 DISTANT</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="field in coreFields" :key="field.key">
                <td class="p-2 border border-gray-200 font-medium bg-gray-50">
                  {{ field.icon }} {{ field.label }}
                </td>
                <td v-for="zone in parseZones(getField(doc, field.key))" :key="zone.label"
                    class="p-2 border border-gray-200 text-xs align-top">
                  {{ zone.text }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Opportunities -->
        <div v-if="getOpportunities(doc).length > 0" class="bg-blue-50 rounded-lg p-3">
          <p class="font-semibold text-sm mb-2">🎯 Opportunities</p>
          <ul class="space-y-1">
            <li v-for="opp in getOpportunities(doc)" :key="opp"
                class="text-xs text-gray-700 flex gap-1">
              <span>•</span> {{ opp }}
            </li>
          </ul>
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
const { type, subType } = DOC_TYPES.DISTANCE_CORE

const coreFields = [
  { key: 'customerSegments',    label: 'Customer Segments',    icon: '👥', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'products',            label: 'Products',             icon: '📦', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'geographies',         label: 'Geographies',          icon: '🌍', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'capabilities',        label: 'Capabilities',         icon: '⚙️', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'verticalIntegration', label: 'Vertical Integration', icon: '🏗️', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'channels',            label: 'Channels',             icon: '📡', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
  { key: 'needs',               label: 'Needs',                icon: '💡', placeholder: 'CORE: ... ADJACENT: ... DISTANT: ...' },
]

const showForm = ref(false)
const editingId = ref(null)
const documents = ref([])

const emptyForm = () => ({
  title: 'PawCam Distance-from-Core Analysis',
  customerSegments: 'CORE: Zurich urban dog owners aged 30-50, dual income, premium lifestyle. ADJACENT: Cat owners at pet hotels. DISTANT: Rural dog owners, commercial kennels.',
  products: 'CORE: Smart collar + AI live stream for dog-sitting. ADJACENT: Activity tracker + health monitoring collar. DISTANT: General IoT pet products without care integration.',
  geographies: 'CORE: Zurich city (Kreis 1-6). ADJACENT: Swiss metropolitan areas (Geneva, Basel, Bern). DISTANT: DACH region, international expansion.',
  capabilities: 'CORE: AI dog recognition, IoT collar hardware, live video streaming. ADJACENT: Biometric health sensing, veterinary data integration. DISTANT: General AI surveillance technology.',
  verticalIntegration: 'CORE: Software platform + hardware design + partner network. ADJACENT: Own dog-sitting facilities. DISTANT: Full vertical integration with own collar manufacturing.',
  channels: 'CORE: Direct digital (app, website), dog-sitter partner referrals. ADJACENT: Pet insurance partnerships. DISTANT: Retail hardware distribution.',
  needs: '',
  opportunities: []
})

const form = ref(emptyForm())

const toggleForm = () => {
  showForm.value = !showForm.value
  if (!showForm.value) {
    form.value = emptyForm()
    editingId.value = null
  }
}

const addOpportunity = () => form.value.opportunities.push('')
const removeOpportunity = (idx) => form.value.opportunities.splice(idx, 1)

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

// Hilfsfunktionen für die Ansicht
const getField = (doc, key) => {
  return doc.content.structuredData?.[key] ?? doc.content[key] ?? ''
}
const getOpportunities = (doc) => {
  return doc.content.structuredData?.opportunities ?? doc.content.opportunities ?? []
}

// Text nach CORE/ADJACENT/DISTANT aufteilen für die Tabelle
const parseZones = (text) => {
  const zones = [
    { label: 'CORE',     text: '' },
    { label: 'ADJACENT', text: '' },
    { label: 'DISTANT',  text: '' },
  ]
  if (!text) return zones

  const coreIdx     = text.indexOf('CORE:')
  const adjIdx      = text.indexOf('ADJACENT:')
  const distantIdx  = text.indexOf('DISTANT:')

  if (coreIdx !== -1)
    zones[0].text = text.slice(coreIdx + 5, adjIdx !== -1 ? adjIdx : undefined).trim()
  if (adjIdx !== -1)
    zones[1].text = text.slice(adjIdx + 9, distantIdx !== -1 ? distantIdx : undefined).trim()
  if (distantIdx !== -1)
    zones[2].text = text.slice(distantIdx + 8).trim()

  // Fallback: kein Schema vorhanden → ganzer Text in CORE-Spalte
  if (coreIdx === -1 && adjIdx === -1 && distantIdx === -1)
    zones[0].text = text

  return zones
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

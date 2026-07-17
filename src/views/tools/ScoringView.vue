<template>
  <div class="pt-6 pb-6 space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">Scoring-Modell</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neues Scoring-Modell erstellen' }}</h3>

      <!-- Titel -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Titel</label>
        <input v-model="form.title" class="form-input col-span-2" placeholder="z.B. Beachhead Market Scoring" />
      </div>

      <!-- Alternativen -->
      <div>
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">🏷️ Alternativen (Zeilen)</label>
          <button @click="addAlternative" class="btn-secondary text-sm">+ Alternative</button>
        </div>
        <div v-for="(alt, idx) in form.alternatives" :key="idx"
             class="flex gap-2 items-center mb-2">
          <input v-model="form.alternatives[idx]" class="form-input"
                 placeholder="z.B. Zurich premium dog-sitting" />
          <button @click="removeAlternative(idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form.alternatives.length === 0" class="text-sm text-gray-400 italic">Noch keine Alternativen.</p>
      </div>

      <!-- Kriterien -->
      <div>
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">📋 Kriterien (Spalten)</label>
          <button @click="addCriterion" class="btn-secondary text-sm">+ Kriterium</button>
        </div>
        <div v-for="(crit, idx) in form.criteria" :key="idx"
             class="flex gap-2 items-center mb-2">
          <input v-model="form.criteria[idx]" class="form-input"
                 placeholder="z.B. Willingness to pay" />
          <button @click="removeCriterion(idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form.criteria.length === 0" class="text-sm text-gray-400 italic">Noch keine Kriterien.</p>
      </div>

      <!-- Bewertungsmatrix -->
      <div v-if="form.alternatives.length > 0 && form.criteria.length > 0">
        <label class="form-label">🔢 Bewertung (1–10)</label>
        <div class="overflow-x-auto">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th class="text-left p-2 bg-gray-100 border border-gray-200">Alternative</th>
                <th v-for="crit in form.criteria" :key="crit"
                    class="p-2 bg-gray-100 border border-gray-200 text-center min-w-24">
                  {{ crit || '—' }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(alt, aIdx) in form.alternatives" :key="aIdx">
                <td class="p-2 border border-gray-200 font-medium bg-gray-50">
                  {{ alt || '—' }}
                </td>
                <td v-for="(crit, cIdx) in form.criteria" :key="cIdx"
                    class="p-2 border border-gray-200 text-center">
                  <input
                    type="number" min="1" max="10"
                    v-model.number="form.scoreMatrix[aIdx][cIdx]"
                    class="w-16 text-center border border-gray-300 rounded px-1 py-0.5"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="flex justify-end">
        <button @click="saveDocument_" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">💾 Speichern</button>
      </div>
    </div>

    <!-- Gespeicherte Dokumente -->
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Gespeicherte Modelle</h3>

      <div v-if="documents.length === 0" class="text-gray-500 text-center py-4">
        Noch keine Dokumente vorhanden.
      </div>

      <div v-for="doc in documents" :key="doc._id"
           class="border border-gray-200 rounded-lg p-4 mb-3">

        <h4 class="font-bold text-gray-800 mb-3">
          {{ doc.content.structuredData?.title ?? doc.content.title }}
        </h4>

        <!-- Matrix-Ansicht -->
        <div class="overflow-x-auto">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th class="text-left p-2 bg-gray-100 border border-gray-200">Alternative</th>
                <th v-for="crit in (doc.content.structuredData?.criteria ?? doc.content.criteria)"
                    :key="crit"
                    class="p-2 bg-gray-100 border border-gray-200 text-center">
                  {{ crit }}
                </th>
                <th class="p-2 bg-blue-100 border border-gray-200 text-center font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(alt, aIdx) in (doc.content.structuredData?.alternatives ?? doc.content.alternatives)"
                  :key="alt">
                <td class="p-2 border border-gray-200 font-medium bg-gray-50">{{ alt }}</td>
                <td v-for="(score, cIdx) in parseScoreRow(doc, aIdx)"
                    :key="cIdx"
                    class="p-2 border border-gray-200 text-center"
                    :class="scoreColor(score)">
                  {{ score }}
                </td>
                <td class="p-2 border border-gray-200 text-center font-bold bg-blue-50">
                  {{ rowTotal(doc, aIdx) }}
                </td>
              </tr>
            </tbody>
          </table>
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
import { ref, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLogbookEntry } from '../../composables/useLogbookEntry.js'
import { saveDocument, loadDocuments, deleteDocument, updateDocument }
  from '@/services/docpouchService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'

const route = useRoute()
useLogbookEntry()
const { type, subType } = DOC_TYPES.SCORING

const showForm = ref(false)
const editingId = ref(null)
const documents = ref([])

const emptyForm = () => ({
  title: 'PawCam Strategy Prioritisation Scoring',
  alternatives: [
    'SO1: Capture premium market via AI strength before competitors',
    'SO2: Market privacy-by-design into pet-humanisation trend',
    'ST1: Turn GDPR compliance into a selling point',
    'WO1: Attract VC funding to scale down hardware cost'
  ],
  criteria: [
    'Erwarteter Umsatzeffekt',
    'Umsetzbarkeit in 6 Monaten',
    'Wettbewerbsvorteil-Dauer',
    'Risiko (invertiert: hoch = wenig Risiko)'
  ],
  scoreMatrix: [[9,7,8,7],[8,8,9,9],[6,9,7,8],[7,5,6,5]]
})

const form = ref(emptyForm())

// Wenn Alternativen oder Kriterien sich ändern, Matrix anpassen
watch([() => form.value.alternatives.length, () => form.value.criteria.length], () => {
  const aLen = form.value.alternatives.length
  const cLen = form.value.criteria.length
  // Zeilen anpassen
  while (form.value.scoreMatrix.length < aLen) form.value.scoreMatrix.push([])
  form.value.scoreMatrix.length = aLen
  // Spalten anpassen
  for (let i = 0; i < aLen; i++) {
    while (form.value.scoreMatrix[i].length < cLen) form.value.scoreMatrix[i].push(5)
    form.value.scoreMatrix[i].length = cLen
  }
})

const toggleForm = () => {
  showForm.value = !showForm.value
  if (!showForm.value) {
    form.value = emptyForm()
    editingId.value = null
  }
}

const addAlternative = () => {
  form.value.alternatives.push('')
  form.value.scoreMatrix.push(new Array(form.value.criteria.length).fill(5))
}
const removeAlternative = (idx) => {
  form.value.alternatives.splice(idx, 1)
  form.value.scoreMatrix.splice(idx, 1)
}
const addCriterion = () => {
  form.value.criteria.push('')
  form.value.scoreMatrix.forEach(row => row.push(5))
}
const removeCriterion = (idx) => {
  form.value.criteria.splice(idx, 1)
  form.value.scoreMatrix.forEach(row => row.splice(idx, 1))
}

// Scores als komma-getrennte Strings speichern (passt zum bestehenden DocPouch-Format)
const saveDocument_ = async () => {
  try {
    const scores = form.value.scoreMatrix.map(row => row.join(','))
    const content = {
      title: form.value.title,
      alternatives: form.value.alternatives,
      criteria: form.value.criteria,
      scores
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

// Beim Bearbeiten: komma-getrennte Strings zurück in Matrix umwandeln
const editDocument = (doc) => {
  const data = doc.content.structuredData ?? doc.content
  const parsed = JSON.parse(JSON.stringify(data))
  form.value = {
    title: parsed.title,
    alternatives: parsed.alternatives,
    criteria: parsed.criteria,
    scoreMatrix: parsed.scores.map(row => row.split(',').map(Number))
  }
  editingId.value = doc._id
  showForm.value = true
  window.scrollTo(0, 0)
}

// Hilfsfunktionen für Ansicht
const parseScoreRow = (doc, aIdx) => {
  const scores = doc.content.structuredData?.scores ?? doc.content.scores
  if (!scores || !scores[aIdx]) return []
  return scores[aIdx].split(',').map(Number)
}
const rowTotal = (doc, aIdx) => {
  return parseScoreRow(doc, aIdx).reduce((sum, v) => sum + v, 0)
}
const scoreColor = (score) => {
  if (score >= 8) return 'bg-green-100 text-green-800'
  if (score >= 6) return 'bg-yellow-50'
  return 'bg-red-50 text-red-700'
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

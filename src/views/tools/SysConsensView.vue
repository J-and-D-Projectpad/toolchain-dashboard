<template>
  <div class="pt-6 pb-6 space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">Systemischer Konsens</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neue Konsens-Runde erstellen' }}</h3>

      <!-- Titel -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Titel</label>
        <input v-model="form.title" class="form-input col-span-2"
               placeholder="z.B. PawCam Pricing Model" />
      </div>

      <!-- Frage -->
      <div class="grid grid-cols-3 gap-4 items-start">
        <label class="form-label pt-2">❓ Frage</label>
        <textarea v-model="form.question" class="form-input col-span-2" rows="2"
                  placeholder="z.B. Welches Preismodell sollen wir verwenden?" />
      </div>

      <!-- Optionen -->
      <div>
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">🔵 Optionen</label>
          <button @click="addOption" class="btn-secondary text-sm">+ Option</button>
        </div>
        <div v-for="(opt, idx) in form.options" :key="idx"
             class="flex gap-2 items-center mb-2">
          <span class="text-xs font-bold text-gray-400 w-6">{{ idx + 1 }}.</span>
          <input v-model="form.options[idx]" class="form-input"
                 placeholder="z.B. Abo-Modell CHF 29/Monat" />
          <button @click="removeOption(idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form.options.length === 0" class="text-sm text-gray-400 italic">Noch keine Optionen.</p>
      </div>

      <!-- Teilnehmer -->
      <div>
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">👤 Teilnehmer</label>
          <button @click="addParticipant" class="btn-secondary text-sm">+ Teilnehmer</button>
        </div>
        <div v-for="(p, idx) in form.participants" :key="idx"
             class="flex gap-2 items-center mb-2">
          <input v-model="form.participants[idx]" class="form-input"
                 placeholder="z.B. CEO / Founder" />
          <button @click="removeParticipant(idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
        </div>
        <p v-if="form.participants.length === 0" class="text-sm text-gray-400 italic">Noch keine Teilnehmer.</p>
      </div>

      <!-- Widerstandswerte (Voting-Matrix) -->
      <div v-if="form.participants.length > 0 && form.options.length > 0">
        <label class="form-label">🔢 Widerstand pro Option (0 = kein Widerstand, 10 = totaler Widerstand)</label>
        <div class="overflow-x-auto mt-2">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th class="text-left p-2 bg-gray-100 border border-gray-200">Teilnehmer</th>
                <th v-for="(opt, oIdx) in form.options" :key="oIdx"
                    class="p-2 bg-gray-100 border border-gray-200 text-center min-w-28">
                  Option {{ oIdx + 1 }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, pIdx) in form.participants" :key="pIdx">
                <td class="p-2 border border-gray-200 font-medium bg-gray-50">{{ p || '—' }}</td>
                <td v-for="(opt, oIdx) in form.options" :key="oIdx"
                    class="p-2 border border-gray-200 text-center">
                  <input
                    type="number" min="0" max="10"
                    v-model.number="form.voteMatrix[pIdx][oIdx]"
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
      <h3 class="text-lg font-semibold mb-4">Gespeicherte Konsens-Runden</h3>

      <div v-if="documents.length === 0" class="text-gray-500 text-center py-4">
        Noch keine Dokumente vorhanden.
      </div>

      <div v-for="doc in documents" :key="doc._id"
           class="border border-gray-200 rounded-lg p-4 mb-3">

        <h4 class="font-bold text-gray-800 mb-1">
          {{ doc.content.structuredData?.title ?? doc.content.title }}
        </h4>
        <p class="text-sm text-gray-600 mb-3 italic">
          {{ doc.content.structuredData?.question ?? doc.content.question }}
        </p>

        <!-- Widerstandstabelle -->
        <div class="overflow-x-auto mb-3">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th class="text-left p-2 bg-gray-100 border border-gray-200">Teilnehmer</th>
                <th v-for="(opt, oIdx) in getOptions(doc)" :key="oIdx"
                    class="p-2 bg-gray-100 border border-gray-200 text-center">
                  Option {{ oIdx + 1 }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, pIdx) in getParticipants(doc)" :key="pIdx">
                <td class="p-2 border border-gray-200 font-medium bg-gray-50">{{ p }}</td>
                <td v-for="(score, oIdx) in parseVoteRow(doc, pIdx)" :key="oIdx"
                    class="p-2 border border-gray-200 text-center"
                    :class="resistanceColor(score)">
                  {{ score }}
                </td>
              </tr>
              <!-- Gesamtwiderstand pro Option -->
              <tr class="font-bold">
                <td class="p-2 border border-gray-200 bg-gray-100">∑ Widerstand</td>
                <td v-for="(total, oIdx) in optionTotals(doc)" :key="oIdx"
                    class="p-2 border border-gray-200 text-center"
                    :class="resistanceColor(total / getParticipants(doc).length)">
                  {{ total }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Optionen-Legende -->
        <div class="bg-gray-50 rounded-lg p-3 mb-3">
          <p class="font-semibold text-sm mb-2">Optionen</p>
          <ol class="space-y-1 list-decimal list-inside">
            <li v-for="opt in getOptions(doc)" :key="opt"
                class="text-xs text-gray-700">{{ opt }}</li>
          </ol>
        </div>

        <!-- Empfehlung: Option mit geringstem Widerstand -->
        <div class="bg-green-50 border border-green-200 rounded-lg p-3">
          <p class="text-sm font-semibold text-green-800">
            ✅ Konsens-Empfehlung: Option {{ bestOption(doc) + 1 }}
          </p>
          <p class="text-xs text-green-700 mt-1">
            {{ getOptions(doc)[bestOption(doc)] }}
          </p>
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
const { type, subType } = DOC_TYPES.SYS_CONSENS

const showForm = ref(false)
const editingId = ref(null)
const documents = ref([])

const emptyForm = () => ({
  title: 'PawCam Strategy Decision – Systemic Consensus',
  question: 'Welche der zwei bestbewerteten Strategien (aus Scoring) setzen wir als Erstes um?',
  options: [
    'SO2: Privacy-by-design als Verkaufsargument im Pet-Humanisation-Trend positionieren',
    'SO1: Premium-Markt mit KI-Stärke besetzen, bevor Konkurrenz eintritt'
  ],
  participants: ['CEO', 'Head of Product', 'Head of Marketing', 'Head of Legal'],
  voteMatrix: [[1,3],[2,2],[0,4],[1,2]]
})

const form = ref(emptyForm())

// Matrix automatisch anpassen wenn Teilnehmer/Optionen sich ändern
watch([() => form.value.participants.length, () => form.value.options.length], () => {
  const pLen = form.value.participants.length
  const oLen = form.value.options.length
  while (form.value.voteMatrix.length < pLen) form.value.voteMatrix.push([])
  form.value.voteMatrix.length = pLen
  for (let i = 0; i < pLen; i++) {
    while (form.value.voteMatrix[i].length < oLen) form.value.voteMatrix[i].push(0)
    form.value.voteMatrix[i].length = oLen
  }
})

const toggleForm = () => {
  showForm.value = !showForm.value
  if (!showForm.value) {
    form.value = emptyForm()
    editingId.value = null
  }
}

const addOption = () => {
  form.value.options.push('')
  form.value.voteMatrix.forEach(row => row.push(0))
}
const removeOption = (idx) => {
  form.value.options.splice(idx, 1)
  form.value.voteMatrix.forEach(row => row.splice(idx, 1))
}
const addParticipant = () => {
  form.value.participants.push('')
  form.value.voteMatrix.push(new Array(form.value.options.length).fill(0))
}
const removeParticipant = (idx) => {
  form.value.participants.splice(idx, 1)
  form.value.voteMatrix.splice(idx, 1)
}

// Speichern: Matrix als komma-getrennte Strings (wie SysConsens-Beispieldaten)
const saveDocument_ = async () => {
  try {
    const votes = form.value.voteMatrix.map(row => row.join(','))
    const content = {
      title: form.value.title,
      question: form.value.question,
      options: form.value.options,
      participants: form.value.participants,
      votes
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

// Bearbeiten: Strings zurück in Matrix umwandeln
const editDocument = (doc) => {
  const data = doc.content.structuredData ?? doc.content
  const parsed = JSON.parse(JSON.stringify(data))
  form.value = {
    title: parsed.title,
    question: parsed.question,
    options: parsed.options,
    participants: parsed.participants,
    voteMatrix: parsed.votes.map(row => row.split(',').map(Number))
  }
  editingId.value = doc._id
  showForm.value = true
  window.scrollTo(0, 0)
}

// Hilfsfunktionen für Ansicht
const getOptions = (doc) => doc.content.structuredData?.options ?? doc.content.options ?? []
const getParticipants = (doc) => doc.content.structuredData?.participants ?? doc.content.participants ?? []

const parseVoteRow = (doc, pIdx) => {
  const votes = doc.content.structuredData?.votes ?? doc.content.votes
  if (!votes || !votes[pIdx]) return []
  return votes[pIdx].split(',').map(Number)
}

// Summe des Widerstands pro Option
const optionTotals = (doc) => {
  const opts = getOptions(doc)
  const parts = getParticipants(doc)
  return opts.map((_, oIdx) =>
    parts.reduce((sum, _, pIdx) => sum + (parseVoteRow(doc, pIdx)[oIdx] ?? 0), 0)
  )
}

// Option mit geringstem Gesamtwiderstand = Konsens-Empfehlung
const bestOption = (doc) => {
  const totals = optionTotals(doc)
  return totals.indexOf(Math.min(...totals))
}

// Farbe nach Widerstandsstärke
const resistanceColor = (score) => {
  if (score <= 2) return 'bg-green-100 text-green-800'
  if (score <= 5) return 'bg-yellow-50'
  return 'bg-red-100 text-red-800'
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

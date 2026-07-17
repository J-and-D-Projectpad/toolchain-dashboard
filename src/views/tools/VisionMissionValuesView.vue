<template>
  <div class="pt-6 pb-6 space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">Vision, Mission & Values</h2>
      <button @click="toggleForm" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">
        {{ showForm ? '✕ Abbrechen' : '+ Neu' }}
      </button>
    </div>

    <!-- Formular -->
    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">{{ editingId ? 'Dokument bearbeiten' : 'Neues Dokument erstellen' }}</h3>

      <!-- Unternehmen -->
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Unternehmen</label>
        <input v-model="form.company" class="form-input col-span-2" placeholder="PawCam Ltd" />
      </div>

      <!-- Vision -->
      <div class="grid grid-cols-3 gap-4 items-start">
        <label class="form-label pt-2">Vision</label>
        <textarea v-model="form.vision" class="form-input col-span-2" rows="3"
                  placeholder="A world where..." />
      </div>

      <!-- Mission -->
      <div class="grid grid-cols-3 gap-4 items-start">
        <label class="form-label pt-2">Mission</label>
        <textarea v-model="form.mission" class="form-input col-span-2" rows="3"
                  placeholder="We connect..." />
      </div>

      <!-- Values -->
      <div>
        <div class="flex justify-between items-center mb-3">
          <label class="form-label">Corporate Values</label>
          <button @click="addIssue" class="btn-secondary text-sm">+ Value Issue</button>
        </div>

        <!-- Value Issues -->
        <div v-for="(issue, iIdx) in form.values" :key="iIdx"
             class="border border-gray-200 rounded-xl p-4 mb-4 bg-gray-50">

          <!-- Issue -->
          <div class="flex gap-2 items-center mb-3">
            <span class="text-xs font-bold text-gray-400 uppercase w-16">Issue</span>
            <input v-model="issue.issue" class="form-input"
                   placeholder="z.B. Animal Welfare" />
            <button @click="removeIssue(iIdx)"
                    class="px-2 py-1 bg-red-500 text-white rounded text-sm">✕</button>
          </div>

          <!-- Goals -->
          <div v-for="(goal, gIdx) in issue.goals" :key="gIdx"
               class="ml-4 border border-gray-200 rounded-lg p-3 mb-3 bg-white">

            <div class="flex gap-2 items-center mb-2">
              <span class="text-xs font-bold text-gray-400 uppercase w-16">Goal</span>
              <input v-model="goal.goal" class="form-input"
                     placeholder="z.B. Ensure wellbeing of every dog" />
              <button @click="removeGoal(iIdx, gIdx)"
                      class="px-2 py-1 bg-red-400 text-white rounded text-sm">✕</button>
            </div>

            <!-- Activities -->
            <div v-for="(act, aIdx) in goal.activities" :key="aIdx"
                 class="ml-4 border border-gray-100 rounded-lg p-3 mb-2 bg-gray-50">

              <div class="flex gap-2 items-center mb-2">
                <span class="text-xs font-bold text-gray-400 uppercase w-16">Activity</span>
                <input v-model="act.activity" class="form-input"
                       placeholder="z.B. Daily welfare checks" />
                <button @click="removeActivity(iIdx, gIdx, aIdx)"
                        class="px-2 py-1 bg-red-300 text-white rounded text-sm">✕</button>
              </div>

              <!-- Norms -->
              <div v-for="(norm, nIdx) in act.norms" :key="nIdx"
                   class="ml-4 flex gap-2 items-center mb-1">
                <span class="text-xs font-bold text-gray-400 uppercase w-16">Norm</span>
                <input v-model="act.norms[nIdx]" class="form-input text-sm"
                       placeholder="z.B. 100% compliance by Q1 2025" />
                <button @click="removeNorm(iIdx, gIdx, aIdx, nIdx)"
                        class="px-2 py-1 bg-red-200 text-gray-600 rounded text-sm">✕</button>
              </div>
              <button @click="addNorm(iIdx, gIdx, aIdx)"
                      class="ml-20 text-xs text-blue-500 hover:underline mt-1">+ Norm</button>
            </div>

            <button @click="addActivity(iIdx, gIdx)"
                    class="ml-4 text-xs text-blue-500 hover:underline">+ Activity</button>
          </div>

          <button @click="addGoal(iIdx)"
                  class="ml-4 text-xs text-blue-500 hover:underline">+ Goal</button>
        </div>
      </div>

      <div class="flex justify-end">
        <button @click="saveDocument_" class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all">💾 Speichern</button>
      </div>
    </div>

    <!-- Gespeicherte Dokumente -->
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Gespeicherte Dokumente</h3>

      <div v-if="documents.length === 0" class="text-gray-500 text-center py-4">
        Noch keine Dokumente vorhanden.
      </div>

      <div v-for="doc in documents" :key="doc._id"
           class="border border-gray-200 rounded-lg p-4 mb-3">

        <div class="grid grid-cols-3 gap-2 text-sm">
          <span class="font-semibold text-gray-500">Unternehmen</span>
          <span class="col-span-2 font-bold">
            {{ doc.content.structuredData?.company ?? doc.content.company }}
          </span>

          <span class="font-semibold text-gray-500">Vision</span>
          <span class="col-span-2">
            {{ doc.content.structuredData?.vision ?? doc.content.vision }}
          </span>

          <span class="font-semibold text-gray-500">Mission</span>
          <span class="col-span-2">
            {{ doc.content.structuredData?.mission ?? doc.content.mission }}
          </span>

          <span class="font-semibold text-gray-500 pt-1">Values</span>
          <div class="col-span-2 space-y-4">
            <div v-for="v in (doc.content.structuredData?.values ?? doc.content.values)"
                 :key="v.issue" class="border border-gray-100 rounded-lg p-3">

              <!-- Issue -->
              <p class="font-bold text-gray-800 mb-2">🏷 {{ v.issue }}</p>

              <div v-for="g in v.goals" :key="g.goal" class="ml-3 mb-3">
                <!-- Goal -->
                <p class="font-semibold text-gray-700 mb-1">🎯 {{ g.goal }}</p>

                <div v-for="a in g.activities" :key="a.activity" class="ml-3 mb-2">
                  <!-- Activity -->
                  <p class="text-gray-600 mb-1">⚙️ {{ a.activity }}</p>

                  <!-- Norms -->
                  <ul class="ml-3 space-y-1">
                    <li v-for="n in a.norms" :key="n"
                        class="text-xs text-gray-500 flex items-start gap-1">
                      <span>📏</span> {{ n }}
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-2 mt-3">
          <button @click="editDocument(doc)" class="btn-secondary text-sm">✏️ Bearbeiten</button>
          <button @click="deleteDocument(doc._id)" class="btn-secondary text-sm">🗑 Löschen</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLogbookEntry } from '../../composables/useLogbookEntry.js'
import { saveDocument, loadDocuments, deleteDocument as del, updateDocument }
  from '@/services/docpouchService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'

const route = useRoute()
useLogbookEntry()
const { type, subType } = DOC_TYPES.VISION_MISSION_VALUES
const showForm = ref(false)
const editingId = ref(null)

const emptyForm = () => ({
  company: 'PawCam Ltd',
  vision: 'A world where every dog owner can feel present — even when they\'re away.',
  mission: 'PawCam connects dog owners with their pets through AI-powered live streaming and smart collar technology, delivered through certified dog-sitting facilities.',
  values: [
    {
      issue: 'Animal Welfare',
      goals: [
        {
          goal: 'Ensure physical and emotional wellbeing of every dog in care',
          activities: [
            { activity: 'Daily welfare checks by certified staff', norms: ['100% of dogs checked twice daily by end of Q1 2025', 'Zero welfare incidents reported per quarter'] },
            { activity: 'Maximum group size limits per dog-sitter', norms: ['Max. 6 dogs per sitter at all times', 'Compliance audited monthly'] }
          ]
        },
        {
          goal: 'Provide certified, professional care at every location',
          activities: [
            { activity: 'Annual certification programme for all partner dog-sitters', norms: ['100% of partners certified before onboarding', 'Re-certification every 12 months'] }
          ]
        }
      ]
    },
    {
      issue: 'Radical Transparency',
      goals: [
        {
          goal: 'Give owners real-time visibility into their dog\'s experience',
          activities: [
            { activity: 'AI-powered live stream available 24/7 via app', norms: ['99.5% uptime SLA per month', 'Max. 3 second stream latency at all times'] },
            { activity: 'Automatic activity report sent after every care session', norms: ['Report delivered within 1 hour of session end', 'Minimum 5 data points per report'] }
          ]
        }
      ]
    },
    {
      issue: 'Privacy by Design',
      goals: [
        {
          goal: 'Protect the privacy of all people captured on camera',
          activities: [
            { activity: 'Real-time AI anonymisation of all human faces before streaming', norms: ['100% of frames processed before delivery to owner', 'Annual GDPR compliance audit passed'] },
            { activity: 'No storage of identifiable human footage', norms: ['Raw footage deleted within 24 hours', 'Zero data breach incidents per year'] }
          ]
        }
      ]
    }
  ]
})

const form = ref(emptyForm())
const documents = ref([])

// Form togglen
const toggleForm = () => {
  showForm.value = !showForm.value
  if (!showForm.value) {
    form.value = emptyForm()
    editingId.value = null
  }
}

// Issue hinzufügen/entfernen
const addIssue = () => form.value.values.push({ issue: '', goals: [] })
const removeIssue = (iIdx) => form.value.values.splice(iIdx, 1)

// Goal hinzufügen/entfernen
const addGoal = (iIdx) => form.value.values[iIdx].goals.push({ goal: '', activities: [] })
const removeGoal = (iIdx, gIdx) => form.value.values[iIdx].goals.splice(gIdx, 1)

// Activity hinzufügen/entfernen
const addActivity = (iIdx, gIdx) =>
  form.value.values[iIdx].goals[gIdx].activities.push({ activity: '', norms: [] })
const removeActivity = (iIdx, gIdx, aIdx) =>
  form.value.values[iIdx].goals[gIdx].activities.splice(aIdx, 1)

// Norm hinzufügen/entfernen
const addNorm = (iIdx, gIdx, aIdx) =>
  form.value.values[iIdx].goals[gIdx].activities[aIdx].norms.push('')
const removeNorm = (iIdx, gIdx, aIdx, nIdx) =>
  form.value.values[iIdx].goals[gIdx].activities[aIdx].norms.splice(nIdx, 1)

// Speichern
const saveDocument_ = async () => {
  try {
    const content = { ...form.value }
    if (editingId.value) {
      await updateDocument(editingId.value, { title: form.value.company, content })
      editingId.value = null
    } else {
      await saveDocument(form.value.company, type, subType, content)
    }
    form.value = emptyForm()
    showForm.value = false
    await loadAll()
  } catch (e) {
    alert('❌ Fehler: ' + e.message)
  }
}

// Bearbeiten
const editDocument = (doc) => {
  const data = doc.content.structuredData ?? doc.content
  form.value = JSON.parse(JSON.stringify(data))
  editingId.value = doc._id
  showForm.value = true
  window.scrollTo(0, 0)
}

// Löschen
const deleteDocument = async (id) => {
  await del(id)
  await loadAll()
}

// Laden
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

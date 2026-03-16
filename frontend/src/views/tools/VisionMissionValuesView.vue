<template>
  <div class="space-y-6">
    <h2 class="text-2xl font-bold text-gray-900">Vision, Mission & Values</h2>

    <!-- Formular -->
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Neues Dokument erstellen</h3>

      <div class="space-y-4">
        <div>
          <label class="form-label">Unternehmen</label>
          <input v-model="form.company" class="form-input" placeholder="Muster AG" />
        </div>

        <div>
          <label class="form-label">Vision</label>
          <textarea v-model="form.vision" class="form-input" rows="3"
                    placeholder="Wir gestalten die digitale Zukunft..." />
        </div>

        <div>
          <label class="form-label">Mission</label>
          <textarea v-model="form.mission" class="form-input" rows="3"
                    placeholder="Wir entwickeln einfache Tools..." />
        </div>

        <div>
          <label class="form-label">Values</label>
          <div v-for="(value, index) in form.values" :key="index"
               class="flex gap-2 mb-2">
            <input v-model="form.values[index]" class="form-input"
                   placeholder="z.B. Innovation" />
            <button @click="removeValue(index)"
                    class="px-3 py-2 bg-red-500 text-white rounded-lg">✕</button>
          </div>
          <button @click="addValue" class="btn-secondary mt-2">+ Value hinzufügen</button>
        </div>

        <button @click="saveDocument_" class="btn-primary w-full">
          💾 Speichern
        </button>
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
        <h4 class="font-semibold">{{ doc.content.structuredData.company }}</h4>
        <p class="text-sm text-gray-600 mt-1">
          <strong>Vision:</strong> {{ doc.content.structuredData.vision }}
        </p>
        <p class="text-sm text-gray-600 mt-1">
          <strong>Mission:</strong> {{ doc.content.structuredData.mission }}
        </p>
        <div class="flex gap-2 mt-2 flex-wrap">
          <span v-for="v in doc.content.structuredData.values" :key="v"
                class="badge badge-primary">{{ v }}</span>
        </div>
        <button @click="deleteDocument(doc._id)"
                class="btn-secondary mt-3 text-sm">🗑 Löschen</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { saveDocument, loadDocuments, deleteDocument as del }
  from '@/services/docpouchService.js'
import { DOC_TYPES, STRUCTURE_IDS } from '@/services/setupDocPouch.js'

const { type, subType } = DOC_TYPES.VISION_MISSION_VALUES

// Formular
const form = ref({
  company: '',
  vision: '',
  mission: '',
  values: ['']
})

// Geladene Dokumente
const documents = ref([])

// Values verwalten
const addValue = () => form.value.values.push('')
const removeValue = (index) => form.value.values.splice(index, 1)

// Dokument speichern
const saveDocument_ = async () => {
  try {
    const data = {
      structureID: STRUCTURE_IDS['VisionMissionValues'],
      structuredData: { ...form.value }
    }
    console.log('Structure ID:', STRUCTURE_IDS['VisionMissionValues'])
    console.log('Sende Daten:', JSON.stringify(data))
    await saveDocument(form.value.company, type, subType, data)
    form.value = { company: '', vision: '', mission: '', values: [''] }
    await loadAll()
    alert('✅ Dokument gespeichert!')
  } catch (e) {
    alert('❌ Fehler beim Speichern: ' + e.message)
  }
}

// Dokument löschen
const deleteDocument = async (id) => {
  await del(id)
  await loadAll()
}

// Alle Dokumente laden
const loadAll = async () => {
  documents.value = await loadDocuments(type, subType)
}

onMounted(async () => {
  // Minimal-Test
  try {
    const result = await saveDocument('Test', 1, 1, { test: 'hello' })
    console.log('✅ Minimal-Test erfolgreich:', result)
  } catch (e) {
    console.log('❌ Minimal-Test fehlgeschlagen:', e.message)
  }
  await loadAll()
})
</script>
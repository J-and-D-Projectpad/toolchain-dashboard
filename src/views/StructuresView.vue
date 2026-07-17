<template>
  <div class="flex gap-0" style="height: calc(100vh - 64px)">

    <!-- ══════════════════════════════════════════════════════════
         LINKE SPALTE: Strukturen + ihre Dokumente
    ═══════════════════════════════════════════════════════════════ -->
    <div class="w-72 bg-white border-r border-gray-200 flex flex-col">

      <!-- Header mit + Button -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide">Data Structures</h2>
        <button @click="openNew" title="Neue Struktur anlegen"
                class="w-7 h-7 bg-blue-600 text-white rounded-lg text-lg leading-none
                       hover:bg-blue-700 flex items-center justify-center">+</button>
      </div>

      <!-- Suchfilter -->
      <div class="px-4 py-2 border-b border-gray-100">
        <input v-model="filter" placeholder="Filter by structure name"
               class="form-input text-sm w-full" />
      </div>

      <!-- Struktur-Liste mit Dokumenten -->
      <div class="flex-1 overflow-y-auto">
        <div v-for="s in filteredStructures" :key="s._id">

          <!-- Struktur-Zeile -->
          <button @click="selectStructure(s)"
                  class="w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm
                         border-b border-gray-50 transition-colors"
                  :class="selected?._id === s._id
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'hover:bg-gray-50 text-gray-800'">
            <span class="text-blue-500 text-base flex-shrink-0">⊞</span>
            <span class="flex-1 truncate">{{ s.name }}</span>
          </button>

          <!-- Dokumente unter dieser Struktur (eingerückt) -->
          <div v-if="selected?._id === s._id">
            <div v-if="loadingDocs" class="px-8 py-2 text-xs text-gray-400 italic">
              Lade Dokumente...
            </div>
            <div v-else-if="documents.length === 0"
                 class="px-8 py-2 text-xs text-gray-400 italic">
              Keine Dokumente vorhanden.
            </div>
            <button v-for="doc in documents" :key="doc._id"
                    @click="selectDoc(doc)"
                    class="w-full flex items-center gap-2 px-8 py-1.5 text-left text-xs
                           transition-colors border-b border-gray-50"
                    :class="selectedDoc?._id === doc._id
                      ? 'bg-blue-100 text-blue-700 font-medium'
                      : 'hover:bg-gray-50 text-gray-600'">
              <span class="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0"></span>
              <span class="flex-1 truncate">{{ doc.title }}</span>
            </button>
          </div>

        </div>

        <p v-if="filteredStructures.length === 0"
           class="text-xs text-gray-400 italic px-4 py-4">
          Keine Strukturen gefunden.
        </p>
      </div>

      <!-- Admin: PawCam-Beispieldaten laden -->
      <div v-if="auth.isAdmin" class="border-t border-gray-200 px-4 py-3">
        <button @click="runSeed" :disabled="seeding"
                class="w-full px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg
                       hover:bg-emerald-700 transition-colors disabled:opacity-40">
          {{ seeding ? '⏳ Lädt…' : '🌱 PawCam-Beispieldaten laden' }}
        </button>
        <ul v-if="seedResults" class="mt-2 space-y-0.5">
          <li v-for="r in seedResults" :key="r.title" class="text-xs">
            <span>{{ r.success ? '✅' : r.reason === 'exists' ? '⏭️' : '❌' }}</span>
            <span class="text-gray-600 ml-1">{{ r.title }}</span>
            <span v-if="r.error" class="text-red-500 ml-1">– {{ r.error.message ?? r.error }}</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         RECHTE SPALTE: Detail / Edit
    ═══════════════════════════════════════════════════════════════ -->
    <div class="flex-1 p-6 overflow-y-auto bg-gray-50">

      <div v-if="!selected && !isCreating"
           class="flex items-center justify-center h-full text-gray-400 text-sm">
        ← Struktur auswählen oder mit + neu erstellen
      </div>

      <div v-else class="space-y-4 max-w-2xl">

        <!-- ── Kopfzeile: Titel + Buttons ────────────────────────── -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1">
            <input v-if="isEditing || isCreating"
                   v-model="editTitle"
                   class="form-input text-lg font-bold w-full"
                   placeholder="Name der Struktur" />
            <div v-else>
              <h2 class="text-xl font-bold text-gray-900">{{ selected?.name }}</h2>
              <p class="text-xs text-gray-400 font-mono mt-0.5">ID: {{ selected?._id }}</p>
            </div>
          </div>

          <div class="flex gap-2 flex-shrink-0 pt-1">
            <!-- Ansicht -->
            <template v-if="!isEditing && !isCreating && selected">
              <button @click="startEdit"
                      class="px-3 py-1.5 text-xs bg-yellow-50 text-yellow-700
                             border border-yellow-200 rounded-lg hover:bg-yellow-100">
                ✏️ Bearbeiten
              </button>
              <button @click="showDeleteConfirm = true"
                      class="px-3 py-1.5 text-xs bg-red-50 text-red-700
                             border border-red-200 rounded-lg hover:bg-red-100">
                🗑 Löschen
              </button>
            </template>
            <!-- Edit / Neu -->
            <template v-if="isEditing || isCreating">
              <button @click="save" :disabled="saving"
                      class="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg
                             hover:bg-blue-700 disabled:opacity-50">
                {{ saving ? '⏳ ...' : '💾 Speichern' }}
              </button>
              <button @click="cancelEdit"
                      class="px-3 py-1.5 text-xs bg-gray-100 text-gray-600
                             rounded-lg hover:bg-gray-200">
                ✕ Abbrechen
              </button>
            </template>
          </div>
        </div>

        <!-- Feedback -->
        <div v-if="message"
             :class="messageType === 'ok'
               ? 'bg-green-50 text-green-700 border-green-200'
               : 'bg-red-50 text-red-700 border-red-200'"
             class="text-sm px-4 py-2 rounded-lg border">
          {{ message }}
        </div>

        <!-- ── Dokument-Inhalt (wenn Dokument gewählt) ────────────── -->
        <div v-if="!isEditing && !isCreating && selectedDoc && selected"
             class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
          <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide">
            📄 {{ selectedDoc.title ?? selectedDoc.name }}
          </h3>
          <div class="border border-gray-200 rounded-lg overflow-hidden">
            <table class="w-full text-sm">
              <thead class="bg-gray-50">
              <tr>
                <th class="text-left px-4 py-2 text-xs font-semibold text-gray-500 w-1/3">Feld</th>
                <th class="text-left px-4 py-2 text-xs font-semibold text-gray-500">Wert</th>
              </tr>
              </thead>
              <tbody>
              <tr v-for="field in selected.fields" :key="field.name"
                  class="border-t border-gray-100">
                <td class="px-4 py-2 font-medium text-gray-700 align-top">
                  {{ field.name }}
                  <span class="ml-1 text-xs font-normal" :class="typeColor(field.type)">
                      {{ field.type }}<span v-if="field.items"> ({{ field.items }})</span>
                    </span>
                </td>
                <td class="px-4 py-2 text-gray-600 align-top">
                    <span v-if="Array.isArray(docContent[field.name])">
                      <span v-for="(item, i) in docContent[field.name]" :key="i"
                            class="inline-block bg-gray-100 rounded px-2 py-0.5 mr-1 mb-1 text-xs">
                        {{ item }}
                      </span>
                    </span>
                  <span v-else>{{ docContent[field.name] ?? '—' }}</span>
                </td>
              </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ── Felder: Ansicht ───────────────────────────────────── -->
        <div v-if="!isEditing && !isCreating && selected"
             class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
          <div class="flex items-center">
            <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide">
              Structure Hierarchy
            </h3>
            <div class="flex gap-3 text-xs ml-auto">
              <span class="text-green-600 font-medium">String</span>
              <span class="text-blue-600 font-medium">Number</span>
              <span class="text-purple-600 font-medium">Boolean</span>
              <span class="text-orange-500 font-medium">Array</span>
            </div>
          </div>
          <div class="divide-y divide-gray-100">
            <div v-for="field in selected.fields" :key="field.name"
                 class="flex items-center justify-between py-3 px-2">
              <div class="flex items-center gap-2">
                <span class="text-gray-300 text-xs">▼</span>
                <span class="text-sm text-gray-800">{{ field.name }}</span>
                <span v-if="field.items" class="text-xs text-gray-400">({{ field.items }})</span>
              </div>
              <span class="text-xs px-2 py-0.5 rounded font-mono" :class="typeBadge(field.type)">
                {{ field.type }}
              </span>
            </div>
          </div>
        </div>

        <!-- ── Felder: Bearbeiten / Neu ──────────────────────────── -->
        <div v-if="isEditing || isCreating"
             class="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide">
              Structure Fields
            </h3>
            <button @click="addField"
                    class="px-3 py-1 text-xs bg-blue-50 text-blue-700
                           border border-blue-200 rounded-lg hover:bg-blue-100">
              + Feld hinzufügen
            </button>
          </div>

          <div v-for="(field, index) in editFields" :key="index"
               class="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
            <input v-model="field.name" placeholder="Feldname"
                   class="form-input text-sm flex-1" />
            <select v-model="field.type" class="form-input text-sm w-32">
              <option value="string">string</option>
              <option value="number">number</option>
              <option value="boolean">boolean</option>
              <option value="array">array</option>
              <option value="structure">structure</option>
            </select>
            <input v-if="field.type === 'array' || field.type === 'structure'"
                   v-model="field.items" placeholder="z.B. string"
                   class="form-input text-sm w-28" />
            <div v-else class="w-28 flex-shrink-0"></div>
            <button @click="removeField(index)"
                    class="text-red-400 hover:text-red-600 text-lg px-1 leading-none">✕</button>
          </div>

          <p v-if="editFields.length === 0"
             class="text-sm text-gray-400 italic text-center py-2">
            Noch keine Felder – klicke auf "+ Feld hinzufügen"
          </p>
        </div>

      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         Löschen-Bestätigung (Modal)
    ═══════════════════════════════════════════════════════════════ -->
    <div v-if="showDeleteConfirm"
         class="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-xl p-6 w-80 space-y-4">
        <h3 class="font-bold text-gray-900">Struktur löschen?</h3>
        <p class="text-sm text-gray-600">
          <strong>{{ selected?.name }}</strong> wird dauerhaft aus DocPouch gelöscht.
        </p>
        <div class="flex gap-3 justify-end">
          <button @click="showDeleteConfirm = false"
                  class="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">
            Abbrechen
          </button>
          <button @click="doDelete" :disabled="saving"
                  class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg
                         hover:bg-red-700 disabled:opacity-50">
            {{ saving ? '⏳...' : '🗑 Löschen' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  loadDocuments,
  listStructures,
  createStructure,
  updateStructure,
  deleteStructure as deleteStructureApi
} from '@/services/docpouchService.js'
import { loadPawcamSamples } from '@/services/sampleDataService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'
import { useAuthStore } from '@/stores/auth.js'

// ── State ──────────────────────────────────────────────────────
const auth = useAuthStore()

const structures        = ref([])
const selected          = ref(null)
const filter            = ref('')
const documents         = ref([])
const selectedDoc       = ref(null)
const loadingDocs       = ref(false)
const isEditing         = ref(false)
const isCreating        = ref(false)
const saving            = ref(false)
const showDeleteConfirm = ref(false)
const message           = ref('')
const messageType       = ref('ok')
const editTitle         = ref('')
const editFields        = ref([])

// Mapping: Struktur-Titel → docType (für Dokument-Laden)
const DOC_TYPE_MAP = {
  VisionMissionValues: DOC_TYPES.VISION_MISSION_VALUES,
  SWOT:                DOC_TYPES.SWOT,
  PESTEL:              DOC_TYPES.PESTEL,
  TOWS:                DOC_TYPES.TOWS,
  Scoring:             DOC_TYPES.SCORING,
  DistanceCore:        DOC_TYPES.DISTANCE_CORE,
  SysConsens:          DOC_TYPES.SYS_CONSENS,
}

// ── Computed ───────────────────────────────────────────────────
const filteredStructures = computed(() =>
    structures.value.filter(s =>
        s.name.toLowerCase().includes(filter.value.toLowerCase())
    )
)

const docContent = computed(() => {
  if (!selectedDoc.value) return {}
  try { return JSON.parse(selectedDoc.value.content) }
  catch { return {} }
})

// ── Laden ──────────────────────────────────────────────────────
const loadAll = async () => {
  console.log('🏗 StructuresView: loadAll() gestartet')
  console.log('🏗 listStructures Funktion:', typeof listStructures)
  try {
    const result = await listStructures()
    console.log('🏗 listStructures Ergebnis:', result)
    console.log('🏗 Typ:', typeof result, Array.isArray(result) ? `Array(${result.length})` : '')
    if (Array.isArray(result) && result.length > 0) {
      console.log('🏗 Erstes Element:', JSON.stringify(result[0]))
    }
    structures.value = result
    console.log('🏗 structures.value gesetzt:', structures.value.length)
  } catch (e) {
    console.error('🏗 loadAll FEHLER:', e)
    console.error('🏗 Fehlermeldung:', e.message)
    showMsg('Fehler: ' + e.message, 'error')
  }
}

// ── Struktur auswählen → Dokumente laden ──────────────────────
const selectStructure = async (s) => {
  selected.value    = s
  selectedDoc.value = null
  documents.value   = []
  isEditing.value   = false
  isCreating.value  = false
  message.value     = ''

  const docType = DOC_TYPE_MAP[s.name]
  if (!docType) return

  loadingDocs.value = true
  try {
    documents.value = await loadDocuments(docType.type, docType.subType)
  } finally {
    loadingDocs.value = false
  }
}

const selectDoc = (doc) => { selectedDoc.value = doc }

// ── Neue Struktur ──────────────────────────────────────────────
const openNew = () => {
  selected.value   = null
  selectedDoc.value = null
  isCreating.value = true
  isEditing.value  = false
  editTitle.value  = ''
  editFields.value = [{ name: '', type: 'string', items: '' }]
  message.value    = ''
}

// ── Bearbeiten ─────────────────────────────────────────────────
const startEdit = () => {
  editTitle.value  = selected.value.name
  editFields.value = selected.value.fields.map(f => ({ ...f, items: f.items ?? '' }))
  isEditing.value  = true
  message.value    = ''
}

const cancelEdit = () => {
  isEditing.value  = false
  isCreating.value = false
  message.value    = ''
}

const addField    = () => editFields.value.push({ name: '', type: 'string', items: '' })
const removeField = (i) => editFields.value.splice(i, 1)

// ── Speichern ──────────────────────────────────────────────────
const save = async () => {
  if (!editTitle.value.trim()) {
    showMsg('Bitte einen Namen eingeben.', 'error'); return
  }
  if (editFields.value.some(f => !f.name.trim())) {
    showMsg('Alle Felder müssen einen Namen haben.', 'error'); return
  }

  const cleanFields = editFields.value.map(f => {
    const field = { name: f.name.trim(), type: f.type }
    if ((f.type === 'array' || f.type === 'structure') && f.items?.trim())
      field.items = f.items.trim()
    return field
  })

  saving.value = true
  try {
    if (isCreating.value) {
      const created = await createStructure(editTitle.value.trim(), cleanFields)
      structures.value.push(created)
      selected.value   = created
      isCreating.value = false
      showMsg('✅ Struktur erstellt.', 'ok')
    } else {
      await updateStructure(selected.value._id, editTitle.value.trim(), cleanFields)
      selected.value.name  = editTitle.value.trim()
      selected.value.fields = cleanFields
      const idx = structures.value.findIndex(s => s._id === selected.value._id)
      if (idx !== -1) structures.value[idx] = { ...selected.value }
      isEditing.value = false
      showMsg('✅ Gespeichert.', 'ok')
    }
  } catch (e) {
    showMsg('❌ Fehler: ' + (e.message ?? e), 'error')
  } finally {
    saving.value = false
  }
}

// ── Löschen ────────────────────────────────────────────────────
const doDelete = async () => {
  saving.value = true
  try {
    await deleteStructureApi(selected.value._id)
    structures.value    = structures.value.filter(s => s._id !== selected.value._id)
    selected.value      = null
    showDeleteConfirm.value = false
    showMsg('✅ Struktur gelöscht.', 'ok')
  } catch (e) {
    showDeleteConfirm.value = false
    showMsg('❌ Fehler: ' + (e.message ?? e), 'error')
  } finally {
    saving.value = false
  }
}

// ── PawCam-Beispieldaten ─────────────────────────────────────
const seeding     = ref(false)
const seedResults = ref(null)

const runSeed = async () => {
  seeding.value = true
  seedResults.value = await loadPawcamSamples()
  seeding.value = false
}

// ── Feedback ───────────────────────────────────────────────────
const showMsg = (text, type = 'ok') => {
  message.value     = text
  messageType.value = type
  setTimeout(() => { message.value = '' }, 4000)
}

// ── Styling ────────────────────────────────────────────────────
const typeColor = (type) => ({
  string: 'text-green-600', number: 'text-blue-600',
  boolean: 'text-purple-600', array: 'text-orange-500',
}[type] ?? 'text-gray-400')

const typeBadge = (type) => ({
  string: 'bg-green-100 text-green-700',   number: 'bg-blue-100 text-blue-700',
  boolean: 'bg-purple-100 text-purple-700', array: 'bg-orange-100 text-orange-700',
  structure: 'bg-gray-100 text-gray-600',
}[type] ?? 'bg-gray-100 text-gray-500')

onMounted(loadAll)
</script>
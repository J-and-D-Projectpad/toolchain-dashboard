<template>
  <div
    class="flex gap-0 border border-gray-200 rounded-xl overflow-hidden bg-white"
    style="min-height: 500px"
  >
    <!-- LINKE SPALTE: Strukturen + ihre Dokumente -->
    <div
      class="w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0"
    >
      <!-- Header mit + Button -->
      <div
        class="flex items-center justify-between px-4 py-3 border-b border-gray-100"
      >
        <h2 class="text-sm font-semibold text-gray-600 uppercase tracking-wide">
          Data Structures
        </h2>
        <button
          @click="openNew"
          title="Create new structure"
          class="w-7 h-7 bg-blue-600 text-white rounded-lg text-lg leading-none hover:bg-blue-700 flex items-center justify-center"
        >
          +
        </button>
      </div>

      <!-- Suchfilter -->
      <div class="px-4 py-2 border-b border-gray-100">
        <input
          v-model="filter"
          placeholder="Filter by structure name"
          class="form-input text-sm w-full"
        />
      </div>

      <!-- Struktur-Liste mit Dokumenten -->
      <div class="flex-1 overflow-y-auto">
        <div v-for="s in filteredStructures" :key="s._id">
          <!-- Struktur-Zeile -->
          <button
            @click="selectStructure(s)"
            class="w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm border-b border-gray-50 transition-colors"
            :class="
              selected?._id === s._id
                ? 'bg-blue-50 text-blue-800 font-semibold'
                : 'hover:bg-gray-50 text-gray-800'
            "
          >
            <span class="text-blue-500 text-base flex-shrink-0">⊞</span>
            <span class="flex-1 truncate">{{ s.name }}</span>
          </button>

          <!-- Dokumente unter dieser Struktur (eingerückt) -->
          <div v-if="selected?._id === s._id">
            <div
              v-if="loadingDocs"
              class="px-8 py-2 text-xs text-gray-400 italic"
            >
              Loading documents...
            </div>
            <div
              v-else-if="documents.length === 0"
              class="px-8 pt-2 pb-1 text-xs text-gray-400 italic"
            >
              No documents available.
            </div>
            <button
              v-if="docTypeForStructure(s)"
              @click="
                selectStructure(s);
                openNewDoc();
              "
              class="w-full flex items-center gap-2 px-8 py-1.5 text-left text-xs transition-colors text-blue-600 hover:text-blue-800 hover:bg-blue-50"
            >
              <span class="text-base leading-none">+</span>
              <span class="flex-1">{{
                isDIT ? "New DIT document" : "New document"
              }}</span>
            </button>
            <button
              v-for="doc in documents"
              :key="doc._id"
              @click="selectDoc(doc)"
              class="w-full flex items-center gap-2 px-8 py-1.5 text-left text-xs transition-colors border-b border-gray-50"
              :class="
                selectedDoc?._id === doc._id
                  ? 'bg-blue-100 text-blue-700 font-medium'
                  : 'hover:bg-gray-50 text-gray-600'
              "
            >
              <span
                class="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0"
              ></span>
              <span class="flex-1 truncate">{{ doc.title }}</span>
            </button>
          </div>
        </div>

        <p
          v-if="filteredStructures.length === 0"
          class="text-xs text-gray-400 italic px-4 py-4"
        >
          No structures found.
        </p>
      </div>
    </div>

    <!-- RECHTE SPALTE: Detail / Edit -->
    <div class="flex-1 p-6 overflow-y-auto bg-gray-50">
      <div
        v-if="!selected && !isCreating"
        class="flex items-center justify-center h-full text-gray-400 text-sm"
      >
        ← Select a structure or create a new one with +
      </div>

      <div v-else class="space-y-4 max-w-2xl">
        <!-- Kopfzeile: Titel + Buttons -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex-1">
            <input
              v-if="isEditing || isCreating"
              v-model="editTitle"
              class="form-input text-lg font-bold w-full"
              placeholder="Structure name"
            />
            <div
              v-if="isEditing || isCreating"
              class="flex items-center gap-4 mt-2 text-xs text-gray-600"
            >
              <label class="flex items-center gap-1">
                Type
                <input
                  v-model.number="editType"
                  type="number"
                  min="0"
                  class="form-input w-16 text-sm"
                />
              </label>
              <label class="flex items-center gap-1">
                SubType
                <input
                  v-model.number="editSubType"
                  type="number"
                  min="0"
                  class="form-input w-16 text-sm"
                />
              </label>
              <span class="text-gray-400"
                >Placement in DocPouch (required by the server)</span
              >
            </div>
            <div v-else>
              <h2 class="text-xl font-bold text-gray-900">
                {{ selected?.name }}
              </h2>
              <p class="text-xs text-gray-400 font-mono mt-0.5">
                ID: {{ selected?._id }}
              </p>
            </div>
          </div>

          <div class="flex gap-2 flex-shrink-0 pt-1">
            <template v-if="!isEditing && !isCreating && selected">
              <button
                @click="startEdit"
                class="px-3 py-1.5 text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg hover:bg-yellow-100"
              >
                ✏️ Edit
              </button>
              <button
                @click="showDeleteConfirm = true"
                class="px-3 py-1.5 text-xs bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100"
              >
                🗑 Delete
              </button>
            </template>
            <template v-if="isEditing || isCreating">
              <button
                @click="save"
                :disabled="saving"
                class="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {{ saving ? "⏳ ..." : "💾 Save" }}
              </button>
              <button
                @click="cancelEdit"
                class="px-3 py-1.5 text-xs bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
              >
                ✕ Cancel
              </button>
            </template>
          </div>
        </div>

        <!-- Feedback -->
        <div
          v-if="message"
          :class="
            messageType === 'ok'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          "
          class="text-sm px-4 py-2 rounded-lg border"
        >
          {{ message }}
        </div>

        <!-- Dokument-Inhalt / Bearbeiten -->
        <div
          v-if="
            !isEditing &&
            !isCreating &&
            !isEditingDoc &&
            !isCreatingDoc &&
            selectedDoc &&
            selected
          "
          class="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
        >
          <div class="flex items-center justify-between">
            <h3
              class="text-sm font-semibold text-gray-600 uppercase tracking-wide"
            >
              📄 {{ selectedDoc.title ?? selectedDoc.name }}
            </h3>
            <div class="flex gap-2">
              <button
                @click="startEditDoc"
                class="px-3 py-1 text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg hover:bg-yellow-100"
              >
                ✏️ Edit
              </button>
              <button
                @click="deleteSelectedDoc"
                class="px-3 py-1 text-xs bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100"
              >
                🗑 Delete
              </button>
            </div>
          </div>
          <div class="border border-gray-200 rounded-lg overflow-hidden">
            <table class="w-full text-sm">
              <thead class="bg-gray-50">
                <tr>
                  <th
                    class="text-left px-4 py-2 text-xs font-semibold text-gray-500 w-1/3"
                  >
                    Field
                  </th>
                  <th
                    class="text-left px-4 py-2 text-xs font-semibold text-gray-500"
                  >
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="field in selected.fields"
                  :key="field.name"
                  class="border-t border-gray-100"
                >
                  <td class="px-4 py-2 font-medium text-gray-700 align-top">
                    {{ field.displayName || field.name }}
                    <span
                      class="ml-1 text-xs font-normal"
                      :class="typeColor(field.type)"
                    >
                      {{ field.type
                      }}<span v-if="field.items"> ({{ field.items }})</span>
                    </span>
                  </td>
                  <td class="px-4 py-2 text-gray-600 align-top">
                    <span v-if="Array.isArray(docContent[field.name])">
                      <span
                        v-for="(item, i) in docContent[field.name]"
                        :key="i"
                        class="inline-block bg-gray-100 rounded px-2 py-0.5 mr-1 mb-1 text-xs"
                      >
                        {{ item }}
                      </span>
                    </span>
                    <span v-else>{{ docContent[field.name] ?? "—" }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Dokument-Formular (bearbeiten/neu) -->
        <div
          v-if="
            !isEditing &&
            !isCreating &&
            (isEditingDoc || isCreatingDoc) &&
            selected
          "
          class="bg-white border border-gray-200 rounded-xl p-4 space-y-4"
        >
          <div class="flex items-center justify-between">
            <h3
              class="text-sm font-semibold text-gray-600 uppercase tracking-wide"
            >
              {{ isCreatingDoc ? "➕ New document" : "✏️ Edit document" }}
            </h3>
            <span class="text-xs text-gray-400 font-mono">{{
              selected.name
            }}</span>
          </div>

          <div
            v-for="field in selected.fields"
            :key="field.name"
            class="space-y-1"
          >
            <label class="text-xs font-medium text-gray-600">{{
              field.displayName || field.name
            }}</label>

            <input
              v-if="field.type === 'string' || field.type === 'number'"
              v-model="docEditData[field.name]"
              :type="field.type === 'number' ? 'number' : 'text'"
              :placeholder="field.displayName || field.name"
              class="form-input text-sm w-full"
            />

            <label
              v-else-if="field.type === 'boolean'"
              class="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                v-model="docEditData[field.name]"
                class="form-checkbox"
              />
              {{ field.displayName || field.name }}
            </label>

            <div v-else-if="field.type === 'array'" class="space-y-1">
              <div
                v-for="(item, idx) in docEditData[field.name] || []"
                :key="idx"
                class="flex items-center gap-2"
              >
                <input
                  v-model="docEditData[field.name][idx]"
                  placeholder="Value"
                  class="form-input text-sm flex-1"
                />
                <button
                  @click="removeArrayItem(field.name, idx)"
                  class="text-red-400 hover:text-red-600 text-sm px-1"
                >
                  ✕
                </button>
              </div>
              <button
                @click="addArrayItem(field.name)"
                class="text-xs text-blue-600 hover:text-blue-800"
              >
                + Add entry
              </button>
            </div>
          </div>

          <div class="flex gap-2 pt-2">
            <button
              @click="saveDocument_"
              :disabled="saving"
              class="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {{ saving ? "⏳ ..." : "💾 Save" }}
            </button>
            <button
              @click="cancelDocEdit"
              class="px-4 py-2 text-sm bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
            >
              ✕ Cancel
            </button>
          </div>
        </div>

        <!-- Felder: Ansicht -->
        <div
          v-if="!isEditing && !isCreating && selected"
          class="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
        >
          <div class="flex items-center">
            <h3
              class="text-sm font-semibold text-gray-600 uppercase tracking-wide"
            >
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
            <div
              v-for="field in selected.fields"
              :key="field.name"
              class="flex items-center justify-between py-3 px-2"
            >
              <div class="flex items-center gap-2">
                <span class="text-gray-300 text-xs">▼</span>
                <span class="text-sm text-gray-800">{{ field.name }}</span>
                <span v-if="field.items" class="text-xs text-gray-400"
                  >({{ field.items }})</span
                >
              </div>
              <span
                class="text-xs px-2 py-0.5 rounded font-mono"
                :class="typeBadge(field.type)"
              >
                {{ field.type }}
              </span>
            </div>
          </div>
        </div>

        <!-- DIT-Hilfetext -->
        <div
          v-if="!isEditing && !isCreating && isDIT && selected"
          class="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2"
        >
          <h3 class="text-sm font-bold text-blue-800">
            📖 About Data Import Templates (DIT)
          </h3>
          <p class="text-xs text-blue-700 leading-relaxed">
            <strong>Data Import Templates</strong> define which data structures
            a tool can import and how they are imported.
          </p>
          <ul class="text-xs text-blue-700 space-y-1 list-disc list-inside">
            <li>
              <strong>toolID:</strong> ID (<code>_id</code>) of the tool's Tool
              Definition document — copy it from the Tool Manager row.
            </li>
            <li>
              <strong>structures:</strong> List of
              <em>Data Import String</em> references
            </li>
          </ul>
          <p class="text-xs text-blue-700 leading-relaxed pt-1">
            A <strong>Data Import String</strong> describes a single import
            rule:
          </p>
          <ul class="text-xs text-blue-700 space-y-1 list-disc list-inside">
            <li><strong>templateName:</strong> Name of this import rule</li>
            <li>
              <strong>incomingStructureId:</strong> ID of the data structure
              being imported (e.g. <code>SWOT</code>)
            </li>
            <li>
              <strong>importString:</strong> The mapping / import expression
            </li>
          </ul>
          <p class="text-xs text-blue-600 mt-1">
            👉 Create a new DIT document by clicking on
            <strong>"+ New DIT document"</strong>.
          </p>
        </div>

        <!-- Felder: Bearbeiten / Neu -->
        <div
          v-if="isEditing || isCreating"
          class="bg-white border border-gray-200 rounded-xl p-4 space-y-4"
        >
          <div class="flex items-center justify-between">
            <h3
              class="text-sm font-semibold text-gray-600 uppercase tracking-wide"
            >
              Structure Fields
            </h3>
            <button
              @click="addField"
              class="px-3 py-1 text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100"
            >
              + Add field
            </button>
          </div>

          <div
            v-for="(field, index) in editFields"
            :key="index"
            class="flex items-center gap-2 p-2 bg-gray-50 rounded-lg"
          >
            <input
              v-model="field.name"
              placeholder="Field name"
              class="form-input text-sm flex-1"
            />
            <select v-model="field.type" class="form-input text-sm w-32">
              <option value="string">string</option>
              <option value="number">number</option>
              <option value="boolean">boolean</option>
              <option value="array">array</option>
              <option value="structure">structure</option>
            </select>
            <input
              v-if="field.type === 'array' || field.type === 'structure'"
              v-model="field.items"
              placeholder="e.g. string"
              class="form-input text-sm w-28"
            />
            <div v-else class="w-28 flex-shrink-0"></div>
            <button
              @click="removeField(index)"
              class="text-red-400 hover:text-red-600 text-lg px-1 leading-none"
            >
              ✕
            </button>
          </div>

          <p
            v-if="editFields.length === 0"
            class="text-sm text-gray-400 italic text-center py-2"
          >
            No fields yet – click on "+ Add field"
          </p>
        </div>
      </div>
    </div>

    <!-- Löschen-Bestätigung (Modal) -->
    <div
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50"
    >
      <div class="bg-white rounded-xl shadow-xl p-6 w-80 space-y-4">
        <h3 class="font-bold text-gray-900">Delete structure?</h3>
        <p class="text-sm text-gray-600">
          <strong>{{ selected?.name }}</strong> will be permanently deleted from
          DocPouch.
        </p>
        <div class="flex gap-3 justify-end">
          <button
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            @click="doDelete"
            :disabled="saving"
            class="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {{ saving ? "⏳..." : "🗑 Delete" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import {
  loadDocuments,
  listStructures,
  createStructure,
  updateStructure,
  deleteStructure as deleteStructureApi,
  saveDocument,
  updateDocument,
  removeDocument,
} from "@/services/docpouchService.js";
import { useToolsStore } from "@/stores/toolsStore.js";
import { findTool, docTypeFor } from "@/utils/toolLookup.js";

const structures = ref([]);
const selected = ref(null);
const filter = ref("");
const documents = ref([]);
const selectedDoc = ref(null);
const loadingDocs = ref(false);
const isEditing = ref(false);
const isCreating = ref(false);
const isEditingDoc = ref(false);
const isCreatingDoc = ref(false);
const saving = ref(false);
const showDeleteConfirm = ref(false);
const message = ref("");
const messageType = ref("ok");
const editTitle = ref("");
const editFields = ref([]);
const editType = ref(0);
const editSubType = ref(0);
const docEditData = ref({});

const toolsStore = useToolsStore();

// Wo liegen die Dokumente einer Struktur? Dynamisch bestimmt:
// 1) gehört die Struktur zu einem registrierten Tool → dessen Platzierung
// 2) sonst die eigene Platzierung der Struktur aus DocPouch (type/subType)
function docTypeForStructure(s) {
  if (!s) return null;
  const tool =
    findTool(toolsStore.tools, s.name) || findTool(toolsStore.tools, s.title);
  const fromTool = docTypeFor(tool);
  if (fromTool) return fromTool;
  if (s.type != null && s.subType != null)
    return { type: Number(s.type), subType: Number(s.subType) };
  return null;
}

const filteredStructures = computed(() =>
  structures.value.filter((s) =>
    s.name.toLowerCase().includes(filter.value.toLowerCase()),
  ),
);

const docContent = computed(() => {
  if (!selectedDoc.value) return {};
  try {
    return JSON.parse(selectedDoc.value.content);
  } catch {
    return {};
  }
});

const isDIT = computed(
  () =>
    selected.value?.name === "Data Import Template" ||
    selected.value?.name === "Data Import String",
);

async function loadAll() {
  try {
    structures.value = await listStructures();
  } catch (e) {
    showMsg("Error: " + e.message, "error");
  }
}

const selectStructure = async (s) => {
  selected.value = s;
  selectedDoc.value = null;
  documents.value = [];
  isEditing.value = false;
  isCreating.value = false;
  isEditingDoc.value = false;
  isCreatingDoc.value = false;
  message.value = "";

  await loadDocsForStructure(s);
};

const selectDoc = (doc) => {
  selectedDoc.value = doc;
  isEditingDoc.value = false;
  isCreatingDoc.value = false;
  message.value = "";
};

function startEditDoc() {
  isEditingDoc.value = true;
  isCreatingDoc.value = false;
  docEditData.value = JSON.parse(JSON.stringify(docContent.value));
}

function openNewDoc() {
  isCreatingDoc.value = true;
  isEditingDoc.value = false;
  selectedDoc.value = null;
  const initial = {};
  if (selected.value?.fields) {
    for (const f of selected.value.fields) {
      if (f.type === "array") initial[f.name] = [];
      else if (f.type === "boolean") initial[f.name] = false;
      else initial[f.name] = "";
    }
  }
  docEditData.value = initial;
}

function cancelDocEdit() {
  isEditingDoc.value = false;
  isCreatingDoc.value = false;
  docEditData.value = {};
  message.value = "";
}

async function saveDocument_() {
  if (!selected.value) return;
  const docType = docTypeForStructure(selected.value);
  if (!docType) return;
  saving.value = true;
  try {
    const content = JSON.parse(JSON.stringify(docEditData.value));
    const title = `${
      isCreatingDoc.value ? "New" : (selectedDoc.value?.title ?? "Document")
    } — ${selected.value.name}`;
    if (isCreatingDoc.value) {
      await saveDocument(title, docType.type, docType.subType, content);
      showMsg("✅ Document created.", "ok");
    } else if (selectedDoc.value) {
      await updateDocument(selectedDoc.value._id, {
        _id: selectedDoc.value._id,
        title: selectedDoc.value.title,
        content,
        type: docType.type,
        subType: docType.subType,
        public: true,
      });
      showMsg("✅ Document saved.", "ok");
    }
    isEditingDoc.value = false;
    isCreatingDoc.value = false;
    docEditData.value = {};
    await loadDocsForStructure(selected.value);
  } catch (e) {
    showMsg("❌ Error: " + (e.message ?? e), "error");
  } finally {
    saving.value = false;
  }
}

async function deleteSelectedDoc() {
  if (!selectedDoc.value) return;
  if (!confirm(`Really delete "${selectedDoc.value.title}"?`)) return;
  saving.value = true;
  try {
    await removeDocument(selectedDoc.value._id);
    showMsg("✅ Document deleted.", "ok");
    selectedDoc.value = null;
    await loadDocsForStructure(selected.value);
  } catch (e) {
    showMsg("❌ Error: " + (e.message ?? e), "error");
  } finally {
    saving.value = false;
  }
}

async function loadDocsForStructure(s) {
  const docType = docTypeForStructure(s);
  if (!docType) {
    documents.value = [];
    return;
  }
  loadingDocs.value = true;
  try {
    documents.value = await loadDocuments(docType.type, docType.subType);
  } finally {
    loadingDocs.value = false;
  }
}

function addArrayItem(fieldName) {
  if (!docEditData.value[fieldName]) docEditData.value[fieldName] = [];
  docEditData.value[fieldName].push("");
}

function removeArrayItem(fieldName, index) {
  docEditData.value[fieldName]?.splice(index, 1);
}

function openNew() {
  selected.value = null;
  selectedDoc.value = null;
  isCreating.value = true;
  isEditing.value = false;
  editTitle.value = "";
  editType.value = 0;
  editSubType.value = 0;
  editFields.value = [{ name: "", type: "string", items: "" }];
  message.value = "";
}

function startEdit() {
  editTitle.value = selected.value.name;
  editType.value = selected.value.type ?? 0;
  editSubType.value = selected.value.subType ?? 0;
  editFields.value = selected.value.fields.map((f) => ({
    ...f,
    items: f.items ?? "",
  }));
  isEditing.value = true;
  message.value = "";
}

function cancelEdit() {
  isEditing.value = false;
  isCreating.value = false;
  message.value = "";
}

const addField = () =>
  editFields.value.push({ name: "", type: "string", items: "" });
const removeField = (i) => editFields.value.splice(i, 1);

const save = async () => {
  if (!editTitle.value.trim()) {
    showMsg("Please enter a name.", "error");
    return;
  }
  if (editFields.value.some((f) => !f.name.trim())) {
    showMsg("All fields must have a name.", "error");
    return;
  }

  const cleanFields = editFields.value.map((f) => {
    const field = { ...f, name: f.name.trim() };
    if (f.type !== "array" && f.type !== "structure") delete field.items;
    return field;
  });

  saving.value = true;
  try {
    if (isCreating.value) {
      const created = await createStructure(
        editTitle.value.trim(),
        cleanFields,
        editType.value,
        editSubType.value,
      );
      structures.value.push(created);
      selected.value = created;
      isCreating.value = false;
      showMsg("✅ Structure created.", "ok");
    } else {
      await updateStructure(
        selected.value._id,
        editTitle.value.trim(),
        cleanFields,
        editType.value,
        editSubType.value,
      );
      selected.value.name = editTitle.value.trim();
      selected.value.type = Number(editType.value);
      selected.value.subType = Number(editSubType.value);
      selected.value.fields = cleanFields;
      const idx = structures.value.findIndex(
        (s) => s._id === selected.value._id,
      );
      if (idx !== -1) structures.value[idx] = { ...selected.value };
      isEditing.value = false;
      showMsg("✅ Saved.", "ok");
    }
  } catch (e) {
    showMsg("❌ Error: " + (e.message ?? e), "error");
  } finally {
    saving.value = false;
  }
};

const doDelete = async () => {
  saving.value = true;
  try {
    await deleteStructureApi(selected.value._id);
    structures.value = structures.value.filter(
      (s) => s._id !== selected.value._id,
    );
    selected.value = null;
    showDeleteConfirm.value = false;
    showMsg("✅ Structure deleted.", "ok");
  } catch (e) {
    showDeleteConfirm.value = false;
    showMsg("❌ Error: " + (e.message ?? e), "error");
  } finally {
    saving.value = false;
  }
};

const showMsg = (text, type = "ok") => {
  message.value = text;
  messageType.value = type;
  setTimeout(() => {
    message.value = "";
  }, 4000);
};

const typeColor = (type) =>
  ({
    string: "text-green-600",
    number: "text-blue-600",
    boolean: "text-purple-600",
    array: "text-orange-500",
  })[type] ?? "text-gray-400";

const typeBadge = (type) =>
  ({
    string: "bg-green-100 text-green-700",
    number: "bg-blue-100 text-blue-700",
    boolean: "bg-purple-100 text-purple-700",
    array: "bg-orange-100 text-orange-700",
    structure: "bg-gray-100 text-gray-600",
  })[type] ?? "bg-gray-100 text-gray-500";

onMounted(loadAll);
</script>

<template>
  <div class="space-y-6 px-6">
    <!-- Unbekanntes Tool -->
    <div v-if="notFound" class="card text-center py-10 space-y-3">
      <h2 class="text-xl font-bold text-gray-900">Tool not found</h2>
      <p class="text-gray-500 text-sm">
        No registered tool matches "{{ toolKey }}".
      </p>
      <router-link to="/library" class="btn-secondary text-sm"
        >← Library</router-link
      >
    </div>

    <template v-else>
      <!-- Tool ohne Rollen-Zuordnung: nichts raten, auf den Tool Manager verweisen -->
      <div v-if="notAssigned" class="card space-y-3">
        <h2 class="text-2xl font-bold text-gray-900">{{ tool?.name }}</h2>
        <p class="text-sm text-gray-600">
          This tool has no data structure assigned yet, so the dashboard does
          not know where its documents live in DocPouch.
        </p>
        <p class="text-sm text-gray-600">
          Assign its roles in the Tool Manager (load the manifest → review roles
          → save).
        </p>
        <router-link
          to="/admin/tools"
          class="btn-secondary text-sm inline-block"
          >⚙️ Open Tool Manager</router-link
        >
      </div>

      <template v-else>
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">
              <span v-if="tool?.icon && !isImageIcon">{{ tool.icon }}</span>
              {{ tool?.name ?? toolKey }}
            </h2>
            <p v-if="tool?.description" class="text-sm text-gray-500 mt-1">
              {{ tool.description }}
            </p>
          </div>
          <button
            @click="toggleForm"
            class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all"
          >
            {{ showForm ? "✕ Cancel" : "+ New" }}
          </button>
        </div>

        <!-- Mehrere Rollen: Auswahl, in welche Struktur geschrieben wird -->
        <div v-if="roles.length > 1" class="flex items-center gap-2 text-sm">
          <label class="form-label" for="role-select">Role</label>
          <select
            id="role-select"
            class="form-input"
            :value="activeRole?.key"
            @change="selectRole($event.target.value)"
          >
            <option v-for="r in roles" :key="r.key" :value="r.key">
              {{ r.key }}{{ r.description ? " – " + r.description : "" }}
            </option>
          </select>
        </div>
        <p v-if="structure" class="text-xs text-gray-400">
          Structure: {{ structure.name ?? structure.title }} ·
          {{ docType?.type }}/{{ docType?.subType }}
        </p>

        <!-- Feedback -->
        <div
          v-if="saveMsg"
          :class="
            saveMsgType === 'ok'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          "
          class="text-sm px-4 py-2 rounded-lg border"
        >
          {{ saveMsg }}
        </div>

        <!-- Formular -->
        <div v-if="showForm" class="card space-y-6">
          <h3 class="text-lg font-semibold">
            {{ editingId ? "Edit document" : `Create new ${tool?.name ?? ""}` }}
          </h3>

          <div class="grid grid-cols-3 gap-4 items-center">
            <label class="form-label">Title</label>
            <input
              v-model="form.title"
              class="form-input col-span-2"
              :placeholder="`e.g. ${caseName} ${tool?.name ?? ''}`.trim()"
            />
          </div>

          <p v-if="!fields.length" class="text-sm text-gray-400 italic">
            No data structure found for this tool. Create one in the Tool
            Manager.
          </p>

          <div v-for="field in fields" :key="field.name">
            <div class="flex justify-between items-center mb-2">
              <label class="form-label"
                >{{ field.icon }} {{ field.label }}</label
              >
              <button
                v-if="field.multi"
                @click="addItem(field.name)"
                class="btn-secondary text-sm"
              >
                + Add
              </button>
            </div>
            <template v-if="field.kind === 'list'">
              <div
                v-for="(item, idx) in form[field.name]"
                :key="idx"
                class="flex gap-2 items-center mb-2"
              >
                <input
                  v-model="form[field.name][idx]"
                  class="form-input flex-1"
                  :placeholder="field.placeholder"
                />
                <button
                  @click="removeItem(field.name, idx)"
                  class="px-2 py-1 bg-red-500 text-white rounded text-sm"
                >
                  ✕
                </button>
              </div>
              <p
                v-if="form[field.name].length === 0"
                class="text-sm text-gray-400 italic"
              >
                No entries yet.
              </p>
            </template>
            <input
              v-else-if="field.kind === 'boolean'"
              v-model="form[field.name]"
              type="checkbox"
            />
            <textarea
              v-else-if="field.kind === 'json'"
              v-model="form[field.name]"
              rows="5"
              class="form-input w-full font-mono text-xs"
              placeholder="JSON"
            ></textarea>
            <input
              v-else
              v-model="form[field.name]"
              :type="field.kind === 'number' ? 'number' : 'text'"
              class="form-input w-full"
              :placeholder="field.placeholder"
            />
          </div>

          <div class="flex justify-end gap-2">
            <button @click="toggleForm" class="btn-secondary text-sm">
              ✕ Cancel
            </button>
            <button
              @click="save"
              class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all"
            >
              💾 Save
            </button>
          </div>
        </div>

        <!-- Gespeicherte Dokumente -->
        <div class="card">
          <h3 class="text-lg font-semibold mb-4">Saved documents</h3>

          <div v-if="loading" class="text-gray-400 text-sm text-center py-8">
            Loading…
          </div>

          <div
            v-else-if="documents.length === 0"
            class="text-gray-500 text-center py-4"
          >
            No documents yet.
          </div>

          <div
            v-for="doc in documents"
            :key="doc._id"
            class="border border-gray-200 rounded-lg p-4 mb-3"
          >
            <h4 class="font-bold text-gray-800 mb-3">
              {{
                doc.content?.structuredData?.title ??
                doc.content?.title ??
                doc.title ??
                "(untitled)"
              }}
            </h4>

            <div
              class="grid gap-3"
              :class="fields.length > 2 ? 'grid-cols-2' : 'grid-cols-1'"
            >
              <div
                v-for="field in fields"
                :key="field.name"
                class="rounded-lg p-3"
                :class="field.bgColor"
              >
                <p class="font-semibold text-sm mb-2">
                  {{ field.icon }} {{ field.label }}
                </p>
                <ul class="space-y-1">
                  <li
                    v-for="(item, i) in asList(valueOf(doc, field.name))"
                    :key="i"
                    class="text-xs text-gray-700 flex gap-1"
                  >
                    <span>•</span> {{ item }}
                  </li>
                </ul>
              </div>
            </div>

            <div class="flex gap-2 mt-3">
              <button @click="editDocument(doc)" class="btn-secondary text-sm">
                ✏️ Edit
              </button>
              <button
                @click="deleteDocument_(doc._id)"
                class="btn-secondary text-sm"
              >
                🗑 Delete
              </button>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup>
// Allgemeines Formular für JEDES registrierte Tool. Ablageort und Felder
// kommen aus den Rollen-Zuordnungen (assignments) der Tool-Definition.
import { computed } from "vue";
import { useToolForm } from "../composables/useToolForm.js";
import { useCaseStore } from "../stores/caseStore.js";

const props = defineProps({
  toolKey: { type: String, required: true },
});

const caseStore = useCaseStore();
const caseName = computed(() => caseStore.activeCase?.name ?? "");

const {
  tool,
  notFound,
  notAssigned,
  roles,
  activeRole,
  selectRole,
  structure,
  docType,
  fields,
  showForm,
  editingId,
  documents,
  form,
  loading,
  saveMsg,
  saveMsgType,
  addItem,
  removeItem,
  toggleForm,
  save,
  editDocument,
  deleteDocument_,
} = useToolForm(props.toolKey);

// Bild-Icons (URL/Data-URL) nicht als Text anzeigen.
const isImageIcon = computed(() =>
  /^(https?:|data:|\/)/i.test(String(tool.value?.icon ?? "")),
);

function valueOf(doc, name) {
  return doc.content?.structuredData?.[name] ?? doc.content?.[name];
}

// Einzelwerte und Listen einheitlich darstellen.
function asList(value) {
  if (value == null || value === "") return [];
  if (Array.isArray(value)) return value.filter((v) => v !== "");
  if (typeof value === "object") return [JSON.stringify(value)];
  if (typeof value === "boolean") return [value ? "✓" : "✗"];
  return [value];
}
</script>

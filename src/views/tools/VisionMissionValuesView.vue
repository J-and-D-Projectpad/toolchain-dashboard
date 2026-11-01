<template>
  <div class="space-y-6 px-6">
    <div class="flex justify-between items-center">
      <h2 class="text-2xl font-bold text-gray-900">Vision, Mission & Values</h2>
      <button
        @click="toggleForm"
        class="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-all"
      >
        {{ showForm ? "✕ Cancel" : "+ New" }}
      </button>
    </div>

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

    <div v-if="showForm" class="card space-y-6">
      <h3 class="text-lg font-semibold">
        {{ editingId ? "Edit document" : "Create new vision statement" }}
      </h3>
      <div class="grid grid-cols-3 gap-4 items-center">
        <label class="form-label">Title</label>
        <input
          v-model="form.title"
          class="form-input col-span-2"
          placeholder="e.g. PawCam vision statement"
        />
      </div>
      <div v-for="field in fields" :key="field.name">
        <div class="flex justify-between items-center mb-2">
          <label class="form-label">{{ field.icon }} {{ field.label }}</label>
          <button
            v-if="field.multi"
            @click="addItem(field.name)"
            class="btn-secondary text-sm"
          >
            + Add
          </button>
        </div>
        <div
          v-for="(item, idx) in form[field.name]"
          :key="idx"
          class="flex gap-2 items-center mb-2"
        >
          <input
            v-model="form[field.name][idx]"
            class="form-input"
            :placeholder="field.placeholder"
          />
          <button
            @click="removeItem(field.name, idx)"
            class="px-2 py-1 bg-red-500 text-white rounded text-sm"
          >
            ✕
          </button>
        </div>
        <div v-if="!field.multi">
          <input
            v-model="form[field.name]"
            class="form-input"
            :placeholder="field.placeholder"
          />
        </div>
        <p
          v-if="field.multi && form[field.name].length === 0"
          class="text-sm text-gray-400 italic"
        >
          No entries yet.
        </p>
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

    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Saved vision statements</h3>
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
            "(untitled)"
          }}
        </h4>
        <div class="grid grid-cols-1 gap-3">
          <div
            v-for="field in fields"
            :key="field.name"
            class="rounded-lg p-3"
            :class="field.bgColor"
          >
            <p class="font-semibold text-sm mb-2">
              {{ field.icon }} {{ field.label }}
            </p>
            <ul v-if="field.multi" class="space-y-1">
              <li
                v-for="item in doc.content?.structuredData?.[field.name] ??
                doc.content?.[field.name]"
                :key="item"
                class="text-xs text-gray-700 flex gap-1"
              >
                <span>•</span> {{ item }}
              </li>
            </ul>
            <p v-else class="text-xs text-gray-700">
              {{
                doc.content?.structuredData?.[field.name] ??
                doc.content?.[field.name] ??
                "—"
              }}
            </p>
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
  </div>
</template>

<script setup>
import { useToolForm } from "../../composables/useToolForm.js";
const {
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
} = useToolForm("VISION_MISSION_VALUES");
</script>

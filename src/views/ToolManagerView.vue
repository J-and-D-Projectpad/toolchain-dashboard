<template>
  <div class="p-6 max-w-5xl mx-auto">
    <div v-if="!auth.isAdmin" class="text-center py-16 text-gray-500">
      <div class="text-4xl mb-3">🔒</div>
      <p class="text-sm">Only accessible to administrators.</p>
    </div>

    <div v-else>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">⚙️ Administration</h1>
          <p class="text-sm text-gray-500">
            {{
              activeTab === "tools"
                ? "Register, edit and delete tools"
                : "Manage data structures and create documents"
            }}
          </p>
        </div>
        <div class="flex gap-2">
          <button
            v-if="activeTab === 'tools'"
            @click="openAddTool"
            class="btn-primary text-sm"
          >
            + Add tool
          </button>
        </div>
      </div>

      <!-- ── Tabs ────────────────────────────────────────── -->
      <div class="flex gap-0 border-b border-gray-200 mb-6">
        <button
          @click="activeTab = 'tools'"
          class="px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px"
          :class="
            activeTab === 'tools'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          "
        >
          🔧 Tools
        </button>
        <button
          @click="activeTab = 'structures'"
          class="px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px"
          :class="
            activeTab === 'structures'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          "
        >
          📐 Structures
        </button>
      </div>

      <!-- ── Tab: Tools ──────────────────────────────────── -->
      <template v-if="activeTab === 'tools'">
        <!-- Tool-Tabelle -->
        <div class="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table class="w-full text-sm">
            <thead class="bg-gray-50 text-gray-600">
              <tr>
                <th class="text-left px-4 py-3 font-semibold">Name</th>
                <th class="text-left px-4 py-3 font-semibold">Description</th>
                <th class="text-left px-4 py-3 font-semibold">URL</th>
                <th class="text-left px-4 py-3 font-semibold whitespace-nowrap">
                  Responsible
                </th>
                <th
                  class="text-right px-4 py-3 font-semibold whitespace-nowrap"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr
                v-for="tool in toolsStore.tools"
                :key="tool.id"
                class="hover:bg-gray-50"
              >
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2">
                    <img
                      v-if="isBase64Icon(tool.icon)"
                      :src="iconDataUrl(tool.icon)"
                      class="w-7 h-7 rounded object-cover border border-gray-200"
                    />
                    <span
                      v-else-if="tool.icon"
                      class="text-xl w-7 h-7 flex items-center justify-center"
                      >{{ tool.icon }}</span
                    >
                    <div
                      v-else
                      class="w-7 h-7 rounded border border-dashed border-gray-300 bg-gray-50"
                    ></div>
                    <span class="font-medium text-gray-900">{{
                      tool.name
                    }}</span>
                  </div>
                </td>
                <td class="px-4 py-3 text-gray-500 max-w-xs truncate">
                  {{ tool.description }}
                </td>
                <td class="px-4 py-3 max-w-[200px]">
                  <a
                    v-if="tool.toolUrl"
                    :href="tool.toolUrl"
                    target="_blank"
                    class="text-indigo-600 hover:underline text-xs truncate block"
                    >{{ tool.toolUrl }}</a
                  >
                  <span v-else class="text-gray-400">–</span>
                </td>
                <td class="px-4 py-3 text-gray-500 whitespace-nowrap">
                  {{ tool.responsible || "–" }}
                </td>
                <td class="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    @click="editTool(tool)"
                    class="text-gray-400 hover:text-indigo-600 mr-1"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    @click="deleteTool(tool)"
                    class="text-gray-400 hover:text-red-600"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
              <tr v-if="!toolsStore.tools.length">
                <td colspan="5" class="text-center py-8 text-gray-400">
                  No tools registered.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Tool Modal (Side Panel) -->
        <div
          v-if="showToolModal"
          class="fixed inset-0 bg-black/50 flex justify-end z-50"
          @click.self="showToolModal = false"
        >
          <div
            class="bg-white shadow-xl w-full max-w-xl h-full overflow-y-auto"
            @click.stop
          >
            <!-- Header -->
            <div
              class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10"
            >
              <h2 class="text-lg font-bold text-gray-900">
                {{ editingTool ? "Edit tool" : "Add tool" }}
              </h2>
              <button
                @click="showToolModal = false"
                class="text-gray-400 hover:text-gray-600 text-xl leading-none"
              >
                ✕
              </button>
            </div>

            <div class="p-6 space-y-6">
              <!-- Phase 1: URL (nur bei neu, ohne Manifest) -->
              <template v-if="!editingTool && !currentManifest">
                <div>
                  <label class="text-sm font-semibold text-gray-700 block mb-1"
                    >Tool URL</label
                  >
                  <input
                    v-model="toolForm.url"
                    placeholder="https://..."
                    @keyup.enter="loadManifestFromUrl"
                    class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <p v-if="manifestError" class="text-red-600 text-xs mt-1">
                    {{ manifestError }}
                  </p>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                  <button
                    @click="showToolModal = false"
                    class="btn-secondary text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    @click="loadManifestFromUrl"
                    :disabled="manifestCheckInFlight || !toolForm.url?.trim()"
                    class="btn-primary text-sm disabled:opacity-50"
                  >
                    {{
                      manifestCheckInFlight ? "⏳ Loading…" : "Load manifest"
                    }}
                  </button>
                </div>
              </template>

              <!-- Phase 2: Vollständiges Formular -->
              <template v-else>
                <!-- Abschnitt: Basisdaten -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-4">
                  <h3
                    class="text-sm font-semibold text-gray-700 uppercase tracking-wide"
                  >
                    Basic Information
                  </h3>
                  <div>
                    <label class="text-sm font-medium text-gray-700 block mb-1"
                      >Name</label
                    >
                    <input
                      v-model="toolForm.name"
                      class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label class="text-sm font-medium text-gray-700 block mb-1"
                      >Description</label
                    >
                    <textarea
                      v-model="toolForm.description"
                      rows="2"
                      class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    ></textarea>
                  </div>
                  <div>
                    <label class="text-sm font-medium text-gray-700 block mb-1"
                      >Responsible</label
                    >
                    <input
                      v-model="toolForm.responsible"
                      class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="e.g. department, person"
                    />
                  </div>
                </div>

                <!-- Abschnitt: URL & Manifest -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h3
                    class="text-sm font-semibold text-gray-700 uppercase tracking-wide"
                  >
                    URL & Manifest
                  </h3>
                  <div>
                    <label class="text-sm font-medium text-gray-700 block mb-1"
                      >Tool URL</label
                    >
                    <div class="flex gap-2">
                      <input
                        v-model="toolForm.url"
                        placeholder="https://..."
                        @blur="onToolUrlBlur"
                        class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <button
                        @click="loadManifestFromUrl"
                        :disabled="
                          manifestCheckInFlight || !toolForm.url?.trim()
                        "
                        class="btn-secondary text-sm disabled:opacity-50 px-3"
                      >
                        {{ manifestCheckInFlight ? "⏳" : "🔄" }}
                      </button>
                    </div>
                    <div
                      v-if="manifestCheckInFlight"
                      class="text-indigo-600 text-xs mt-1"
                    >
                      Checking manifest…
                    </div>
                    <div
                      v-else-if="manifestError"
                      class="text-red-600 text-xs mt-1"
                    >
                      {{ manifestError }}
                    </div>
                    <div
                      v-else-if="manifestVersion || manifestUnassigned !== null"
                      class="text-indigo-600 text-xs mt-1"
                    >
                      <span v-if="manifestVersion"
                        >Version {{ manifestVersion }}</span
                      >
                      <span
                        v-if="manifestVersion && manifestUnassigned !== null"
                      >
                        ·
                      </span>
                      <span v-if="manifestUnassigned !== null"
                        >Unassigned: {{ manifestUnassigned }}</span
                      >
                    </div>
                    <div
                      v-if="manifestIconWarning"
                      class="text-yellow-600 text-xs mt-1"
                    >
                      {{ manifestIconWarning }}
                    </div>
                  </div>
                  <div
                    v-if="manifestRoles.length"
                    class="flex items-center gap-2"
                  >
                    <button
                      @click="openRolesReview"
                      class="btn-secondary text-sm"
                    >
                      {{
                        rolesReviewed ? "🔁 Review roles" : "📋 Assign roles"
                      }}
                    </button>
                    <span v-if="rolesReviewed" class="text-emerald-600 text-xs"
                      >✓ Roles assigned</span
                    >
                    <span v-else class="text-red-500 text-xs"
                      >Roles must be assigned</span
                    >
                  </div>
                </div>

                <!-- Abschnitt: Icon -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h3
                    class="text-sm font-semibold text-gray-700 uppercase tracking-wide"
                  >
                    Icon
                  </h3>
                  <div class="flex items-center gap-4">
                    <div
                      v-if="toolForm.icon"
                      class="w-12 h-12 rounded-lg border border-gray-200 flex items-center justify-center bg-white overflow-hidden flex-shrink-0"
                    >
                      <img
                        :src="iconDataUrl(toolForm.icon)"
                        class="w-10 h-10 rounded object-cover"
                      />
                    </div>
                    <div
                      v-else
                      class="w-12 h-12 rounded-lg border border-dashed border-gray-300 bg-gray-100 flex items-center justify-center text-gray-400 flex-shrink-0"
                    >
                      <span class="text-lg">🖼</span>
                    </div>
                    <div class="flex-1">
                      <label class="text-xs text-gray-500 block mb-1"
                        >Upload image (PNG, JPG, max 40 KB)</label
                      >
                      <input
                        type="file"
                        accept="image/*"
                        @change="handleToolIconUpload"
                        class="text-xs w-full"
                      />
                      <p
                        v-if="iconUploadError"
                        class="text-red-600 text-xs mt-1"
                      >
                        {{ iconUploadError }}
                      </p>
                      <p
                        v-if="toolForm.icon"
                        class="text-xs text-gray-400 mt-1"
                      >
                        {{ currentIconSizeLabel(toolForm.icon) }}
                        <button
                          @click="clearToolIcon"
                          class="text-red-500 hover:text-red-700 ml-2 underline"
                        >
                          Remove
                        </button>
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Abschnitt: Datenstrukturen -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h3
                    class="text-sm font-semibold text-gray-700 uppercase tracking-wide"
                  >
                    Data Structures
                  </h3>
                  <p class="text-xs text-gray-400">
                    Choose which data structures this tool can receive (Input)
                    and produce (Output).
                  </p>

                  <div>
                    <label class="text-sm font-medium text-gray-700 block mb-2"
                      >📥 Input (this tool receives)</label
                    >
                    <div class="flex flex-wrap gap-2">
                      <button
                        v-for="ds in incomingStructureOptions"
                        :key="ds._id"
                        @click="toggleIncoming(ds._id)"
                        class="px-3 py-1.5 text-xs rounded-lg border transition-all"
                        :class="
                          toolForm.incomingDataStructureIDs.includes(ds._id)
                            ? 'bg-blue-100 border-blue-300 text-blue-700 shadow-sm'
                            : 'bg-white border-gray-300 text-gray-600 hover:border-blue-300'
                        "
                      >
                        <span
                          v-if="
                            toolForm.incomingDataStructureIDs.includes(ds._id)
                          "
                          >✓</span
                        >
                        {{ ds.name }}
                      </button>
                      <p
                        v-if="!incomingStructureOptions.length"
                        class="text-xs text-gray-400 italic"
                      >
                        No structures available
                      </p>
                    </div>
                  </div>

                  <p v-if="ownStructureId" class="text-xs text-green-600">
                    ➡️ Output:
                    <strong>{{
                      dataStructures.find((ds) => ds._id === ownStructureId)
                        ?.name
                    }}</strong>
                    (set automatically)
                  </p>
                </div>
              </template>
            </div>

            <!-- Footer mit Aktionen (nur Phase 2) -->
            <div
              v-if="editingTool || currentManifest"
              class="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-2"
            >
              <button
                @click="showToolModal = false"
                class="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                @click="saveTool"
                class="btn-primary text-sm"
                :disabled="requiresRolesReview"
              >
                {{ saving ? "⏳ Saving…" : "💾 Save" }}
              </button>
            </div>
          </div>
        </div>

        <!-- Roles Review Modal -->
        <div
          v-if="showRolesModal"
          class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          @click.self="showRolesModal = false"
        >
          <div
            class="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6"
          >
            <h2 class="text-lg font-bold text-gray-900 mb-2">
              📋 Assign document roles
            </h2>
            <p class="text-sm text-gray-500 mb-4">
              For each role, choose an existing structure, create a new one, or
              leave it unassigned.
            </p>
            <p
              v-if="roleModalError"
              class="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2 mb-4"
            >
              {{ roleModalError }}
            </p>

            <div
              v-for="role in manifestRoles"
              :key="role.key"
              class="border border-gray-200 rounded-lg p-4 mb-3"
            >
              <div class="flex items-baseline gap-2 mb-1">
                <span class="text-sm text-gray-500">Role:</span>
                <strong class="text-gray-900">{{ role.key }}</strong>
                <span v-if="role.description" class="text-xs text-gray-400"
                  >– {{ role.description }}</span
                >
              </div>
              <div
                v-if="role.structure?.length"
                class="flex items-center gap-1 flex-wrap mb-2"
              >
                <span class="text-xs text-gray-400">Fields:</span>
                <span
                  v-for="f in role.structure"
                  :key="f.key"
                  class="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
                  >{{ f.key }} ({{ f.type }})</span
                >
              </div>

              <div class="space-y-1 text-sm">
                <label class="flex items-center gap-2">
                  <input
                    type="radio"
                    :name="'role-' + role.key"
                    :checked="roleDecisions[role.key]?.mode === 'suggested'"
                    :disabled="!suggestedMatches[role.key]"
                    @change="setRoleMode(role.key, 'suggested')"
                  />
                  <span v-if="suggestedMatches[role.key]">
                    Suggestion:
                    <select
                      v-if="(topMatches[role.key]?.length || 0) > 1"
                      v-model="roleDecisions[role.key].structureId"
                      @change="
                        selectTopMatch(
                          role.key,
                          roleDecisions[role.key].structureId,
                        )
                      "
                      class="ml-1 border border-gray-300 rounded px-2 py-0.5 text-xs"
                    >
                      <option
                        v-for="m in topMatches[role.key]"
                        :key="m.structure._id"
                        :value="m.structure._id"
                      >
                        {{ m.structure.name }} (Score {{ m.score.toFixed(2) }})
                      </option>
                    </select>
                    <span v-else class="ml-1 font-medium">{{
                      suggestedMatches[role.key]?.structure.name
                    }}</span>
                    <span class="text-xs text-gray-400 ml-1"
                      >(Score
                      {{ suggestedMatches[role.key]?.score.toFixed(2) }})</span
                    >
                  </span>
                  <span v-else class="text-red-500 text-xs"
                    >No matching suggestion</span
                  >
                </label>

                <label class="flex items-center gap-2">
                  <input
                    type="radio"
                    :name="'role-' + role.key"
                    :checked="roleDecisions[role.key]?.mode === 'existing'"
                    @change="setRoleMode(role.key, 'existing')"
                  />
                  <span>Choose existing:</span>
                  <select
                    v-model="roleDecisions[role.key].structureId"
                    :disabled="roleDecisions[role.key]?.mode !== 'existing'"
                    @change="
                      selectExistingStructure(
                        role.key,
                        roleDecisions[role.key].structureId,
                      )
                    "
                    class="ml-1 border border-gray-300 rounded px-2 py-0.5 text-xs flex-1"
                  >
                    <option value="">– Select –</option>
                    <option
                      v-for="ds in sortedDataStructures"
                      :key="ds._id"
                      :value="ds._id"
                    >
                      {{ ds.name }} ({{ ds.type }}/{{ ds.subType }})
                    </option>
                  </select>
                </label>

                <label class="flex items-center gap-2">
                  <input
                    type="radio"
                    :name="'role-' + role.key"
                    :checked="roleDecisions[role.key]?.mode === 'new'"
                    @change="setRoleMode(role.key, 'new')"
                  />
                  <span>Create new structure</span>
                </label>

                <label class="flex items-center gap-2">
                  <input
                    type="radio"
                    :name="'role-' + role.key"
                    :checked="roleDecisions[role.key]?.mode === 'unassigned'"
                    @change="setRoleMode(role.key, 'unassigned')"
                  />
                  <span>Leave unassigned</span>
                </label>
              </div>

              <div
                v-if="roleDecisions[role.key]?.mode === 'new'"
                class="mt-3 p-3 bg-gray-50 rounded-lg"
              >
                <div
                  v-if="referencesOfRole(role).length"
                  class="text-xs text-indigo-600 mb-2"
                >
                  Referenced: {{ referencesOfRole(role).join(", ") }}
                </div>
                <div class="grid grid-cols-2 gap-3 mb-2">
                  <div>
                    <label class="text-xs text-gray-500 block">Name</label>
                    <input
                      v-model="newStructureDrafts[role.key].name"
                      class="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                  </div>
                  <div>
                    <label class="text-xs text-gray-500 block"
                      >Type / Subtype</label
                    >
                    <div class="flex gap-1">
                      <input
                        type="number"
                        min="0"
                        v-model.number="newStructureDrafts[role.key].type"
                        class="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                      />
                      <input
                        type="number"
                        min="0"
                        v-model.number="newStructureDrafts[role.key].subType"
                        class="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                      />
                    </div>
                  </div>
                </div>
                <div class="mb-2">
                  <label class="text-xs text-gray-500 block">Description</label>
                  <textarea
                    v-model="newStructureDrafts[role.key].description"
                    rows="1"
                    class="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                  ></textarea>
                </div>
                <div>
                  <label class="text-xs text-gray-500 block mb-1">Fields</label>
                  <div
                    v-for="(field, idx) in newStructureDrafts[role.key].fields"
                    :key="idx"
                    class="flex gap-1 mb-1"
                  >
                    <input
                      v-model="field.name"
                      placeholder="name"
                      class="flex-1 border border-gray-300 rounded px-2 py-1 text-xs"
                    />
                    <input
                      v-model="field.displayName"
                      placeholder="display"
                      class="flex-1 border border-gray-300 rounded px-2 py-1 text-xs"
                    />
                    <select
                      v-model="field.type"
                      class="border border-gray-300 rounded px-2 py-1 text-xs"
                    >
                      <option value="string">string</option>
                      <option value="number">number</option>
                      <option value="boolean">boolean</option>
                      <option value="array">array</option>
                      <option value="object">object</option>
                    </select>
                    <input
                      v-model="field.items"
                      placeholder="items"
                      class="w-16 border border-gray-300 rounded px-2 py-1 text-xs"
                    />
                    <button
                      @click="removeRoleField(role.key, idx)"
                      class="text-red-500 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                  <button
                    @click="addRoleField(role.key)"
                    class="text-indigo-600 text-xs"
                  >
                    + Add field
                  </button>
                </div>
              </div>
            </div>

            <div class="flex justify-end gap-2 mt-4">
              <button
                @click="showRolesModal = false"
                class="btn-secondary text-sm"
                :disabled="roleModalInFlight"
              >
                Cancel
              </button>
              <button
                @click="confirmRolesReview"
                class="btn-primary text-sm"
                :disabled="roleModalInFlight"
              >
                {{ roleModalInFlight ? "⏳" : "✅ Apply" }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <!-- ── Ende Tab: Tools ──────────────────────────────── -->

      <!-- ── Tab: Strukturen ──────────────────────────────── -->
      <template v-if="activeTab === 'structures'">
        <StructureManager />
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useAuthStore } from "../stores/auth.js";
import { useToolsStore } from "../stores/toolsStore.js";
import {
  fetchManifest,
  validateManifest,
} from "../services/manifestService.js";
import {
  listStructures,
  createStructure,
  saveDocument,
  updateDocument,
  removeDocument,
} from "../services/docpouchService.js";
import StructureManager from "../components/StructureManager.vue";
import {
  findMatchesForRoles,
  findTopMatchesForRoles,
  normalizeManifestRoles,
  countUnassignedRoles,
  manifestRoleToFields,
  referencesOfRole,
  buildReferenceGraph,
  topologicalOrder,
  nextFreeType,
  readRoleKey,
} from "../utils/structureMatching.js";

const auth = useAuthStore();
const toolsStore = useToolsStore();

const TOOL_DOC_TYPE = 0;
const TOOL_DOC_SUBTYPE = 0;

const dataStructures = ref([]);
const editingTool = ref(null);
const showToolModal = ref(false);
const currentManifest = ref(null);
const manifestCheckInFlight = ref(false);
const manifestError = ref("");
const manifestVersion = ref("");
const manifestUnassigned = ref(null);
const manifestIconWarning = ref("");
const manifestRoles = ref([]);
const rolesReviewed = ref(false);
const roleDecisions = ref({});
const newStructureDrafts = ref({});
const suggestedMatches = ref({});
const topMatches = ref({});
const iconUploadError = ref("");
const saving = ref(false);

const toolForm = ref({
  name: "",
  description: "",
  url: "",
  responsible: "",
  icon: null,
  incomingDataStructureIDs: [],
  outgoingDataStructureIDs: [],
  assignments: {},
});

const showRolesModal = ref(false);
const roleModalError = ref("");
const roleModalInFlight = ref(false);

const activeTab = ref("tools");

const MAX_ICON_BYTES = 40 * 1024;
const MAX_ICON_DIMENSION = 256;

const sortedDataStructures = computed(() => {
  return [...dataStructures.value].sort((a, b) => {
    const at = a.type ?? 0;
    const bt = b.type ?? 0;
    if (at !== bt) return at - bt;
    const as = a.subType ?? 0;
    const bs = b.subType ?? 0;
    if (as !== bs) return as - bs;
    return (a.name || "").localeCompare(b.name || "");
  });
});

const requiresRolesReview = computed(
  () => manifestRoles.value.length > 0 && !rolesReviewed.value,
);

const ownStructureId = computed(() => {
  const name = toolForm.value.name?.trim();
  if (!name) return null;
  const s = dataStructures.value.find(
    (ds) =>
      ds.name?.toLowerCase() === name.toLowerCase() ||
      ds.title?.toLowerCase() === name.toLowerCase(),
  );
  return s?._id ?? null;
});

const incomingStructureOptions = computed(() => {
  // Incoming data must not include structures this tool generates itself:
  // exclude the name-matched structure and every assigned role structure.
  const ownIds = new Set(
    Object.values(toolForm.value.assignments || {})
      .map((a) => a?.structureId)
      .filter(Boolean),
  );
  if (ownStructureId.value) ownIds.add(ownStructureId.value);
  return sortedDataStructures.value.filter((ds) => !ownIds.has(ds._id));
});

// --- Tool CRUD ---

onMounted(async () => {
  await Promise.all([toolsStore.loadTools(), loadDataStructures()]);
});

async function loadDataStructures() {
  try {
    dataStructures.value = await listStructures();
  } catch (e) {
    console.error("Strukturen laden fehlgeschlagen:", e);
  }
}

function openAddTool() {
  editingTool.value = null;
  resetForm();
  showToolModal.value = true;
}

function editTool(tool) {
  editingTool.value = tool;
  resetForm();
  toolForm.value = {
    name: tool.name || "",
    description: tool.description || "",
    url: tool.toolUrl || "",
    responsible: tool.responsible || "",
    icon: tool.icon || null,
    incomingDataStructureIDs: tool.incomingDataStructureIDs || [],
    outgoingDataStructureIDs: tool.outgoingDataStructureIDs || [],
    assignments: tool.assignments || {},
  };
  if (tool.manifest) {
    currentManifest.value = tool.manifest;
    manifestRoles.value = normalizeManifestRoles(tool.manifest);
    manifestVersion.value = tool.manifest.version || "";
    manifestUnassigned.value = countUnassignedRoles(
      tool.manifest,
      toolForm.value.assignments,
    );
    rolesReviewed.value = manifestUnassigned.value === 0;
  }
  showToolModal.value = true;
}

async function deleteTool(tool) {
  if (!confirm(`Really delete "${tool.name}"?`)) return;
  try {
    await removeDocument(tool.docId);
    await toolsStore.loadTools();
  } catch (e) {
    console.error("Löschen fehlgeschlagen:", e);
  }
}

function resetForm() {
  currentManifest.value = null;
  manifestRoles.value = [];
  manifestError.value = "";
  manifestVersion.value = "";
  manifestUnassigned.value = null;
  manifestIconWarning.value = "";
  iconUploadError.value = "";
  rolesReviewed.value = false;
  roleDecisions.value = {};
  newStructureDrafts.value = {};
  suggestedMatches.value = {};
  topMatches.value = {};
  showRolesModal.value = false;
  toolForm.value = {
    name: "",
    description: "",
    url: "",
    responsible: "",
    icon: null,
    incomingDataStructureIDs: [],
    outgoingDataStructureIDs: [],
    assignments: {},
  };
}

function toggleIncoming(id) {
  const idx = toolForm.value.incomingDataStructureIDs.indexOf(id);
  if (idx === -1) toolForm.value.incomingDataStructureIDs.push(id);
  else toolForm.value.incomingDataStructureIDs.splice(idx, 1);
}

// --- Manifest ---

// Pre-fills the form icon from a manifest and surfaces limit violations as a
// warning (D7). Icon problems never block onboarding.
async function prefillManifestIcon(manifest) {
  const iconWarning = validateManifest(manifest).warnings.find((w) =>
    w.toLowerCase().includes("icon"),
  );
  manifestIconWarning.value = "";
  if (!manifest.icon || typeof manifest.icon !== "string") {
    manifestIconWarning.value = iconWarning || "";
    return;
  }
  const body = manifest.icon.startsWith("data:")
    ? manifest.icon.slice(manifest.icon.indexOf(",") + 1)
    : manifest.icon;
  if (!isBase64Icon(body)) {
    manifestIconWarning.value =
      iconWarning || "Manifest icon is not a usable image — it was ignored.";
    return;
  }
  if (base64ByteSize(body) > MAX_ICON_BYTES) {
    manifestIconWarning.value =
      "Manifest icon exceeds 40 KB — it was not taken over.";
    return;
  }
  try {
    const img = await loadImage(
      manifest.icon.startsWith("data:") ? manifest.icon : iconDataUrl(body),
    );
    if (Math.max(img.width, img.height) > MAX_ICON_DIMENSION) {
      manifestIconWarning.value = `Manifest icon exceeds ${MAX_ICON_DIMENSION} px — it was not taken over.`;
      return;
    }
  } catch {
    manifestIconWarning.value =
      "Manifest icon could not be decoded — it was not taken over.";
    return;
  }
  // Never overwrite a user-selected icon.
  if (!toolForm.value.icon) toolForm.value.icon = body;
  manifestIconWarning.value = iconWarning || "";
}

async function loadManifestFromUrl() {
  manifestError.value = "";
  manifestIconWarning.value = "";
  const url = toolForm.value.url?.trim();
  if (!url) return;

  manifestCheckInFlight.value = true;
  try {
    const manifest = await fetchManifest(url);
    currentManifest.value = manifest;
    await prefillManifestIcon(manifest);

    manifestRoles.value = normalizeManifestRoles(manifest);
    manifestVersion.value = manifest.version || "";

    if (manifest.tool) toolForm.value.name = manifest.tool;
    const fallbackDesc = manifest.roles?.[0]?.description || "";
    if (manifest.description || fallbackDesc)
      toolForm.value.description = manifest.description || fallbackDesc;

    if (dataStructures.value.length) {
      suggestedMatches.value = findMatchesForRoles(
        manifest,
        dataStructures.value,
      );
      topMatches.value = findTopMatchesForRoles(manifest, dataStructures.value);
    }

    for (const role of manifestRoles.value) {
      const roleKey = readRoleKey(role);
      if (!roleKey) continue;
      const match = suggestedMatches.value[roleKey];
      roleDecisions.value[roleKey] = match
        ? {
            mode: "suggested",
            structureId: match.structure._id,
            type: match.structure.type,
            subType: match.structure.subType,
            suggested: match,
          }
        : { mode: "unassigned", structureId: "" };
      newStructureDrafts.value[roleKey] = {
        name: role.key || roleKey,
        description: role.description || "",
        fields: manifestRoleToFields(role),
        type: nextFreeType(dataStructures.value.map((d) => d.type ?? 0)),
        subType: manifestRoles.value.findIndex(
          (r) => readRoleKey(r) === roleKey,
        ),
      };
    }

    manifestUnassigned.value = countUnassignedRoles(manifest, toolForm.value);
  } catch (e) {
    manifestError.value = e.message;
  } finally {
    manifestCheckInFlight.value = false;
  }
}

async function onToolUrlBlur() {
  if (!toolForm.value.url?.trim()) return;
  await loadManifestFromUrl();
}

// --- Role Review ---

function openRolesReview() {
  if (currentManifest.value) {
    if (dataStructures.value.length) {
      suggestedMatches.value = findMatchesForRoles(
        currentManifest.value,
        dataStructures.value,
      );
      topMatches.value = findTopMatchesForRoles(
        currentManifest.value,
        dataStructures.value,
      );
    }
    for (const role of manifestRoles.value) {
      const roleKey = readRoleKey(role);
      if (!roleKey) continue;
      if (!roleDecisions.value[roleKey]) {
        const match = suggestedMatches.value[roleKey];
        roleDecisions.value[roleKey] = match
          ? {
              mode: "suggested",
              structureId: match.structure._id,
              type: match.structure.type,
              subType: match.structure.subType,
              suggested: match,
            }
          : { mode: "unassigned", structureId: "" };
      }
      if (!newStructureDrafts.value[roleKey]) {
        newStructureDrafts.value[roleKey] = {
          name: role.key || roleKey,
          description: role.description || "",
          fields: manifestRoleToFields(role),
          type: nextFreeType(dataStructures.value.map((d) => d.type ?? 0)),
          subType: manifestRoles.value.findIndex(
            (r) => readRoleKey(r) === roleKey,
          ),
        };
      }
    }
  }
  roleModalError.value = "";
  showRolesModal.value = true;
}

function setRoleMode(roleKey, mode) {
  const current = roleDecisions.value[roleKey] || {
    mode: "unassigned",
    structureId: "",
  };
  const next = { ...current, mode };
  if (mode === "suggested") {
    const fromTop = topMatches.value[roleKey]?.find(
      (m) => m.structure._id === next.structureId,
    );
    const chosen =
      fromTop ?? current.suggested ?? topMatches.value[roleKey]?.[0];
    if (chosen) {
      next.structureId = chosen.structure._id;
      next.type = chosen.structure.type;
      next.subType = chosen.structure.subType;
      next.suggested = chosen;
    }
  } else if (mode === "existing") {
    const struct = dataStructures.value.find((d) => d._id === next.structureId);
    if (struct) {
      next.type = struct.type;
      next.subType = struct.subType;
    }
  } else if (mode === "unassigned") {
    next.structureId = "";
    delete next.type;
    delete next.subType;
  }
  roleDecisions.value[roleKey] = next;
}

function selectTopMatch(roleKey, structureId) {
  const match = topMatches.value[roleKey]?.find(
    (m) => m.structure._id === structureId,
  );
  if (!match) return;
  const current = roleDecisions.value[roleKey] || {
    mode: "unassigned",
    structureId: "",
  };
  roleDecisions.value[roleKey] = {
    ...current,
    mode: "suggested",
    structureId: match.structure._id,
    type: match.structure.type,
    subType: match.structure.subType,
    suggested: match,
  };
}

function selectExistingStructure(roleKey, structureId) {
  const struct = dataStructures.value.find((d) => d._id === structureId);
  roleDecisions.value[roleKey] = {
    mode: "existing",
    structureId,
    type: struct?.type,
    subType: struct?.subType,
  };
}

function addRoleField(roleKey) {
  newStructureDrafts.value[roleKey].fields.push({
    name: "",
    displayName: "",
    type: "string",
  });
}

function removeRoleField(roleKey, index) {
  newStructureDrafts.value[roleKey].fields.splice(index, 1);
}

function resolveReferenceForRole(roleKey, decisions, createdStructures) {
  if (decisions[roleKey]?.mode === "unassigned") return null;
  if (createdStructures[roleKey]) return createdStructures[roleKey]._id;
  if (decisions[roleKey]?.structureId) return decisions[roleKey].structureId;
  const existing = dataStructures.value.find((d) => d.name === roleKey);
  return existing?._id || null;
}

function buildCreatePayloadForRole(roleKey, decisions, createdStructures) {
  const draft = newStructureDrafts.value[roleKey];
  if (!draft) return [];
  return draft.fields
    .map((f) => {
      const cleanedName = (f.name || "").trim();
      if (!cleanedName) return null;
      const field = {
        name: cleanedName,
        displayName: f.displayName || cleanedName,
        type: f.type,
      };
      if (f.items) {
        const resolved = resolveReferenceForRole(
          f.items,
          decisions,
          createdStructures,
        );
        if (resolved) field.items = resolved;
        else field.items = f.items;
      }
      if (f.type === "object" && f.structure) {
        const resolved = resolveReferenceForRole(
          f.structure,
          decisions,
          createdStructures,
        );
        if (resolved) field.structure = resolved;
        else field.structure = f.structure;
      }
      return field;
    })
    .filter(Boolean);
}

async function confirmRolesReview() {
  if (!currentManifest.value) return;
  roleModalError.value = "";
  const decisions = roleDecisions.value;

  const newRoleKeys = manifestRoles.value
    .map((r) => readRoleKey(r))
    .filter((k) => decisions[k]?.mode === "new");

  const graph = buildReferenceGraph(manifestRoles.value);
  const filteredGraph = {};
  for (const key of newRoleKeys) {
    filteredGraph[key] = (graph[key] || []).filter((d) =>
      newRoleKeys.includes(d),
    );
  }
  const { order, cycle } = topologicalOrder(filteredGraph);
  if (cycle && cycle.length > 0) {
    roleModalError.value = `Cyclic dependency: ${cycle.join(" → ")}`;
    return;
  }

  roleModalInFlight.value = true;
  const createdStructures = {};
  try {
    for (const roleKey of order) {
      const fullFields = buildCreatePayloadForRole(
        roleKey,
        decisions,
        createdStructures,
      );
      if (!fullFields.length) {
        roleModalError.value = `At least one field is required for "${roleKey}".`;
        return;
      }
      const draft = newStructureDrafts.value[roleKey];
      const cleanedName = (draft?.name || roleKey).trim();
      if (!cleanedName) {
        roleModalError.value = `A name is required for "${roleKey}".`;
        return;
      }
      const draftType =
        typeof draft?.type === "number" && !Number.isNaN(draft.type)
          ? draft.type
          : nextFreeType(dataStructures.value.map((d) => d.type ?? 0));
      const draftSubType =
        typeof draft?.subType === "number" && !Number.isNaN(draft.subType)
          ? draft.subType
          : manifestRoles.value.findIndex((r) => readRoleKey(r) === roleKey);

      const created = await createStructure(
        cleanedName,
        fullFields,
        draftType,
        draftSubType,
        draft?.description || "",
      );
      // Trust the server response for the actual placement; only fall back to
      // the requested values when the server does not echo them.
      const finalStructure = {
        ...created,
        type: created?.type ?? draftType,
        subType: created?.subType ?? draftSubType,
        fields: created?.fields ?? fullFields,
      };
      createdStructures[roleKey] = finalStructure;
      roleDecisions.value[roleKey] = {
        mode: "new",
        structureId: finalStructure._id,
        type: finalStructure.type,
        subType: finalStructure.subType,
      };
    }
  } catch (e) {
    roleModalError.value = e?.message || "Error creating the structures";
    roleModalInFlight.value = false;
    return;
  } finally {
    roleModalInFlight.value = false;
  }

  const assignments = {};
  for (const role of manifestRoles.value) {
    const roleKey = readRoleKey(role);
    if (!roleKey) continue;
    const decision = decisions[roleKey];
    if (!decision || decision.mode === "unassigned" || !decision.structureId)
      continue;
    if (
      typeof decision.type !== "number" ||
      typeof decision.subType !== "number"
    )
      continue;
    assignments[roleKey] = {
      structureId: decision.structureId,
      type: decision.type,
      subType: decision.subType,
    };
  }
  toolForm.value.assignments = assignments;
  rolesReviewed.value = true;
  showRolesModal.value = false;
  if (currentManifest.value) {
    manifestUnassigned.value = countUnassignedRoles(
      currentManifest.value,
      toolForm.value,
    );
  }
  await loadDataStructures();
}

// --- Save ---

async function saveTool() {
  saving.value = true;
  iconUploadError.value = "";
  try {
    const assignmentStructureIds = Object.values(
      toolForm.value.assignments || {},
    )
      .map((a) => a?.structureId)
      .filter(Boolean);
    const outgoingIds = [
      ...new Set([
        ...(ownStructureId.value ? [ownStructureId.value] : []),
        ...assignmentStructureIds,
      ]),
    ];
    const toolData = {
      ...toolForm.value,
      outgoingDataStructureIDs: outgoingIds,
      id:
        editingTool.value?.id ||
        slugify(toolForm.value.name) + "-" + Date.now(),
      toolUrl: toolForm.value.url,
      manifest: currentManifest.value,
    };
    if (editingTool.value) {
      await updateDocument(editingTool.value.docId, {
        _id: editingTool.value.docId,
        content: toolData,
        type: TOOL_DOC_TYPE,
        subType: TOOL_DOC_SUBTYPE,
        title: `Tool — ${toolData.name}`,
        public: true,
      });
    } else {
      await saveDocument(
        toolData.name,
        TOOL_DOC_TYPE,
        TOOL_DOC_SUBTYPE,
        toolData,
      );
    }
    showToolModal.value = false;
    await toolsStore.loadTools();
  } catch (e) {
    iconUploadError.value = "Save failed: " + e.message;
  } finally {
    saving.value = false;
  }
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// --- Icon helpers ---

function isBase64Icon(icon) {
  if (!icon) return false;
  if (
    icon.startsWith("iVBORw0KGgo") ||
    icon.startsWith("/9j/") ||
    icon.startsWith("UklGR") ||
    icon.startsWith("R0lGOD")
  )
    return true;
  if (icon.length < 20) return false;
  try {
    atob(icon);
    return true;
  } catch {
    return false;
  }
}

function iconDataUrl(iconBase64) {
  if (!iconBase64) return "";
  const mime = inferMimeType(iconBase64);
  return `data:${mime};base64,${iconBase64}`;
}

function inferMimeType(base64) {
  if (base64.startsWith("iVBORw0KGgo")) return "image/png";
  if (base64.startsWith("/9j/")) return "image/jpeg";
  if (base64.startsWith("UklGR")) return "image/webp";
  if (base64.startsWith("R0lGOD")) return "image/gif";
  return "image/png";
}

function base64ByteSize(base64) {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function currentIconSizeLabel(iconBase64) {
  if (!iconBase64) return `0 B / ${formatBytes(MAX_ICON_BYTES)}`;
  return `${formatBytes(base64ByteSize(iconBase64))} / ${formatBytes(MAX_ICON_BYTES)}`;
}

async function handleToolIconUpload(event) {
  const input = event.target;
  const file = input.files?.[0];
  if (!file) return;
  iconUploadError.value = "";
  try {
    const base64 = await compressIconToBase64(file);
    if (base64ByteSize(base64) > MAX_ICON_BYTES)
      throw new Error("Icon too large after compression");
    toolForm.value.icon = base64;
  } catch (e) {
    toolForm.value.icon = null;
    iconUploadError.value = e.message || "Icon processing failed";
  }
  input.value = "";
}

function clearToolIcon() {
  toolForm.value.icon = null;
  iconUploadError.value = "";
}

async function compressIconToBase64(file) {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not available");

  let width = Math.max(1, Math.round(img.width));
  let height = Math.max(1, Math.round(img.height));
  let quality = 0.9;
  let best = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;

  for (let attempt = 0; attempt < 8; attempt++) {
    const scale = Math.min(1, MAX_ICON_DIMENSION / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));

    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const jpegBase64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    best = jpegBase64;
    if (base64ByteSize(jpegBase64) <= MAX_ICON_BYTES) return jpegBase64;

    quality = Math.max(0.4, quality - 0.1);
    width = Math.max(1, Math.round(width * 0.85));
    height = Math.max(1, Math.round(height * 0.85));
  }
  return best;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("File could not be read"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image could not be loaded"));
    img.src = src;
  });
}
</script>

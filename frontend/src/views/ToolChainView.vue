<template>
  <div class="flex gap-0" style="height: calc(100vh - 64px)">

    <!-- ══════════════════════════════════════════════════════════
         LINKE SPALTE: Reihenfolge + Inputs verwalten
    ═══════════════════════════════════════════════════════════════ -->
    <div class="w-80 flex-shrink-0 flex flex-col bg-white border-r border-gray-200">

      <!-- Header -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide">🔗 Toolchain</h2>
        <div class="flex gap-1">
          <button @click="downloadJson"
                  class="px-2 py-1 text-xs border border-gray-300 bg-white rounded hover:bg-gray-50">
            ⬇ JSON
          </button>
          <router-link to="/"
                       class="px-2 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700">
            ← Workspace
          </router-link>
        </div>
      </div>

      <!-- Kein Dokument -->
      <div v-if="!chainDoc" class="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
        <div class="text-4xl mb-3">🔗</div>
        <p class="text-sm font-medium">Noch keine Toolchain ausgeführt</p>
        <router-link to="/" class="mt-3 px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg">
          Zum Workspace
        </router-link>
      </div>

      <template v-else>

        <!-- Meta -->
        <div class="px-4 py-2 text-xs text-indigo-600 bg-indigo-50 border-b border-indigo-100">
          {{ formatDate(chainDoc.createdAt) }} · {{ orderedSteps.length }} Tools
        </div>

        <!-- ── SVG Flussdiagramm ── -->
        <div class="flex-1 overflow-y-auto">
          <svg :width="svgWidth" :height="svgLayout.totalHeight"
               :viewBox="`0 0 ${svgWidth} ${svgLayout.totalHeight}`"
               style="display:block">

            <defs>
              <marker id="tc-arrow" viewBox="0 0 10 10" refX="8" refY="5"
                      markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M2 1L8 5L2 9" fill="none" stroke="#94a3b8"
                      stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </marker>
            </defs>

            <!-- Verbindungslinien -->
            <g v-for="conn in svgLayout.connections" :key="conn.key">
              <path :d="conn.path" fill="none" stroke="#94a3b8"
                    stroke-width="1.5"
                    :marker-end="conn.noArrow ? '' : 'url(#tc-arrow)'"/>
            </g>

            <!-- Tool-Blöcke -->
            <g v-for="node in svgLayout.nodes" :key="node.instanceId"
               style="cursor:pointer"
               @click="activeChapter = node.idx">

              <!-- Block -->
              <rect :x="node.x" :y="node.y" :width="node.w" height="42" rx="8"
                    :fill="activeChapter === node.idx ? '#1e3a5f' : '#1e4976'"
                    :stroke="activeChapter === node.idx ? '#60a5fa' : '#2563a8'"
                    stroke-width="1.5"/>

              <!-- Tool-Name -->
              <text :x="node.x + node.w/2" :y="node.y + 22"
                    text-anchor="middle" dominant-baseline="central"
                    font-family="inherit" font-size="13" font-weight="500"
                    fill="white">{{ node.toolName }}</text>

              <!-- ↑↓ Buttons -->
              <text v-if="node.idx > 0"
                    :x="node.x + node.w - 14" :y="node.y + 13"
                    text-anchor="middle" font-size="9" fill="#93c5fd"
                    style="cursor:pointer; user-select:none"
                    @click.stop="moveStep(node.idx, -1)">▲</text>
              <text v-if="node.idx < orderedSteps.length - 1"
                    :x="node.x + node.w - 14" :y="node.y + 31"
                    text-anchor="middle" font-size="9" fill="#93c5fd"
                    style="cursor:pointer; user-select:none"
                    @click.stop="moveStep(node.idx, 1)">▼</text>
            </g>
          </svg>
        </div>

        <!-- Dokumente je Tool -->
        <div class="border-t border-gray-100 px-4 py-3">
          <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">📂 Dokumente</p>
          <div v-if="loadingDocs" class="text-xs text-gray-400 italic">Lade…</div>
          <div v-else>
            <div v-for="step in orderedSteps" :key="step.instanceId" class="flex items-start gap-2 py-0.5">
              <span class="text-xs font-medium text-indigo-600 w-24 flex-shrink-0 truncate">
                {{ step.toolName }}
              </span>
              <div class="flex-1">
                <div v-if="!docsByTool[step.toolName]?.length"
                     class="text-xs text-gray-300 italic">–</div>
                <div v-for="doc in docsByTool[step.toolName]" :key="doc._id"
                     class="text-xs text-blue-500 truncate">• {{ doc.title }}</div>
              </div>
            </div>
          </div>
        </div>

      </template>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         RECHTE SPALTE: Konsolidiertes Dokument (Wiedergabe)
    ═══════════════════════════════════════════════════════════════ -->
    <div class="flex-1 flex flex-col bg-gray-50">

      <!-- Header -->
      <div class="flex items-center justify-between px-5 py-3 bg-white border-b border-gray-200">
        <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          {{ showConsolidated ? '📋 Konsolidiertes Dokument' : '🔗 Verbindungen' }}
        </h2>
        <div class="flex gap-2 items-center">
          <button v-if="!showConsolidated" @click="showConsolidated = true" :disabled="!chainDoc"
                  class="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40">
            📋 Konsolidiertes Dokument
          </button>
          <button v-else @click="showConsolidated = false"
                  class="px-3 py-1.5 text-xs bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
            🔗 Verbindungen
          </button>

          <!-- Export Dropdown -->
          <div class="relative">
            <button @click="showExportMenu = !showExportMenu"
                    :disabled="!linkChains.length"
                    class="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg hover:bg-emerald-700
                           disabled:opacity-40 flex items-center gap-1">
              {{ exporting ? '⏳ ' + exporting + '…' : '⬇ Export' }}
              <span class="text-xs">▾</span>
            </button>
            <!-- Dropdown-Menü -->
            <div v-if="showExportMenu"
                 class="absolute right-0 top-8 bg-white border border-gray-200 rounded-xl shadow-lg
                        z-50 w-48 py-1 overflow-hidden">
              <button @click="doExport('docx')"
                      class="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left
                             hover:bg-gray-50 text-gray-700">
                <span class="text-blue-500 text-base">📝</span>
                <div>
                  <p class="font-medium">Word (.docx)</p>
                  <p class="text-gray-400">Formatiertes Dokument</p>
                </div>
              </button>
              <button @click="doExport('xlsx')"
                      class="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left
                             hover:bg-gray-50 text-gray-700">
                <span class="text-green-500 text-base">📊</span>
                <div>
                  <p class="font-medium">Excel (.xlsx)</p>
                  <p class="text-gray-400">Tabelle</p>
                </div>
              </button>
              <button @click="doExport('pdf')"
                      class="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left
                             hover:bg-gray-50 text-gray-700">
                <span class="text-red-500 text-base">📄</span>
                <div>
                  <p class="font-medium">PDF</p>
                  <p class="text-gray-400">Druckfertig, A4</p>
                </div>
              </button>
              <button @click="doExport('md')"
                      class="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left
                             hover:bg-gray-50 text-gray-700">
                <span class="text-gray-500 text-base">📋</span>
                <div>
                  <p class="font-medium">Markdown (.md)</p>
                  <p class="text-gray-400">Für Notion, Obsidian etc.</p>
                </div>
              </button>
            </div>
            <!-- Klick ausserhalb schliesst Menü -->
            <div v-if="showExportMenu"
                 class="fixed inset-0 z-40"
                 @click="showExportMenu = false"></div>
          </div>

          <button @click="saveToDocPouch" :disabled="saving || !chainDoc"
                  class="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40">
            {{ saving ? '⏳ Speichern…' : '💾 In DocPouch speichern' }}
          </button>
        </div>
      </div>

      <!-- Feedback -->
      <div v-if="saveMsg"
           :class="saveMsgType === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'"
           class="text-xs px-5 py-2 border-b border-gray-200">
        {{ saveMsg }}
      </div>

      <!-- Kein Dokument -->
      <div v-if="!chainDoc" class="flex-1 flex items-center justify-center text-gray-400 text-sm">
        Toolchain ausführen um das Dokument zu sehen
      </div>

      <!-- Konsolidiertes Dokument: Verbindungsketten -->
      <div v-else-if="showConsolidated" class="flex-1 overflow-y-auto p-5 space-y-3">
        <div v-if="!allLinks.length" class="flex flex-col items-center justify-center mt-12 gap-3">
          <p class="text-sm text-gray-400 italic text-center">
            Noch keine Verbindungen erstellt.
          </p>
          <button @click="showConsolidated = false"
                  class="px-4 py-2 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            🔗 Zu Verbindungen wechseln
          </button>
        </div>
        <template v-else>
          <!-- Verbindungsketten als Tabellen -->
          <div v-for="(chain, ci) in linkChains" :key="ci"
               class="bg-white border border-gray-200 rounded-xl overflow-hidden">

            <!-- Kettenkopf -->
            <div class="px-4 py-2 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
              <span class="text-xs font-semibold text-indigo-700">Verbindungskette {{ ci + 1 }}</span>
              <button @click="showConsolidated = false"
                      class="text-xs text-indigo-400 hover:text-indigo-700 px-2 py-0.5 rounded hover:bg-indigo-100"
                      title="Verbindung hinzufügen oder bearbeiten">
                + Bearbeiten
              </button>
            </div>

            <!-- Tabelle -->
            <table class="w-full text-xs">
              <thead>
              <tr class="bg-gray-50 border-b border-gray-100">
                <th class="text-left px-4 py-2 text-gray-500 font-semibold w-32">Tool</th>
                <th class="text-left px-4 py-2 text-gray-500 font-semibold w-28">Feld</th>
                <th class="text-left px-4 py-2 text-gray-500 font-semibold">Inhalt</th>
                <th class="w-16"></th>
              </tr>
              </thead>
              <tbody>

              <!-- Startknoten: erster Input -->
              <tr class="border-b border-gray-50 hover:bg-orange-50 transition-colors">
                <td class="px-4 py-2.5 align-top">
                  <router-link
                      v-if="toolLink(chain[0].inputTool, chain[0].inputDocId)"
                      :to="toolLink(chain[0].inputTool, chain[0].inputDocId)"
                      class="font-semibold text-orange-600 hover:text-orange-800 hover:underline">
                    {{ chain[0].inputTool }}
                  </router-link>
                  <span v-else class="font-semibold text-orange-600">{{ chain[0].inputTool }}</span>
                  <div v-if="firstDoc(chain[0].inputTool)" class="text-gray-400 truncate max-w-28 mt-0.5">
                    {{ firstDoc(chain[0].inputTool).title }}
                  </div>
                </td>
                <td class="px-4 py-2.5 align-top font-medium text-gray-600">
                  {{ chain[0].inputKey }}
                </td>
                <td class="px-4 py-2.5 align-top text-gray-500 break-words">
                  {{ getFieldValue(chain[0].inputDocId, chain[0].inputKey) }}
                </td>
                <td class="px-4 py-2.5 align-top text-right"></td>
              </tr>

              <!-- Folgeknoten: Output jedes Links -->
              <template v-for="(link, li) in chain" :key="li">
                <!-- Output-Zeile (Pfeil-Info als Tooltip auf Feld-Zelle) -->
                <tr class="border-b border-gray-50 hover:bg-blue-50 transition-colors group">
                  <td class="px-4 py-2.5 align-top">
                    <router-link
                        v-if="toolLink(link.toolName, link.outputDocId)"
                        :to="toolLink(link.toolName, link.outputDocId)"
                        class="font-semibold text-blue-600 hover:text-blue-800 hover:underline">
                      {{ link.toolName }}
                    </router-link>
                    <span v-else class="font-semibold text-blue-600">{{ link.toolName }}</span>
                    <div v-if="firstDoc(link.toolName)" class="text-gray-400 truncate max-w-28 mt-0.5">
                      {{ firstDoc(link.toolName).title }}
                    </div>
                  </td>
                  <td class="px-4 py-2.5 align-top font-medium text-gray-600"
                      :title="`↓ ${link.inputKey} → ${link.outputKey}`">
                    {{ link.outputKey }}
                    <span class="text-indigo-300 text-xs ml-1">ℹ</span>
                  </td>
                  <td class="px-4 py-2.5 align-top text-gray-500 break-words">
                    {{ getFieldValue(link.outputDocId, link.outputKey) }}
                  </td>
                  <!-- Aktionen: Delete + Update -->
                  <td class="px-2 py-2.5 align-top text-right">
                    <div class="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <!-- Update = löschen + Verbindungsansicht öffnen -->
                      <button @click="editLink(link)"
                              title="Verknüpfung bearbeiten (löschen und neu erstellen)"
                              class="px-1.5 py-0.5 text-xs text-yellow-600 hover:text-yellow-800
                                       bg-yellow-50 hover:bg-yellow-100 rounded border border-yellow-200">
                        ✏️
                      </button>
                      <!-- Delete -->
                      <button @click="removeLink(link)"
                              title="Verknüpfung löschen"
                              class="px-1.5 py-0.5 text-xs text-red-500 hover:text-red-700
                                       bg-red-50 hover:bg-red-100 rounded border border-red-200">
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              </template>

              </tbody>
            </table>

          </div>
        </template>
      </div>

      <!-- Verbindungen: Kapitel-Tabs + Input-Output-Tabellen -->
      <div v-else class="flex-1 flex flex-col overflow-hidden">

        <!-- Kapitel-Tabs (nur Anzeige, Reihenfolge kommt von links) -->
        <div class="flex gap-0 px-4 pt-3 flex-wrap border-b border-gray-200 bg-white">
          <button v-for="(step, idx) in orderedSteps" :key="step.instanceId"
                  @click="activeChapter = idx"
                  class="px-3 py-1.5 text-xs border border-b-0 rounded-t-lg mr-1 transition-colors"
                  :class="activeChapter === idx
                    ? 'bg-white border-gray-300 text-indigo-700 font-semibold'
                    : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'">
            {{ idx + 1 }}. {{ step.toolName }}
          </button>
        </div>

        <!-- Kapitel-Inhalt -->
        <div v-if="currentStep" class="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4">

          <!-- Kapitel-Kopf -->
          <div class="flex items-center gap-3">
            <h3 class="text-lg font-bold text-gray-900">{{ currentStep.toolName }}</h3>
            <span class="text-xs text-gray-400">{{ currentStep.description }}</span>
            <div class="ml-auto flex gap-1">
              <button @click="activeChapter--" :disabled="activeChapter === 0"
                      class="px-2 py-1 text-xs bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-30">
                ← Vorher
              </button>
              <button @click="activeChapter++" :disabled="activeChapter >= orderedSteps.length - 1"
                      class="px-2 py-1 text-xs bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-30">
                Nachher →
              </button>
            </div>
          </div>

          <!-- ── Für jeden Input-Step eine eigene Tabelle ── -->
          <div v-for="inStep in currentInputSteps" :key="inStep.toolName"
               class="bg-white border border-gray-200 rounded-xl overflow-hidden">

            <!-- Tabellen-Kopf -->
            <div class="flex items-center gap-2 px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs">
              <span class="font-semibold text-orange-600">{{ inStep.toolName }}</span>
              <span class="text-gray-400">→</span>
              <span class="font-semibold text-blue-600">{{ currentStep.toolName }}</span>
            </div>

            <div class="grid grid-cols-2 divide-x divide-gray-100 min-w-0">

              <!-- Links: Input-Dokumente -->
              <div class="p-3">
                <p class="text-xs font-semibold text-orange-500 uppercase tracking-wide mb-2">
                  ◀ {{ inStep.toolName }}
                </p>
                <div v-if="!(docsByTool[inStep.toolName] ?? []).length"
                     class="text-xs text-gray-400 italic">Keine Dokumente</div>
                <div v-for="doc in (docsByTool[inStep.toolName] ?? [])" :key="doc._id" class="mb-3">
                  <p class="text-xs font-medium text-gray-500 mb-1 truncate">{{ doc.title }}</p>
                  <div v-for="(val, key) in parseContent(doc)" :key="key"
                       class="flex items-start gap-1 py-1 px-2 rounded cursor-pointer text-xs
                              border border-transparent hover:bg-orange-50 hover:border-orange-200"
                       :class="isPending('input', doc._id, key)  ? 'bg-orange-100 border-orange-300' :
                               isLinked('input', doc._id, key)   ? 'bg-orange-50 border-orange-200' : ''"
                       @click="toggleLink('input', doc._id, key, currentStep.toolName)">
                    <span class="text-orange-400 flex-shrink-0">•</span>
                    <span class="flex-1 min-w-0">
                      <strong class="text-gray-600">{{ key }}:</strong>
                      <span class="text-gray-500 ml-1">{{ formatVal(val) }}</span>
                    </span>
                    <span v-if="isPending('input', doc._id, key)" class="text-orange-400 ml-1">●</span>
                    <span v-else-if="isLinked('input', doc._id, key)" class="text-orange-400 ml-1">🔗</span>
                  </div>
                </div>
              </div>

              <!-- Rechts: Aktuelles Tool -->
              <div class="p-3">
                <p class="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-2">
                  ▶ {{ currentStep.toolName }}
                </p>
                <div v-if="!currentDocs.length" class="text-xs text-gray-400 italic">Keine Dokumente</div>
                <div v-for="doc in currentDocs" :key="doc._id" class="mb-3">
                  <p class="text-xs font-medium text-gray-500 mb-1 truncate">{{ doc.title }}</p>
                  <div v-for="(val, key) in parseContent(doc)" :key="key"
                       class="flex items-start gap-1 py-1 px-2 rounded cursor-pointer text-xs
                              border border-transparent hover:bg-blue-50 hover:border-blue-200"
                       :class="isPending('output', doc._id, key) ? 'bg-blue-100 border-blue-300' :
                               isLinked('output', doc._id, key)  ? 'bg-blue-50 border-blue-200' : ''"
                       @click="toggleLink('output', doc._id, key, currentStep.toolName)">
                    <span class="text-blue-400 flex-shrink-0">•</span>
                    <span class="flex-1 min-w-0">
                      <strong class="text-gray-600">{{ key }}:</strong>
                      <span class="text-gray-500 ml-1">{{ formatVal(val) }}</span>
                    </span>
                    <span v-if="isPending('output', doc._id, key)" class="text-blue-400 ml-1">●</span>
                    <span v-else-if="isLinked('output', doc._id, key)" class="text-blue-400 ml-1">🔗</span>
                  </div>
                </div>
              </div>

            </div>

            <!-- Verknüpfungen für diesen Input-Step -->
            <div class="border-t border-gray-100 px-3 py-2 bg-gray-50">
              <div v-if="linksForInput(inStep.toolName).length" class="space-y-0.5">
                <p class="text-xs font-semibold text-gray-400 uppercase mb-1">
                  🔗 {{ linksForInput(inStep.toolName).length }} Verknüpfung(en)
                </p>
                <div v-for="(link, i) in linksForInput(inStep.toolName)" :key="i"
                     class="flex items-center gap-2 text-xs">
                  <span class="text-orange-600 font-medium">{{ link.inputKey }}</span>
                  <span class="text-gray-300">→</span>
                  <span class="text-blue-600 font-medium">{{ link.outputKey }}</span>
                  <button @click="removeLink(link)"
                          class="ml-auto text-red-300 hover:text-red-500">✕</button>
                </div>
              </div>
              <p v-else class="text-xs text-gray-400 italic">
                Feld links wählen, dann rechts – Verknüpfung wird erstellt
              </p>
            </div>
          </div>

          <!-- Startpunkt: kein Input -->
          <div v-if="!currentInputSteps.length"
               class="bg-white border border-gray-200 rounded-xl p-4">
            <p class="text-xs text-gray-400 italic mb-3">Startpunkt – kein Input aus vorherigem Tool</p>
            <p class="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-2">
              ▶ {{ currentStep.toolName }} – Dokumente
            </p>
            <div v-if="!currentDocs.length" class="text-xs text-gray-400 italic">Keine Dokumente</div>
            <div v-for="doc in currentDocs" :key="doc._id" class="mb-2">
              <p class="text-xs font-medium text-gray-500 mb-1">{{ doc.title }}</p>
              <div v-for="(val, key) in parseContent(doc)" :key="key"
                   class="flex items-start gap-1 py-0.5 px-2 text-xs">
                <span class="text-blue-400">•</span>
                <span>
                  <strong class="text-gray-600">{{ key }}:</strong>
                  <span class="text-gray-500 ml-1">{{ formatVal(val) }}</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Nächster Übergang -->
          <div v-if="nextStep"
               class="flex items-center gap-3 px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-sm">
            <span class="text-gray-500 text-xs">Nächster Übergang:</span>
            <span class="font-semibold text-indigo-700">{{ currentStep.toolName }}</span>
            <span class="text-indigo-400 font-bold">→</span>
            <span class="font-semibold text-indigo-700">{{ nextStep.toolName }}</span>
            <button @click="activeChapter++"
                    class="ml-auto px-3 py-1 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              Weiter →
            </button>
          </div>

        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToolchainStore } from '@/stores/toolchainStore.js'
import { loadDocuments, saveDocument } from '@/services/docpouchService.js'
import { STRUCTURES } from '@/services/setupDocPouch.js'
import { exportMarkdown, exportExcel, exportWord, exportPDF } from '@/services/exportService.js'

const store = useToolchainStore()
const { chainDoc } = storeToRefs(store)

// ── Maps ─────────────────────────────────────────────────────
const docTypeMap = {}
STRUCTURES.forEach(s => {
  const toolName = s.name === 'VisionMissionValues' ? 'Vision' :
                   s.name === 'DistanceCore' ? 'DistanceCore' :
                   s.name === 'SysConsens' ? 'SysConsens' :
                   s.name
  docTypeMap[toolName] = { type: s.type, subType: s.subType }
})

const toolRouteMap = {
  'Vision':       '/vision',
  'SWOT':         '/swot',
  'PESTEL':       '/pestel',
  'TOWS':         '/tows',
  'Scoring':      '/scoring',
  'DistanceCore': '/distancecore',
  'SysConsens':   '/sysconsens',
}

// Gibt Route für Tool zurück, mit optionaler docId als Query-Parameter
const toolLink = (toolName, docId = null) => {
  const route = toolRouteMap[toolName]
  if (!route) return null
  return docId ? { path: route, query: { docId } } : { path: route }
}

// Erstes Dokument eines Tools (für den Link)
const firstDoc = (toolName) => (docsByTool.value[toolName] ?? [])[0] ?? null

// ── State ─────────────────────────────────────────────────────
const docsByTool    = ref({})
const loadingDocs   = ref(false)
const activeChapter = ref(0)
const saving        = ref(false)
const saveMsg       = ref('')
const saveMsgType   = ref('ok')
const allLinks      = ref([])           // { toolName, inputTool, inputDocId, inputKey, outputDocId, outputKey }
const pendingInput  = ref(null)         // { docId, key }
const pendingOutput = ref(null)         // { docId, key }
const showConsolidated = ref(false)     // Umschalter: Verbindungen ↔ Konsolidiertes Dokument
const showExportMenu   = ref(false)     // Export-Dropdown
const exporting        = ref('')        // aktuell laufender Export (für Ladeindikator)

// ── SVG Layout ────────────────────────────────────────────────
// Alle Tools untereinander, rechtsbündig.
// Ein Tool das mehrere Inputs hat → seine QUELLEN werden schmaler
// (damit links Platz für eine durchgehende vertikale Linie bleibt).
// Alle Verbindungslinien sind vertikal.
const svgWidth = 260

const svgLayout = computed(() => {
  const steps = orderedSteps.value
  const conns = chainDoc.value?.connections ?? []
  if (!steps.length) return { nodes: [], connections: [], totalHeight: 60 }

  const BH       = 42    // Block-Höhe
  const GAP      = 44    // Abstand zwischen Blöcken
  const RIGHT    = svgWidth - 16   // rechter Rand
  const LEFT     = 16    // linker Rand volle Blöcke
  const LINE_GAP = 20    // Abstand zwischen gestaffelten Seitenlinien

  const idxOf = {}
  steps.forEach((s, i) => idxOf[s.toolName] = i)

  // Überspringende vs. direkte Verbindungen trennen
  const skipConns   = []
  const normalConns = []
  for (const c of conns) {
    const fi = idxOf[c.from]
    const ti = idxOf[c.to]
    if (fi === undefined || ti === undefined) continue
    if (ti - fi > 1) skipConns.push({ ...c, fi, ti })
    else             normalConns.push({ ...c, fi, ti })
  }

  // Längste Linien ganz links (überspringen die meisten Steps)
  skipConns.sort((a, b) => (b.ti - b.fi) - (a.ti - a.fi))

  // Jeder überspringenden Verbindung eine x-Position zuweisen
  const lineXOf = {}
  skipConns.forEach((c, i) => {
    lineXOf[`${c.from}->${c.to}`] = LEFT + 8 + i * LINE_GAP
  })

  // Für jeden Step: wie viele Seitenlinien laufen links daran vorbei?
  const linesLeft = new Array(steps.length).fill(0)
  for (const c of skipConns) {
    for (let k = c.fi + 1; k < c.ti; k++) linesLeft[k]++
  }

  // Nodes: linker Rand = LEFT + (Anzahl Linien links × LINE_GAP)
  const nodes = []
  let y = 16
  for (let i = 0; i < steps.length; i++) {
    const leftX = LEFT + linesLeft[i] * LINE_GAP
    nodes.push({
      instanceId: steps[i].instanceId,
      toolName:   steps[i].toolName,
      idx: i,
      x: leftX, y,
      w: RIGHT - leftX,
    })
    y += BH + GAP
  }

  // Verbindungslinien aufbauen
  const connections = []
  const drawnFrom   = new Set()

  // 1) Überspringende Verbindungen: eigene vertikale Seitenlinie
  for (const c of skipConns) {
    const fn = nodes[c.fi]
    const tn = nodes[c.ti]
    if (!fn || !tn) continue
    drawnFrom.add(c.from)
    const lx = lineXOf[`${c.from}->${c.to}`]
    // Senkrechte Linie
    connections.push({
      key:  `skip-${c.from}->${c.to}`,
      path: `M ${lx} ${fn.y + BH} L ${lx} ${tn.y - 6}`,
    })
    // Horizontaler Abzweig vom From-Block zur Linie
    connections.push({
      key:      `skip-h1-${c.from}`,
      path:     `M ${fn.x} ${fn.y + BH/2} L ${lx} ${fn.y + BH/2}`,
      noArrow:  true,
    })
    // Horizontaler Abzweig von der Linie zum To-Block
    connections.push({
      key:      `skip-h2-${c.to}`,
      path:     `M ${lx} ${tn.y + BH/2} L ${tn.x} ${tn.y + BH/2}`,
      noArrow:  true,
    })
  }

  // 2) Direkte Verbindungen: vertikal durch Mitte des Ziel-Blocks
  for (const c of normalConns) {
    const fn = nodes[c.fi]
    const tn = nodes[c.ti]
    if (!fn || !tn) continue
    drawnFrom.add(c.from)
    const x = tn.x + tn.w / 2
    connections.push({
      key:  `norm-${c.from}->${c.to}`,
      path: `M ${x} ${fn.y + BH} L ${x} ${tn.y - 6}`,
    })
  }

  // 3) Sequentielle Verbindungen (keine explizite Conn vorhanden)
  for (let i = 0; i < nodes.length - 1; i++) {
    const cur  = nodes[i]
    const next = nodes[i + 1]
    if (drawnFrom.has(cur.toolName)) continue
    if (conns.some(c => c.from === cur.toolName)) continue
    const x = next.x + next.w / 2
    connections.push({
      key:  `seq-${i}`,
      path: `M ${x} ${cur.y + BH} L ${x} ${next.y - 6}`,
    })
  }

  const totalHeight = Math.max(...nodes.map(n => n.y + BH)) + 24
  return { nodes, connections, totalHeight }
})

// ── Reihenfolge ───────────────────────────────────────────────
const orderedSteps = ref([])
watch(chainDoc, (doc) => {
  if (doc) orderedSteps.value = [...doc.steps]
}, { immediate: true })

const moveStep = (idx, dir) => {
  const arr = [...orderedSteps.value]
  const t = idx + dir
  if (t < 0 || t >= arr.length) return
      ;[arr[idx], arr[t]] = [arr[t], arr[idx]]
  orderedSteps.value = arr
  activeChapter.value = t
}

// ── Computed ──────────────────────────────────────────────────
const currentStep = computed(() => orderedSteps.value[activeChapter.value] ?? null)
const nextStep    = computed(() => orderedSteps.value[activeChapter.value + 1] ?? null)

// Alle Input-Steps für ein Tool aus den Verbindungen im chainDoc
const getInputSteps = (toolName) => {
  if (!chainDoc.value) return []
  const incomingNames = chainDoc.value.connections
      .filter(c => c.to === toolName)
      .map(c => c.from)
  return incomingNames
      .map(name => chainDoc.value.steps.find(s => s.toolName === name))
      .filter(Boolean)
}

// Input-Steps für das aktive Kapitel
const currentInputSteps = computed(() =>
    currentStep.value ? getInputSteps(currentStep.value.toolName) : []
)

const currentDocs = computed(() =>
    docsByTool.value[currentStep.value?.toolName] ?? []
)

// Verknüpfungen gefiltert nach aktuellem Tool + Input-Tool
const linksForInput = (inputToolName) =>
    allLinks.value.filter(
        l => l.toolName === currentStep.value?.toolName && l.inputTool === inputToolName
    )

// ── Dokumente laden ───────────────────────────────────────────
const loadAllDocs = async () => {
  if (!chainDoc.value) return
  loadingDocs.value = true
  for (const step of chainDoc.value.steps) {
    const dt = docTypeMap[step.toolName]
    if (dt) {
      try {
        docsByTool.value[step.toolName] = await loadDocuments(dt.type, dt.subType)
      } catch {
        docsByTool.value[step.toolName] = []
      }
    } else {
      docsByTool.value[step.toolName] = []
    }
  }
  loadingDocs.value = false
}

onMounted(loadAllDocs)
watch(chainDoc, loadAllDocs)

// ── Verknüpfungs-Logik ────────────────────────────────────────
const toggleLink = (side, docId, key, toolName) => {
  if (side === 'input') {
    if (pendingInput.value?.docId === docId && pendingInput.value?.key === key) {
      pendingInput.value = null
    } else {
      pendingInput.value = { docId, key }
    }
  } else {
    if (pendingOutput.value?.docId === docId && pendingOutput.value?.key === key) {
      pendingOutput.value = null
    } else {
      pendingOutput.value = { docId, key }
    }
  }
  // Beide gewählt → Verknüpfung erstellen
  if (pendingInput.value && pendingOutput.value) {
    // Input-Tool aus Dokument-ID ermitteln
    const inputTool = currentInputSteps.value.find(s =>
        (docsByTool.value[s.toolName] ?? []).some(d => d._id === pendingInput.value.docId)
    )?.toolName ?? ''
    allLinks.value.push({
      toolName,
      inputTool,
      inputDocId:  pendingInput.value.docId,
      inputKey:    pendingInput.value.key,
      outputDocId: pendingOutput.value.docId,
      outputKey:   pendingOutput.value.key,
    })
    pendingInput.value  = null
    pendingOutput.value = null
  }
}

const isPending = (side, docId, key) => {
  if (side === 'input')  return pendingInput.value?.docId  === docId && pendingInput.value?.key  === key
  if (side === 'output') return pendingOutput.value?.docId === docId && pendingOutput.value?.key === key
  return false
}

const isLinked = (side, docId, key) => {
  if (side === 'input')  return allLinks.value.some(l => l.inputDocId  === docId && l.inputKey  === key)
  if (side === 'output') return allLinks.value.some(l => l.outputDocId === docId && l.outputKey === key)
  return false
}

// Verbindungsketten: alle Pfade durch den Link-Graphen (DFS)
// Ein Knoten (toolName + outputDocId + outputKey) kann in mehreren Ketten vorkommen.
// Startpunkte: Links die von keinem anderen Link als Output verwendet werden.
const linkChains = computed(() => {
  const links = allLinks.value
  if (!links.length) return []

  // Hilfsfunktion: Finde alle Links die an einem Output-Punkt weiterführen
  // "Weiterführen" = nächster Link hat inputTool === current.toolName
  //                  UND inputDocId === current.outputDocId
  //                  UND inputKey   === current.outputKey
  const findNext = (link) =>
      links.filter(l =>
          l.inputTool   === link.toolName   &&
          l.inputDocId  === link.outputDocId &&
          l.inputKey    === link.outputKey
      )

  // Startpunkte: Links die selbst kein Folgeglied eines anderen sind
  const isFollower = (link) =>
      links.some(l =>
          l.toolName   === link.inputTool   &&
          l.outputDocId === link.inputDocId  &&
          l.outputKey   === link.inputKey
      )

  const startLinks = links.filter(l => !isFollower(l))

  // DFS: von jedem Startpunkt alle möglichen Pfade aufbauen
  const chains = []

  const dfs = (link, path) => {
    const next = findNext(link)
    if (next.length === 0) {
      // Endpunkt → Kette abgeschlossen
      chains.push([...path])
    } else {
      for (const n of next) {
        dfs(n, [...path, n])
      }
    }
  }

  for (const start of startLinks) {
    dfs(start, [start])
  }

  // Falls keine Startpunkte gefunden (Zyklen): alle Links als eigene Kette
  if (!chains.length) {
    links.forEach(l => chains.push([l]))
  }

  return chains
})

// Feldwert aus docsByTool anhand docId + key ermitteln
const getFieldValue = (docId, key) => {
  for (const docs of Object.values(docsByTool.value)) {
    const doc = docs.find(d => d._id === docId)
    if (doc) {
      const parsed = (() => {
        try {
          const c = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
          const r = {}
          for (const [k, v] of Object.entries(c)) {
            if (k === 'structureID') continue
            if (k === 'structuredData' && typeof v === 'object' && !Array.isArray(v)) Object.assign(r, v)
            else r[k] = v
          }
          return r
        } catch { return {} }
      })()
      const val = parsed[key]
      if (val === undefined) return '—'
      return Array.isArray(val)
          ? val.slice(0, 2).join(', ') + (val.length > 2 ? ` +${val.length - 2}` : '')
          : String(val).slice(0, 80)
    }
  }
  return '—'
}

const removeLink = (link) => {
  const i = allLinks.value.indexOf(link)
  if (i !== -1) allLinks.value.splice(i, 1)
}

// Update = Delete + zur Verbindungsansicht wechseln
// Der Benutzer sieht die gelöschte Verknüpfung und erstellt sie neu
const editLink = (link) => {
  removeLink(link)
  showConsolidated.value = false
  // Aktives Kapitel auf das Tool setzen das bearbeitet wird
  const idx = orderedSteps.value.findIndex(s => s.toolName === link.toolName)
  if (idx !== -1) activeChapter.value = idx
}

// ── Speichern ─────────────────────────────────────────────────
const saveToDocPouch = async () => {
  saving.value = true
  try {
    const content = JSON.stringify({
      orderedSteps: orderedSteps.value,
      connections:  chainDoc.value.connections,
      links:        allLinks.value,
      savedAt:      new Date().toISOString(),
    })
    const title = `Toolchain-Konsolidiert-${new Date().toISOString().slice(0, 10)}`
    await saveDocument(title, 99, 1, content)
    showSaveMsg('✅ Gespeichert: ' + title, 'ok')
  } catch (e) {
    showSaveMsg('❌ Fehler: ' + e.message, 'error')
  } finally {
    saving.value = false
  }
}

const showSaveMsg = (text, type) => {
  saveMsg.value = text; saveMsgType.value = type
  setTimeout(() => { saveMsg.value = '' }, 4000)
}

// ── Export ────────────────────────────────────────────────────
const filename = () => `toolchain-${new Date().toISOString().slice(0, 10)}`

const doExport = async (format) => {
  showExportMenu.value = false
  exporting.value = format
  try {
    const gfv = (docId, key) => getFieldValue(docId, key)
    if (format === 'md')   await exportMarkdown(linkChains.value, gfv, filename())
    if (format === 'xlsx') await exportExcel(linkChains.value, gfv, filename())
    if (format === 'docx') await exportWord(linkChains.value, gfv, filename())
    if (format === 'pdf')  await exportPDF(linkChains.value, gfv, filename())
  } catch (e) {
    console.error('Export fehlgeschlagen:', e)
    showSaveMsg('❌ Export fehlgeschlagen: ' + (e.message ?? e), 'error')
  } finally {
    exporting.value = ''
  }
}

// ── Hilfsfunktionen ───────────────────────────────────────────
const parseContent = (doc) => {
  if (!doc?.content) return {}
  try {
    const c = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
    const result = {}
    for (const [k, v] of Object.entries(c)) {
      if (k === 'structureID') continue
      if (k === 'structuredData' && typeof v === 'object' && !Array.isArray(v))
        Object.assign(result, v)
      else result[k] = v
    }
    return result
  } catch { return {} }
}

const formatVal = (val) => {
  if (Array.isArray(val)) return val.slice(0, 2).join(', ') + (val.length > 2 ? ` +${val.length - 2}` : '')
  if (typeof val === 'string') return val.length > 60 ? val.slice(0, 60) + '…' : val
  return String(val ?? '—')
}

const formatDate = (iso) => iso
    ? new Date(iso).toLocaleString('de-CH', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })
    : ''

const downloadJson = () => {
  const blob = new Blob([JSON.stringify({ orderedSteps: orderedSteps.value, links: allLinks.value }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = `toolchain-${new Date().toISOString().slice(0,10)}.json`; a.click()
}
</script>
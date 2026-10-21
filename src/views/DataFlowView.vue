<template>
  <div class="px-6 py-6 space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">🔀 Data Flow</h2>
      <p class="text-sm text-gray-500 mt-1">
        Tick the fields of a source tool that flow into the next tool as input.
        Forwarded data keeps flowing all the way down the chain.
      </p>
      <label class="inline-flex items-center gap-1.5 text-xs text-gray-600 mt-2">
        <input type="checkbox" v-model="hideMeta" /> Hide metadata fields (name, desc, title, …)
      </label>
      <Tooltip text="Rebuild the PawCam example toolchain: 6 linked tools, connections, data-flow mappings and DITs (previous links are reset).">
        <button @click="loadExample" class="ml-3 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs rounded-lg hover:bg-indigo-100">
          🐾 Load Example
        </button>
      </Tooltip>
      <Tooltip text="Export the complete strategic assessment as Markdown (all tools, factors and their provenance).">
        <button @click="exportMarkdown" class="ml-2 px-3 py-1 bg-gray-50 border border-gray-300 text-gray-700 text-xs rounded-lg hover:bg-gray-100">
          📄 Strategy MD
        </button>
      </Tooltip>
      <Tooltip text="Export the complete strategic assessment as PDF (opens a printable page).">
        <button @click="exportPDF" class="ml-1 px-3 py-1 bg-gray-50 border border-gray-300 text-gray-700 text-xs rounded-lg hover:bg-gray-100">
          🖨 Strategy PDF
        </button>
      </Tooltip>
    </div>

    <!-- Chain overview -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">🧩 Toolchain ({{ toolchain.placedTools.length }})</h3>
      <div v-if="toolchain.placedTools.length === 0" class="text-sm text-gray-400">
        No tools placed yet. Add tools in the Workspace first.
      </div>
      <div v-else class="flex flex-wrap gap-2">
        <span v-for="(t, i) in toolchain.placedTools" :key="t.instanceId"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium"
              :style="{ backgroundColor: t.color || '#e2e8f0', color: '#1a202c' }">
          {{ i + 1 }}. {{ t.name }} <span class="text-[11px] opacity-60">#{{ t.instanceId }}</span>
        </span>
      </div>
    </div>

    <!-- Connections / mappings -->
    <div v-if="toolchain.connections.length" class="space-y-4">
      <div v-for="conn in toolchain.connections" :key="conn.id"
           class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div class="flex items-center justify-between mb-3">
          <h4 class="font-semibold text-gray-800">
            {{ toolName(conn.startId) }} <span class="text-gray-400">→</span> {{ toolName(conn.endId) }}
          </h4>
          <span class="text-xs text-gray-400">connection #{{ conn.id }}</span>
        </div>

        <!-- existing mappings -->
        <div v-if="mappingsFor(conn).length" class="space-y-2 mb-3">
          <div v-for="m in mappingsFor(conn)" :key="m.id"
               class="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <span class="font-medium text-gray-700">{{ m.sourceStructure }}</span>
            <code class="text-xs text-gray-500">{{ (m.fieldMappings || []).map(fm => fm.source).join(', ') }}</code>
            <span class="text-gray-400">→</span>
            <span class="text-gray-700">{{ targetLabel(m) }}</span>
            <span v-if="renameLabel(m)" class="text-xs px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">✎ {{ renameLabel(m) }}</span>
            <span v-if="(m.fieldMappings || []).some(fm => fm.single)" class="text-xs px-2 py-0.5 bg-sky-100 text-sky-800 rounded-full">1 value</span>
            <span v-if="m.multiple" class="text-xs px-2 py-0.5 bg-violet-100 text-violet-800 rounded-full">all case docs</span>
            <Tooltip v-if="m.forwarded" text="Forwarded: this mapping's data keeps flowing further down the chain.">
              <span class="ml-auto text-xs px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">↗ forwarded</span>
            </Tooltip>
            <Tooltip text="Remove this mapping.">
              <button @click="removeMapping(m.id)" class="ml-auto text-red-500 hover:text-red-700 text-xs">✕</button>
            </Tooltip>
          </div>
        </div>
        <p v-else class="text-xs text-gray-400 mb-3">No data flow defined for this connection yet.</p>

        <!-- add mapping form -->
        <div class="border-t border-gray-100 pt-3">
          <div class="flex flex-wrap items-center gap-2 text-sm mb-3">
            <span class="font-medium text-gray-700">Input into {{ toolName(conn.endId) }}:</span>
            <Tooltip text="Choose which field of the target tool receives the mapped data. You can also type a path, e.g. project.description or swotFactors.strengths.">
              <input v-model="formFor(conn).targetField" :list="'tf-' + conn.id"
                     placeholder="target field or path…"
                     class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white w-56" />
              <datalist :id="'tf-' + conn.id">
                <option v-for="f in targetFields(conn.endId)" :key="f" :value="f" />
              </datalist>
            </Tooltip>
            <Tooltip text="If ticked, the mapped data keeps flowing further down the chain (the next connection can forward it again).">
              <label class="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" v-model="formFor(conn).forwarded" /> forwarded
              </label>
            </Tooltip>
            <Tooltip text="Rename fields inside each list entry so the target tool shows them, e.g. label→factorText (PESTEL → SWOT) or factorText→text (SWOT → TOWS). Several pairs with commas.">
              <input v-model="formFor(conn).rename" placeholder="rename: label→factorText"
                     class="px-2 py-1.5 border border-gray-300 rounded-lg text-xs w-48" />
            </Tooltip>
            <Tooltip text="Take only the first value instead of a list – for target fields that hold a single text, e.g. marketDefinition.marketName.">
              <label class="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" v-model="formFor(conn).single" /> single value
              </label>
            </Tooltip>
            <Tooltip text="Import from all documents of this case with the source structure (e.g. three TAM-SAM-SOM analyses), not only from one. Every document is recorded as a source.">
              <label class="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" v-model="formFor(conn).multiple" /> all case documents
              </label>
            </Tooltip>
            <Tooltip v-if="ditPresetsFor(conn).length" text="Apply a saved Data Import Template for this connection — the field mappings are created directly (grouped by target field).">
              <select @change="applyDitPreset(conn, $event.target.value)"
                      class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white text-gray-600">
                <option value="">⚡ Apply DIT (creates mappings)…</option>
                <option v-for="d in ditPresetsFor(conn)" :key="d.id" :value="d.id">{{ d.name }} ({{ (d.mappings || []).length }} mapping(s))</option>
              </select>
            </Tooltip>
            <Tooltip text="Create a data-flow mapping: the ticked source fields flow into the selected target field.">
              <button @click="addMapping(conn)" :disabled="!canAdd(conn)"
                      class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                + Add mapping
              </button>
            </Tooltip>
            <template v-if="auth.canManageDits">
            <Tooltip text="Save the current selection (structure, ticked fields, target field) as a reusable Data Import Template — no need to rebuild it per connection.">
              <button @click="saveCurrentAsDit(conn)" :disabled="!canAdd(conn)"
                      class="px-3 py-1.5 bg-emerald-600 text-white text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50">
                💾 Save DIT
              </button>
            </Tooltip>
            <Tooltip text="Store the mappings of this connection as a Data Import Template in DocPouch, for this case only. The target tool then imports with it (DITs are the default). Requires the role manager.">
              <button @click="publishDit(conn, 'case')" :disabled="!mappingsFor(conn).length || ditBusy[conn.id]"
                      class="px-3 py-1.5 bg-teal-700 text-white text-xs rounded-lg hover:bg-teal-800 disabled:opacity-50">
                ⬆ DIT for this case
              </button>
            </Tooltip>
            <Tooltip text="Store the mappings of this connection as a DIT template for all cases (used where a case has no own DIT for the same source structure). Requires the role manager.">
              <button @click="publishDit(conn, 'template')" :disabled="!mappingsFor(conn).length || ditBusy[conn.id]"
                      class="px-3 py-1.5 border border-teal-700 text-teal-800 text-xs rounded-lg hover:bg-teal-50 disabled:opacity-50">
                ⬆ DIT template
              </button>
            </Tooltip>
            </template>
            <span v-if="ditMsg[conn.id]" class="text-xs" :class="ditMsg[conn.id].ok ? 'text-teal-700' : 'text-red-600'">{{ ditMsg[conn.id].text }}</span>
            <Tooltip text="Show or hide the source structure field lists (the checkboxes you tick to map).">
              <button @click="toggleStructures(conn.id)"
                      class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50">
                {{ collapsed[conn.id] ? '▸ Show structures' : '▾ Hide structures' }}
              </button>
            </Tooltip>
          </div>

          <!-- Alle Quell-Strukturen mit ihren Feldern als Checkbox-Listen -->
          <div v-show="!collapsed[conn.id]">
            <div v-for="s in sourceStructuresFor(conn)" :key="s._id" class="mb-3">
              <div class="text-sm font-medium text-gray-700">
                {{ s.name }} <span class="text-gray-400 text-xs">({{ s.type }}/{{ s.subType }})</span>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                <label v-for="f in structureFields(conn, s)" :key="f"
                       class="inline-flex items-center gap-1.5 text-xs text-gray-600">
                  <input type="checkbox" :value="s.name + '::' + f" v-model="formFor(conn).selectedFields" />
                  {{ f }}
                </label>
              </div>
              <!-- Unterfelder (Pfade) aus einem Beispiel-Dokument -->
              <div class="mt-1">
                <button v-if="!samplePaths[s._id]" @click="loadSamplePaths(s)"
                        class="text-xs text-indigo-600 hover:underline">
                  ▸ Show sub-fields (paths) from an example document
                </button>
                <span v-else-if="samplePaths[s._id] === 'loading'" class="text-xs text-gray-400">Loading example document…</span>
                <div v-else class="flex flex-wrap gap-x-4 gap-y-1">
                  <label v-for="p in samplePaths[s._id]" :key="p"
                         class="inline-flex items-center gap-1.5 text-xs text-gray-600">
                    <input type="checkbox" :value="s.name + '::' + p" v-model="formFor(conn).selectedFields" />
                    <code>{{ p }}</code>
                  </label>
                  <span v-if="!samplePaths[s._id].length" class="text-xs text-gray-400">No example document with sub-fields found.</span>
                </div>
              </div>
              <Tooltip text="Type your own path, e.g. mission.text, strategies.title or factorDetails[category=strength].">
                <div class="flex items-center gap-2 mt-1">
                  <input v-model="customPath[conn.id + '::' + s._id]" @keyup.enter="addCustomPath(conn, s)"
                         placeholder="own path, e.g. factorDetails[category=strength]"
                         class="px-2 py-1 border border-gray-300 rounded text-xs w-72" />
                  <button @click="addCustomPath(conn, s)"
                          class="px-2 py-1 border border-gray-300 text-gray-600 text-xs rounded hover:bg-gray-50">+ add path</button>
                </div>
              </Tooltip>
              <div v-if="selectedFor(conn, s).length" class="text-xs text-gray-500 mt-1">
                Selected: <code v-for="p in selectedFor(conn, s)" :key="p" class="mr-2">{{ p }}</code>
              </div>
            </div>
            <p v-if="!sourceStructuresFor(conn).length" class="text-xs text-gray-400">
              No structures registered for {{ toolName(conn.startId) }}.
            </p>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="bg-white rounded-xl border border-gray-200 shadow-sm p-4 text-sm text-gray-400">
      No connections yet. Link tools in the Workspace first.
    </div>

    <!-- Data Import Templates (DIT): was ein Tool von welcher Struktur importiert und wie -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <div class="flex items-center justify-between mb-1">
        <h3 class="text-base font-semibold text-gray-800">📥 Data Import Templates (DIT)</h3>
        <Tooltip text="A DIT defines which data structures a tool can import and how (source tool &amp; structure → importing tool → field mapping). Reusable across connections.">
          <button @click="toggleDitForm"
                  class="px-3 py-1 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700">
            {{ showDitForm ? '✕ Cancel' : '+ New DIT' }}
          </button>
        </Tooltip>
      </div>
      <p class="text-xs text-gray-500 mb-3">
        A DIT defines <b>which data structures a tool can import and how</b>: source tool &amp; structure,
        the importing (target) tool, and the field mapping (source field → target field).
        Apply it in a matching connection — the mappings are created directly.
      </p>

      <!-- Neues DIT-Formular -->
      <div v-if="showDitForm" class="border border-indigo-200 bg-indigo-50/40 rounded-lg p-4 mb-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Name</label>
            <input v-model="ditForm.name" class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                   placeholder="e.g. SWOT factors from PESTEL" />
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Source tool (provides the data)</label>
            <select v-model="ditForm.sourceTool"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.sourceStructure = ''; ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="t in ditToolOptions" :key="t.id" :value="t.name">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Target tool (imports the data)</label>
            <select v-model="ditForm.targetTool"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="t in ditToolOptions" :key="t.id" :value="t.name">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-medium text-gray-700 block mb-1">Source structure</label>
            <select v-model="ditForm.sourceStructure"
                    class="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                    @change="ditForm.mappings = {}">
              <option value="">— select —</option>
              <option v-for="s in ditStructures" :key="s._id" :value="s.name">{{ s.name }} ({{ s.type }}/{{ s.subType }})</option>
            </select>
          </div>
        </div>

        <div v-if="ditForm.sourceStructure && ditForm.targetTool">
          <label class="text-xs font-medium text-gray-700 block mb-2">
            Field mapping (source field → target field of {{ ditForm.targetTool }})
          </label>
          <div class="space-y-1">
            <div v-for="f in ditFields" :key="f" class="flex items-center gap-2 text-xs text-gray-600">
              <span class="w-44 font-mono">{{ f }}</span>
              <span class="text-gray-400">→</span>
              <select v-model="ditForm.mappings[f]"
                      class="flex-1 border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white">
                <option value="">— not imported —</option>
                <option v-for="tf in ditTargetFields" :key="tf" :value="tf">{{ tf }}</option>
              </select>
            </div>
            <p v-if="!ditFields.length" class="text-xs text-gray-400">No fields in this structure.</p>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button @click="toggleDitForm" class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg">Cancel</button>
          <Tooltip text="Save the Data Import Template with the selected source/target tool, structure and field mapping.">
            <button @click="saveDit" :disabled="!canSaveDit"
                    class="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg disabled:opacity-50">💾 Save DIT</button>
          </Tooltip>
        </div>
      </div>

      <!-- DIT-Liste -->
      <div v-if="toolchain.dits.length" class="space-y-2">
        <div v-for="d in toolchain.dits" :key="d.id"
             class="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="flex-1">
            <div class="font-medium text-gray-700">{{ d.name }}</div>
            <div class="text-xs text-gray-500">
              {{ d.sourceTool }} → {{ d.sourceStructure }} → {{ d.targetTool }} ·
              {{ (d.mappings || []).length }} mapping(s): {{ (d.mappings || []).map(m => `${m.source}→${m.target}`).join(', ') }}
            </div>
          </div>
          <Tooltip text="Delete this Data Import Template.">
            <button @click="removeDit(d.id)" class="text-red-500 hover:text-red-700 text-xs">🗑️</button>
          </Tooltip>
        </div>
      </div>
      <p v-else-if="!showDitForm" class="text-sm text-gray-400">No Data Import Templates defined yet.</p>
    </div>

    <!-- documents used (traceability) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">📄 Mapping reference documents</h3>
      <div v-if="refDocs.length === 0 && Object.keys(toolchain.documentsUsed).length === 0"
           class="text-sm text-gray-400">
        No mappings yet (or no source documents found). After adding a mapping,
        the latest document of the source structure appears here.
      </div>
      <div class="space-y-2">
        <div v-for="r in refDocs" :key="r.mappingId"
             class="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">
            {{ r.sourceToolName }} → {{ r.targetToolName }}
            <span class="text-xs text-gray-400">({{ r.sourceStructure }})</span>
          </div>
          <div class="text-xs text-gray-500">📄 {{ r.docId }} — {{ r.title || 'untitled' }}</div>
        </div>
        <div v-for="(info, instanceId) in toolchain.documentsUsed" :key="'used-' + instanceId"
             class="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm">
          <div class="font-medium text-gray-700">#{{ instanceId }} — {{ info.toolName || '?' }} (imported)</div>
          <div class="text-xs text-gray-500">doc: {{ info.docId || '—' }}</div>
          <div v-if="info.importedFrom?.length" class="text-xs text-gray-500">
            imported from:
            <span v-for="(imp, i) in info.importedFrom" :key="i" class="mr-2">
              {{ imp.sourceToolName }} ({{ imp.sourceDocId }})
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Status / Diagnose der Beispieldaten -->
    <div v-if="reportStatus !== 'ok' || reportSummary"
         class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm"
         :class="{ 'bg-amber-50 border-amber-200': reportStatus !== 'ok' }">
      <div v-if="reportStatus === 'loading'" class="text-amber-700">⏳ Loading documents …</div>
      <div v-else-if="reportStatus === 'error'" class="text-red-600 font-medium">⚠ Error: {{ reportError }}</div>
      <div v-else-if="reportSummary" class="text-gray-700">
        <div class="font-medium mb-1">
          📊 Report status <span class="text-green-600">✓ loaded</span>
          <span class="ml-2 text-[11px] px-2 py-0.5 bg-gray-200 text-gray-700 rounded-full" title="Build-Version aus version.json (Cache-Buster)">
            build v{{ appVersion }}
          </span>
        </div>
        <div class="flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
          <span>Case: <b>{{ reportSummary.case }}</b></span>
          <span v-if="reportSummary.chain" class="max-w-full">Chain: <b>{{ reportSummary.chain }}</b></span>
        </div>
      </div>
    </div>

    <!-- Trace-Sunburst (Ringe: Vision im Zentrum -> Werte -> PESTEL -> SWOT -> TOWS -> …) -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-1">🎡 Trace Sunburst <span class="text-xs text-gray-400 font-normal">(all factors — Vision in the center, rings outward)</span>
        <span v-if="reportSummary?.factors" class="ml-2 text-[11px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full" title="Anzahl der Faktoren im Report">
          {{ reportSummary.factors }} factors
        </span>
      </h3>
      <p class="text-xs text-gray-500 mb-2">
        Click a segment to zoom into it (the rest fades). Click a factor to open its path below.
      </p>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <TraceSunburst v-else :report="traceReport" @select="onSunburstSelect" @show-trace="onSunburstShowTrace" />
    </div>

    <!-- Lineage-Graph (fokussiert, dbt-Stil): nur die Kette des gewählten Faktors nach oben -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-1">🧬 Lineage Graph <span class="text-xs text-gray-400 font-normal">(focused — chain of the selected factor upward, max {{ 12 }} nodes)</span></h3>
      <p class="text-xs text-gray-500 mb-2">
        Shows only the upstream chain of <b>[{{ (activeTraceKey || '').split('::')[1] || '…' }}]</b>.
        Select a factor in the Trace Path dropdown or click a segment in the Sunburst.
      </p>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <TraceGraph v-else :report="traceReport" :factor-key="activeTraceKey" />
    </div>

    <!-- Trace-Pfad (Call-Stack-Ansicht): Faktor anklicken -> Pfad vom Kettenstart bis zum Faktor -->
    <div id="trace-path-section" class="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <h3 class="text-base font-semibold text-gray-800 mb-3">🪜 Trace Path <span class="text-xs text-gray-400 font-normal">(call-stack — chain start above, selected factor below)</span></h3>
      <div class="flex items-center gap-2 mb-3">
        <Tooltip text="Pick any factor of any tool to see its full upstream chain (call-stack from the chain start down to it).">
          <select v-model="activeTraceKey"
                  class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white max-w-xl">
            <option value="" disabled>choose a factor…</option>
            <option v-for="o in traceOptionsList" :key="o.key" :value="o.key">{{ o.label }}</option>
          </select>
        </Tooltip>
        <Tooltip text="Reload the documents and rebuild the report (e.g. after creating new analyses in the tools).">
          <button v-if="traceReport" @click="loadTraceTree"
                  class="px-3 py-1.5 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50">
            ↻ Reload
          </button>
        </Tooltip>
      </div>
      <div v-if="!traceReport" class="text-sm text-gray-400">
        Loading documents …
      </div>
      <div v-else-if="traceTree" class="border border-gray-100 rounded-lg p-3 bg-gray-50/60">
        <TraceNode :node="traceTree" :depth="0" />
      </div>
      <div v-else class="text-sm text-gray-400">
        No traceable factors found.
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, watch, computed, onErrorCaptured } from 'vue'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { useCaseStore } from '../stores/caseStore.js'
import { useAuthStore } from '../stores/auth.js'
import { listStructures, loadDocuments, listDocuments } from '../services/docpouchService.js'
import client from '../services/docpouchService.js'
import TraceNode from '../components/TraceNode.vue'
import TraceSunburst from '../components/TraceSunburst.vue'
import TraceGraph from '../components/TraceGraph.vue'
import Tooltip from '../components/Tooltip.vue'
import { listPaths, parseRename } from '../utils/mappingPath.js'

const toolchain = useToolchainStore()
const toolsStore = useToolsStore()
const caseStore = useCaseStore()
const auth = useAuthStore()
const structures = ref([])
const structuresError = ref('')

const form = reactive({})

// Formular-Slot einer Verbindung lazy anlegen (stabil auch nach Load Example / neuen IDs)
function formFor(conn) {
  if (!form[conn.id]) form[conn.id] = { targetField: '', forwarded: false, selectedFields: [], rename: '', single: false, multiple: false }
  return form[conn.id]
}

async function loadStructures() {
  try {
    structures.value = await listStructures() || []
  } catch (e) {
    structuresError.value = e?.message || 'Failed to load structures'
    console.warn('Strukturen konnten nicht geladen werden:', e)
  }
}

// Referenz-Quell-Dokumente je Mapping laden (aktuellstes Dokument der Quell-Struktur)
async function loadReferencedDocs() {
  refDocs.value = []
  for (const m of toolchain.dataFlow) {
    if (m.sourceType == null || m.sourceSubType == null) continue
    try {
      const docs = cachedByType(m.sourceType, m.sourceSubType) || (await loadDocuments(m.sourceType, m.sourceSubType))
      if (docs && docs.length) {
        refDocs.value.push({
          mappingId: m.id,
          sourceStructure: m.sourceStructure,
          sourceToolName: m.sourceToolName || '?',
          targetToolName: m.targetToolName || '?',
          docId: docs[0]._id,
          title: docs[0].title || ((docs[0].content || {}).name) || '',
        })
      }
    } catch (e) { /* einzelnes Mapping ignorieren */ }
  }
}

// ── Doc-Cache: alle Dokumente in EINEM Request laden, dann nur noch lokal nachschlagen
// (verhindert DocPouch-Rate-Limits bei ~25 Einzel-Fetches pro Seitenaufbau)
const docById = new Map()
const docList = ref([])
let docsLoaded = false

async function loadAllDocs() {
  try {
    const docs = await listDocuments()
    if (!Array.isArray(docs) || !docs.length) return
    docList.value = docs
    docById.clear()
    docs.forEach(d => { if (d._id) docById.set(d._id, d) })
    docsLoaded = true
  } catch (e) {
    console.warn('Doc cache konnte nicht geladen werden:', e)
  }
}

function cachedByType(type, subType) {
  if (!docsLoaded) return null
  return docList.value.filter(d => Number(d.type) === Number(type) && Number(d.subType) === Number(subType))
}

async function loadAll() {
  if (!caseStore.cases.length) await caseStore.loadCases()
  await caseStore.whenSynced()   // erst die Toolchain des Cases aus DocPouch kennen, dann laden
  toolchain.loadForCase(caseStore.activeCaseId, caseStore.activeCase?.toolchain)
  if (!toolsStore.tools.length) await toolsStore.loadTools()
  // Nur der Beispiel-Case PawCam wird automatisch befüllt; andere Cases bleiben, wie sie sind
  if (caseStore.activeCase?.name === 'PawCam' && toolsStore.registeredTools.length) toolchain.seedIfEmpty(toolsStore.registeredTools)
  await loadStructures()
  await loadAllDocs()
  await loadReferencedDocs()
  loadTraceTree()
  // Formular-Slots pro Verbindung anlegen (nachdem die Toolchain geladen ist)
  toolchain.connections.forEach((c) => {
    if (!form[c.id]) form[c.id] = { targetField: '', forwarded: false, selectedFields: [], rename: '', single: false, multiple: false }
  })
}

// Warten bis eingeloggt, dann laden
watch(() => auth.loggedIn, (v) => { if (v) loadAll() }, { immediate: true })
onMounted(() => { if (!auth.loggedIn) loadAll() })

const toolName = (instanceId) => {
  const t = toolchain.placedTools.find(x => x.instanceId === instanceId)
  return t ? t.name : ('#' + instanceId)
}

// Strukturen eines Tools über dessen Tool-Manager-assignments (Rolle -> type/subType).
// Bevorzugt die FRISCHEN Tool-Daten aus toolsStore (mit aktualisierten assignments),
// Fallback auf die gespeicherten Platzierungen.
function toolForName(name) {
  return toolsStore.tools.find(x => x.name === name)
      || toolchain.placedTools.find(x => x.name === name)
}

function toolStructures(name) {
  const t = toolForName(name)
  if (!t || !t.assignments) return []
  const entries = Object.values(t.assignments || {})
  const matched = []
  entries.forEach(a => {
    if (a && typeof a.type === 'number') {
      const s = structures.value.find(st => st.type === a.type && st.subType === a.subType)
      if (s && !matched.some(m => m._id === s._id)) matched.push(s)
    }
  })
  return matched
}

// Für ein Tool: vereinigte Feldnamen seiner Strukturen (fürs Zielfeld-Dropdown)
function targetFields(instanceId) {
  const set = new Set()
  toolStructures(toolName(instanceId)).forEach(s => {
    ;(s.fields || []).forEach(f => set.add(f.name))
  })
  return [...set]
}

const hideMeta = ref(true)  // Metadaten-Felder standardmäßig ausblenden
const collapsed = reactive({})  // pro Verbindung: Struktur-Listen eingeklappt?

// Unterfelder (Pfade) einer Struktur, abgeleitet aus einem Beispiel-Dokument
const samplePaths = reactive({})   // structure _id -> 'loading' | string[]
const customPath = reactive({})    // conn.id + '::' + structure _id -> eingegebener Pfad
async function loadSamplePaths(s) {
  samplePaths[s._id] = 'loading'
  const doc = await fetchDoc(s.type, s.subType)
  const paths = doc ? listPaths(doc.content || {}) : []
  samplePaths[s._id] = paths.filter(p => p.includes('.') && !META_FIELDS.has(p.split('.')[0]))
}
function addCustomPath(conn, s) {
  const key = conn.id + '::' + s._id
  const p = (customPath[key] || '').trim()
  if (!p) return
  const v = s.name + '::' + p
  const f = formFor(conn)
  if (!f.selectedFields.includes(v)) f.selectedFields.push(v)
  customPath[key] = ''
}
function selectedFor(conn, s) {
  return (formFor(conn).selectedFields || [])
    .filter(v => v.slice(0, v.lastIndexOf('::')) === s.name)
    .map(v => v.slice(v.lastIndexOf('::') + 2))
}
const refDocs = ref([])  // Referenz-Quell-Dokumente je Mapping

const META_FIELDS = new Set([
  '_id', 'id', 'name', 'desc', 'description', 'title', 'status',
  'createdAt', 'updatedAt', 'analysisId', 'owner', 'responsible',
  'icon', 'source', 'promptUsed', 'sourceDocs', 'inheritedData',
])

function toggleStructures(connId) {
  collapsed[connId] = !collapsed[connId]
}

function loadExample() {
  const ok = toolchain.buildExampleToolchain(toolsStore.registeredTools)
  if (!ok) { alert('Chain tools not found. Open the Library first.'); return }
  loadReferencedDocs()
  alert('PawCam example toolchain loaded (tools, links and data flow reset).')
}

// ═══════════════════════════════════════════════════════════════
// GENERISCHES TOOLCHAIN-REPORT-MODELL (tool-agnostisch)
// Alles wird aus der Toolchain-Konfiguration abgeleitet:
//   - platzierten Tools + deren Struktur-Assignments (type/subType)
//   - Verbindungen (Kettenreihenfolge, topologisch)
//   - dataFlow-Mappings (Provenienz: Quelle -> Ziel-Feld)
//   - DITs (Data Import Templates)
// Keine fixen Tool-Namen, keine festen type/subType im Code.
// ═══════════════════════════════════════════════════════════════
function factorLabel(f) { return f?.factorText || f?.text || f?.title || f?.label || f?.name || (typeof f === 'string' ? f : '') }
function factorDesc(f) { return f?.description || f?.desc || '' }
function escHtml(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }

const FACTOR_SKIP_FIELDS = new Set([
  'title','name','desc','description','status','createdAt','updatedAt','analysisId',
  'owner','responsible','icon','source','promptUsed','sourceDocs','inheritedData',
  'code','history','_id','id','swotFactors','meta','stakeholderName',
])

// Struktur (type/subType) eines platzierten Tools bestimmen (tool-agnostisch, robust):
// 1) dataFlow (dieses Tool ist Quelle einer Mapping) — braucht keine Assignments/Strukturen
// 2) Tool-Assignments (toolStructures), bevorzugt Struktur mit passendem Namen
// 3) Struktur mit exakt gleichem Namen
// 4) Dokument-Scan im Cache (Titel enthält Tool-Namen, normalisiert) — fürs Kettenende
function toolOutputStructure(placed) {
  const src = toolchain.dataFlow.find(m => m.sourceInstanceId === placed.instanceId && m.sourceType != null)
  if (src) {
    const s = structures.value.find(x => x.type === src.sourceType && x.subType === src.sourceSubType)
    return s || { type: src.sourceType, subType: src.sourceSubType, name: src.sourceStructure || placed.name }
  }
  const structs = toolStructures(placed.name)
  if (structs.length) {
    const byName = structs.find(s => (s.name || '').toLowerCase().includes(placed.name.toLowerCase()))
    return byName || structs[0]
  }
  const sn = structures.value.find(st => (st.name || '').toLowerCase() === placed.name.toLowerCase())
  if (sn) return sn
  const norm = placed.name.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (norm && docList.value.length) {
    const doc = docList.value.find(d => {
      const t = ((d.title || '') + ' ' + ((d.content || {}).name || '')).toLowerCase().replace(/[^a-z0-9]/g, '')
      return t.includes(norm) && t.includes('pawcam') === false
    })
    if (doc && doc.type != null) return { type: doc.type, subType: doc.subType, name: doc.title || placed.name }
  }
  return null
}

// Faktoren generisch aus dem Dokument extrahieren:
// Array-Felder -> je Eintrag ein Faktor; Skalar-Felder -> Attribut-Gruppe mit einem Faktor.
function extractFactorGroups(content) {
  const groups = []
  Object.entries(content || {}).forEach(([field, value]) => {
    if (FACTOR_SKIP_FIELDS.has(field)) return
    if (Array.isArray(value)) {
      const factors = value.map((item, i) => {
        let label = factorLabel(item) || `(${field} ${i + 1})`
        // Referenz-IDs (z. B. Werte-Doc-IDs in VMCV) über den Doc-Cache auflösen
        if (typeof item === 'string' && docById.has(item)) {
          const ref = docById.get(item)
          label = ref.title || (ref.content || {}).name || item
        }
        return {
          id: (item && (item.id || item._id)) || `${field}-${i}`,
          code: (item && item.code) || `${field}-${i + 1}`,
          label,
          desc: factorDesc(item),
          field,
          _from: (item && item._from) ? { ...item._from } : null,
          links: (item && (item.linkedFactors || item.linkedStrategies)) ? [...(item.linkedFactors || item.linkedStrategies)] : [],
          score: factorScore(item),
          bucket: factorBucket(item),
        }
      })
      if (factors.length) groups.push({ field, factors })
    } else if (value != null && value !== '') {
      // Skalar-Feld -> Attribut-Gruppe mit einem Faktor (Objekte: title/text/name extrahieren)
      const label = typeof value === 'object'
        ? (value.title || value.text || value.name || value.description || JSON.stringify(value).slice(0, 80))
        : String(value)
      groups.push({ field, factors: [{ id: field, code: field, label, desc: factorDesc(value), field, _from: null, links: [] }] })
    }
  })
  return groups
}

// Kettenreihenfolge: topologisches Sortieren über die Verbindungen (Quellen zuerst)
function toolchainOrder(tools) {
  const ids = new Set(tools.map(t => t.instanceId))
  const adj = {}, indeg = {}
  tools.forEach(t => { adj[t.instanceId] = []; indeg[t.instanceId] = 0 })
  toolchain.connections.forEach(c => {
    if (ids.has(c.startId) && ids.has(c.endId) && !adj[c.startId].includes(c.endId)) {
      adj[c.startId].push(c.endId); indeg[c.endId]++
    }
  })
  const q = tools.filter(t => indeg[t.instanceId] === 0).map(t => t.instanceId)
  const order = []
  while (q.length) { const u = q.shift(); order.push(u); adj[u].forEach(v => { if (--indeg[v] === 0) q.push(v) }) }
  tools.forEach(t => { if (!order.includes(t.instanceId)) order.push(t.instanceId) })
  return order
}

async function buildToolchainReport() {
  const tools = []
  const byId = {}
  for (const placed of toolchain.placedTools) {
    const struct = toolOutputStructure(placed)
    if (!struct) continue
    const doc = await fetchDoc(struct.type, struct.subType)
    if (!doc) continue
    const node = {
      instanceId: placed.instanceId,
      name: placed.name,
      type: struct.type,
      subType: struct.subType,
      doc,
      content: doc.content || {},
      // displayName je Feld aus der Strukturdefinition (dynamisch, kein Hardcode)
      fieldDisplay: {},
      groups: extractFactorGroups(doc.content || {}),
    }
    if (struct.fields && Array.isArray(struct.fields)) {
      struct.fields.forEach(f => { if (f && f.name && f.displayName) node.fieldDisplay[f.name] = f.displayName })
    }
    tools.push(node)
    byId[placed.instanceId] = node
  }
  const chain = toolchainOrder(tools)
  return { tools, byId, chain, flow: toolchain.dataFlow, dits: toolchain.dits, connections: toolchain.connections }
}

async function fetchDoc(type, subType) {
  try {
    const docs = cachedByType(type, subType) || (await loadDocuments(type, subType))
    if (!docs || !docs.length) return null
    // Bevorzugt das zum aktiven Case passende Dokument (z. B. "PawCam") — tool-agnostisch.
    const caseName = (caseStore.activeCase?.name || '').toLowerCase()
    const find = (t) => (d) => (d.title || (d.content || {}).name || (d.content || {}).title || '').toLowerCase().includes(t)
    if (caseName) {
      const matches = docs.filter(find(caseName))
      const fresh = matches.filter(d => !/(legacy|draft|copy|kopie|entwurf)/i.test(d.title || ''))
      if (fresh.length) return fresh[0]
      if (matches.length) return matches[0]
    }
    return docs[0]
  } catch { return null }
}

async function fetchDocById(id) {
  if (docById.has(id)) return docById.get(id)
  try {
    const docs = await client.fetchDocuments({ _id: id })
    if (docs && docs.length) docById.set(id, docs[0])
    return docs && docs.length ? docs[0] : null
  } catch { return null }
}

// ── Generische Provenienz: Quellen eines Faktors ──────────────
let _factorIndex = null
function factorIndex(r) {
  if (_factorIndex && _factorIndex.report === r) return _factorIndex
  const byDoc = {}
  const flat = []
  r.tools.forEach(t => t.groups.forEach(g => g.factors.forEach(f => {
    const ref = { tool: t, group: g, factor: f, docId: t.doc?._id, key: t.instanceId + '::' + f.code }
    flat.push(ref)
    const did = t.doc?._id
    if (did) (byDoc[did] = byDoc[did] || []).push(ref)
  })))
  _factorIndex = { report: r, byDoc, flat }
  return _factorIndex
}

function findFactorInTool(src, needle) {
  for (const g of src.groups) for (const f of g.factors) {
    if (f.id === needle || f.code === needle || f.label === needle) return { tool: src, group: g, factor: f, docId: src.doc?._id }
  }
  return null
}

// Quellen eines Faktors NUR über explizite Provenienz (für den Dokument-Export):
// _from / linkedFactors / linkedStrategies / Feld-Mapping. Kein Ketten-Fallback -> keine Rausch-Listen.
function explicitSources(r, toolNode, factor) {
  const idx = factorIndex(r)
  const out = []
  const push = (ref) => { if (ref && !out.some(o => o.factor === ref.factor)) out.push(ref) }
  if (factor._from && factor._from.docId) {
    const refs = idx.byDoc[factor._from.docId] || []
    const m = refs.find(x => x.factor.id === factor._from.id || x.factor.code === factor._from.code || x.factor.code === factor._from.id)
    if (m) push(m)
  } else if (factor._from && factor._from.code) {
    const m = idx.flat.find(x => x.factor.code === factor._from.code)
    if (m) push(m)
  }
  const incoming = r.flow.filter(m => m.targetInstanceId === toolNode.instanceId)
  if (out.length === 0 && factor.links && factor.links.length) {
    incoming.forEach(m => {
      const src = r.byId[m.sourceInstanceId]
      if (!src) return
      factor.links.forEach(needle => push(findFactorInTool(src, needle)))
    })
  }
  if (out.length === 0) {
    incoming.forEach(m => {
      const src = r.byId[m.sourceInstanceId]
      if (!src) return
      const srcFields = (m.fieldMappings || []).filter(fm => fm.target === factor.field).map(fm => fm.source)
      srcFields.forEach(sf => {
        const g = src.groups.find(x => x.field === sf)
        ;(g?.factors || []).forEach(f => push({ tool: src, group: g, factor: f, docId: src.doc?._id }))
      })
    })
  }
  return out
}

// Quellen eines Faktors (für interaktive Traces, mit Ketten-Fallback für die volle Historie):
//  a) expliziter _from-Link (Faktor-genau, z. B. SWOT-Chance -> PESTEL-Faktor)
//  b) linkedFactors / linkedStrategies (IDs/Codes im vorgelagerten Tool)
//  c) Feldebene via dataFlow-Mappings (Ziel-Feld == Faktor-Feld)
//  d) Ketten-Fallback: importierte Daten des vorgelagerten Tools (grobe Quelle)
function traceSources(r, toolNode, factor) {
  const idx = factorIndex(r)
  const out = []
  const push = (ref) => { if (ref && !out.some(o => o.factor === ref.factor)) out.push(ref) }
  // a) _from
  if (factor._from && factor._from.docId) {
    const refs = idx.byDoc[factor._from.docId] || []
    const m = refs.find(x => x.factor.id === factor._from.id || x.factor.code === factor._from.code || x.factor.code === factor._from.id)
    if (m) push(m)
  } else if (factor._from && factor._from.code) {
    const m = idx.flat.find(x => x.factor.code === factor._from.code)
    if (m) push(m)
  }
  // b) linkedFactors / linkedStrategies
  const incoming = r.flow.filter(m => m.targetInstanceId === toolNode.instanceId)
  if (out.length === 0 && factor.links && factor.links.length) {
    incoming.forEach(m => {
      const src = r.byId[m.sourceInstanceId]
      if (!src) return
      factor.links.forEach(needle => push(findFactorInTool(src, needle)))
    })
  }
  // c) Feldebene (Fallback, nur wenn keine expliziten Links gefunden)
  if (out.length === 0) {
    incoming.forEach(m => {
      const src = r.byId[m.sourceInstanceId]
      if (!src) return
      const srcFields = (m.fieldMappings || []).filter(fm => fm.target === factor.field).map(fm => fm.source)
      srcFields.forEach(sf => {
        const g = src.groups.find(x => x.field === sf)
        ;(g?.factors || []).forEach(f => push({ tool: src, group: g, factor: f, docId: src.doc?._id }))
      })
    })
  }
  // d) Ketten-Fallback: kein Ursprung gefunden -> die importierten Daten des vorgelagerten
  //    Tools als grobe Quelle (damit JEDER Faktor eine Historie bis zum Kettenstart bekommt).
  if (out.length === 0) {
    const m = incoming[0]
    const src = m ? r.byId[m.sourceInstanceId] : null
    if (src) {
      const srcFields = new Set((m.fieldMappings || []).map(fm => fm.source))
      const mapped = src.groups.filter(g => srcFields.has(g.field))
      const groups = mapped.length ? mapped : src.groups
      groups.forEach(g => g.factors.forEach(f => push({ tool: src, group: g, factor: f, docId: src.doc?._id })))
    }
  }
  return out
}


// ── Fliesstext-Generierung (narratives Strategie-Dokument) ─────────

// #1 Leerwert-Guard: leere/`{}`/null-Faktoren komplett überspringen
function factorScore(item) {
  if (!item || typeof item !== 'object') return null
  const s = item.score ?? item.priority ?? item.magnitude ?? item.relevance ?? item.rating
  return (typeof s === 'number' && isFinite(s)) ? s : null
}
function factorBucket(item) {
  if (!item || typeof item !== 'object') return ''
  return String(item.bucket ?? item.category ?? item.priorityLabel ?? '').trim()
}
function isEmptyFactor(f) {
  const v = f?.label
  return v == null || String(v).trim() === '' || String(v).trim() === '{}' || String(v).trim() === '[]'
}
function rank(f) { return f?.score == null ? -Infinity : f.score }

// #4 Listen als Markdown-Tabelle statt quotierter Semikolon-Kette
// Spezielle, lesbare Feld-Labels (camelCase-Feldname -> Anzeigename)
const FIELD_LABELS = {
  samPercentage: 'SAM Percentage',
  filterText: 'Filter',
  targetText: 'Target Customers',
  coreElements: 'Core Elements',
  customerSegments: 'Customer Segments',
  verticalIntegration: 'Vertical Integration',
  marketName: 'Market Name',
  marketSector: 'Market Sector',
  marketPopulation: 'Market Population',
  pricePerUnit: 'Price Per Unit',
}
function fieldLabel(field, t) {
  // 1) kuratierte Zuordnung im Dashboard (deine Vorgaben für die Referenz-Tools)
  if (FIELD_LABELS[field]) return FIELD_LABELS[field]
  // 2) dynamischer displayName aus der Strukturdefinition des Tools (DocPouch) — neue Tools
  if (t && t.fieldDisplay && t.fieldDisplay[field]) return t.fieldDisplay[field]
  // 3) automatische camelCase->Titel Umwandlung
  return String(field).replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).trim()
}
function factorsTable(r, t, factors, withProvenance) {
  const rows = (factors || []).filter(f => !isEmptyFactor(f))
  if (!rows.length) return ''
  const header = withProvenance ? '| Factor | Score | Provenance |' : '| Factor | Score |'
  const sep = withProvenance ? '|---|---|---|' : '|---|---|'
  const lines = [header, sep]
  rows.forEach(f => {
    const score = f.score == null ? '—' : String(f.score)
    const label = (f.desc ? `${f.label} — ${f.desc}` : f.label).replace(/\|/g, '\\|')
    if (withProvenance) {
      const srcs = explicitSources(r, t, f)
      lines.push(`| ${label} | ${score} | ${srcs.map(s => `${s.tool.name}: ${s.factor.label}`).join('; ')} |`)
    } else {
      lines.push(`| ${label} | ${score} |`)
    }
  })
  return lines.join('\n')
}

// #3 Priorisierung: nur Top-Faktoren in Prosa, Rest als Tabelle
function prioritized(factors) {
  return [...factors].filter(f => !isEmptyFactor(f)).sort((a, b) => rank(b) - rank(a))
}
function topFactors(factors, n = 2) {
  return prioritized(factors).slice(0, n)
}

function proseJoin(items) {
  const arr = (items || []).filter(Boolean)
  if (!arr.length) return ''
  if (arr.length === 1) return arr[0]
  return arr.slice(0, -1).join('; ') + ' and ' + arr[arr.length - 1]
}

// #7 Abwechslung: alternative Einstiege pro Sektion, rotieren
const OPENERS_ONE = ['The key finding', 'The most significant point', 'A defining insight', 'The central observation']
const OPENERS_MANY = ['Among the', 'Within the', 'Across the', 'Looking at the']
function pickOpener(i, many) {
  const pool = many ? OPENERS_MANY : OPENERS_ONE
  return pool[i % pool.length]
}

// #5 Provenienz im Fliesstext nur bei Bedarf (TOWS/Markt-Entscheidungen), sonst im Anhang
function factorProse(f) {
  let s = `“${f.label}”`
  if (f.desc) s += ` — ${f.desc}`
  return s
}

// Gruppen-Erzählung: Top-Faktoren als Fliesstext, Rest als Tabelle
function groupProse(r, t, g, idx) {
  const factors = (g.factors || []).filter(f => !isEmptyFactor(f))
  if (!factors.length) return ''
  const top = topFactors(factors, 2)
  const rest = factors.filter(f => !top.includes(f))
  const names = top.map(f => factorProse(f))
  const first = names[0]
  const plural = factors.length > 1
  const opener = pickOpener(idx, plural)
  let s = ''
  if (plural) {
    const restNames = names.slice(1)
    s = `${opener} ${fieldLabel(g.field, t)} factors, the highest-priority ${t.name} finding is ${first}`
    if (restNames.length) s += `, followed by ${proseJoin(restNames)}`
    s += '.'
  } else {
    s = `${opener} is ${first}.`
  }
  if (rest.length) {
    s += ` The full ${fieldLabel(g.field, t)} list is detailed below.`
  }
  return s
}

function toolIntro(t, prevName) {
  const n = t.groups.reduce((sum, g) => sum + (g.factors || []).filter(f => !isEmptyFactor(f)).length, 0)
  const basis = t.doc?.title ? ` based on the document “${t.doc.title}”` : ''
  const prev = prevName ? `Building on the ${prevName} step, ` : ''
  return `${prev}the ${t.name} step${basis} examined ${n} factors.`
}

// #2 Satzstruktur je Dokument einmal; Abschnitte beginnen direkt mit Inhalt
function sectionIntro(t) {
  const n = t.groups.reduce((sum, g) => sum + (g.factors || []).filter(f => !isEmptyFactor(f)).length, 0)
  return `${t.name} — ${n} factors were assessed${t.doc?.title ? ` from the document “${t.doc.title}”` : ''}.`
}

function execSummary(r, caseName, names) {
  const list = names.map(n => `the ${n}`)
  const chainProse = list.length === 1 ? list[0]
    : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]
  return `This strategy document for ${caseName || 'the company'} was developed along a toolchain of ${names.length} linked analysis tools: ${chainProse}. The assessment starts from the normative foundation — vision, mission and values — and then works outwards: the external environment is scanned, the internal situation is assessed, strategies are derived from the SWOT factors, and market decisions are finally evaluated against the distance from the company's core. A full traceability of every factor's provenance is provided in the appendix.`
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

// #2 Großschreibung aller Kapitelüberschriften (Title Case)
const TITLE_CASE_SKIP = new Set(['and', 'or', 'of', 'the', 'a', 'an', 'in', 'on', 'for', 'to', 'with', 'from', 'vs'])
function titleCase(s) {
  if (!s) return s
  return String(s).split(/\s+/).map((w, i) => {
    if (i !== 0 && TITLE_CASE_SKIP.has(w.toLowerCase())) return w.toLowerCase()
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  }).join(' ')
}

// #6 Synthese/Empfehlungen am Ende
function synthesis(r, caseName) {
  const lines = []
  lines.push(`## ${titleCase('Recommended Priorities')}`)
  lines.push(`Based on the highest-scored factors and the distance-from-core assessment, the following priorities are recommended for ${caseName || 'the company'}:`)
  lines.push('')
  // Je Kategorie (Feld) den höchstbewerteten Faktor wählen, in Kettenreihenfolge (Entscheidungen zuerst)
  const picked = []
  const seenField = new Set()
  ;[...r.chain].reverse().forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    t.groups.forEach(g => {
      const factors = (g.factors || []).filter(f => !isEmptyFactor(f) && f.score != null)
      if (!factors.length) return
      if (seenField.has(g.field)) return
      seenField.add(g.field)
      const top = [...factors].sort((a, b) => rank(b) - rank(a))[0]
      picked.push({ t, g, f: top })
    })
  })
  picked.slice(0, 4).forEach((x, i) => {
    lines.push(`${i + 1}. **${x.f.label}** — ${fieldLabel(x.g.field, x.t)} is the most important factor in the ${x.t.name}, and therefore deserves prioritised attention.`)
  })
  return lines.join('\n')
}

function renderMarkdown(r, caseName) {
  const md = []
  const names = r.chain.map(iid => r.byId[iid]?.name).filter(Boolean)
  md.push(`# ${titleCase(`Strategic Assessment — ${caseName || 'Toolchain'}`)}\n`)
  md.push(`## ${titleCase('Executive Summary')}`)
  md.push(execSummary(r, caseName, names) + '\n')
  let gi = 0
  r.chain.forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    md.push(`## ${titleCase(t.name)}`)
    md.push(capitalize(sectionIntro(t)) + '\n')
    t.groups.forEach(g => {
      const factors = (g.factors || []).filter(f => !isEmptyFactor(f))
      if (!factors.length) return
      md.push(`### ${titleCase(fieldLabel(g.field, t))}`)
      md.push(groupProse(r, t, g, gi++))
      md.push('')
      md.push(factorsTable(r, t, factors, false))
      md.push('')
    })
  })
  md.push(synthesis(r, caseName))
  // ── Traceability (Anhang, nur explizite Herkunft) ──
  md.push(`\n## ${titleCase('Traceability (Appendix)')}`)
  md.push(`Each factor and the upstream factors it was explicitly derived from:\n`)
  let any = false
  r.chain.forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    t.groups.forEach(g => (g.factors || []).forEach(f => {
      const srcs = explicitSources(r, t, f)
      if (!srcs.length) return
      any = true
      md.push(`- **${t.name} — ${f.label}** ← ${srcs.map(s => `${s.tool.name} (“${s.factor.label}”)`).join('; ')}`)
    }))
  })
  if (!any) md.push('_No explicit provenance found._')
  return md.join('\n')
}

function renderHTML(r, caseName) {
  const esc = escHtml
  const names = r.chain.map(iid => r.byId[iid]?.name).filter(Boolean)
  let h = `<html><head><title>Strategic Assessment — ${esc(caseName || 'Toolchain')}</title>
    <style>
      @page{margin:16mm 14mm}
      body{font-family:Georgia,'Times New Roman',serif;margin:30px;color:#222;line-height:1.7;max-width:900px}
      h1{color:#2b6cb0;border-bottom:2px solid #2b6cb0;padding-bottom:6px;font-family:Helvetica,Arial,sans-serif;text-transform:uppercase}
      h2{color:#2c3e50;margin-top:30px;border-bottom:1px solid #eee;padding-bottom:4px;font-family:Helvetica,Arial,sans-serif;text-transform:uppercase}
      h3{color:#2b6cb0;margin-top:20px;font-family:Helvetica,Arial,sans-serif;text-transform:uppercase}
      p{margin:8px 0;text-align:justify}
      table{border-collapse:collapse;width:100%;font-size:12px;font-family:Helvetica,Arial,sans-serif;margin:8px 0}
      th,td{border:1px solid #d1d5db;padding:4px 8px;text-align:left;vertical-align:top}
      th{background:#f6f8fa}
      .pagefooter{position:fixed;bottom:0;left:0;right:0;text-align:right;font-size:10px;color:#666;font-family:Helvetica,Arial,sans-serif;padding:0 10px 6px 0}
      @media print{body{margin:0} .pagefooter{display:block}}
    </style></head><body>
    <div class="pagefooter">Page <span class="page"></span>/<span class="topage"></span></div>
    <h1>Strategic Assessment — ${esc(caseName || 'Toolchain')}</h1>
    <h2>Executive Summary</h2>
    <p>${esc(execSummary(r, caseName, names))}</p>`
  let gi = 0
  r.chain.forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    h += `<h2>${esc(titleCase(t.name))}</h2>`
    h += `<p>${esc(capitalize(sectionIntro(t)))}</p>`
    t.groups.forEach(g => {
      const factors = (g.factors || []).filter(f => !isEmptyFactor(f))
      if (!factors.length) return
      h += `<h3>${esc(titleCase(fieldLabel(g.field, t)))}</h3>`
      h += `<p>${esc(groupProse(r, t, g, gi++))}</p>`
      h += '<table><thead><tr><th>Factor</th><th>Score</th></tr></thead><tbody>'
      factors.forEach(f => {
        const score = f.score == null ? '—' : String(f.score)
        h += `<tr><td>${esc(f.label)}${f.desc ? ' — ' + esc(f.desc) : ''}</td><td>${esc(score)}</td></tr>`
      })
      h += '</tbody></table>'
    })
  })
  h += synthesisHTML(r, caseName)
  h += `<h2>${esc(titleCase('Traceability (Appendix)'))}</h2>`
  h += `<table><thead><tr><th>Factor</th><th>← Explicit sources</th></tr></thead><tbody>`
  let any = false
  r.chain.forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    t.groups.forEach(g => (g.factors || []).forEach(f => {
      const srcs = explicitSources(r, t, f)
      if (!srcs.length) return
      any = true
      h += `<tr><td>${esc(t.name)} — ${esc(f.label)}</td><td>${srcs.map(s => `${esc(s.tool.name)} (“${esc(s.factor.label)}”)`).join('; ')}</td></tr>`
    }))
  })
  if (!any) h += '<tr><td colspan="2">No explicit provenance found.</td></tr>'
  h += '</tbody></table>'
  h += '</body></html>'
  return h
}

function synthesisHTML(r, caseName) {
  const esc = escHtml
  const picked = []
  const seenField = new Set()
  ;[...r.chain].reverse().forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    t.groups.forEach(g => {
      const factors = (g.factors || []).filter(f => !isEmptyFactor(f) && f.score != null)
      if (!factors.length || seenField.has(g.field)) return
      seenField.add(g.field)
      const top = [...factors].sort((a, b) => rank(b) - rank(a))[0]
      picked.push({ t, g, f: top })
    })
  })
  let h = `<h2>Recommended priorities</h2>`
  h += `<p>Based on the highest-scored factors and the distance-from-core assessment, the following priorities are recommended for ${esc(caseName || 'the company')}:</p>`
  if (!picked.length) { h += '<p><i>No scored factors available.</i></p>'; return h }
  h += '<ol>'
  picked.slice(0, 4).forEach(x => {
    h += `<li><b>${esc(x.f.label)}</b> — ${esc(fieldLabel(x.g.field, x.t))} is the most important factor in the ${esc(x.t.name)}, and therefore deserves prioritised attention.</li>`
  })
  h += '</ol>'
  return h
}

async function exportMarkdown() {
  try {
    const r = await buildToolchainReport()
    const md = renderMarkdown(r, caseStore.activeCase?.name)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'strategic-assessment.md'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('Export failed: ' + (e?.message || e))
  }
}

async function exportPDF() {
  try {
    const r = await buildToolchainReport()
    const html = renderHTML(r, caseStore.activeCase?.name)
    const win = window.open('', '_blank')
    if (!win) { alert('Popup blocked'); return }
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => { try { win.print() } catch (e) { /* ignore */ } }, 400)
  } catch (e) {
    alert('Export failed: ' + (e?.message || e))
  }
}

// ── Trace-Pfad (Call-Stack-Ansicht): Faktor anklicken -> Pfad vom Kettenstart bis zum Faktor ──
const traceReport = ref(null)
const activeTraceKey = ref('')
const traceTree = ref(null)
const traceOptionsList = ref([])
const reportStatus = ref('loading')
const reportError = ref('')

// Versions-Info (sichtbarer Debug-Badge): liest version.json zur Laufzeit
const appVersion = ref('…')
async function loadAppVersion() {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?cb=${Date.now()}`, { cache: 'no-store' })
    const data = await res.json()
    appVersion.value = data?.version || '?'
  } catch (e) {
    appVersion.value = 'unknown'
  }
}
loadAppVersion()

function factorRef(r, key) {
  if (!key) return null
  const [iid, code] = key.split('::')
  const t = r.byId[Number(iid)]
  if (!t) return null
  for (const g of t.groups) for (const f of g.factors) {
    if (f.code === code || f.id === code) return { tool: t, group: g, factor: f }
  }
  return null
}

function traceNodeOf(r, ref, depth = 0) {
  if (depth > 30 || !ref) return null
  const srcs = traceSources(r, ref.tool, ref.factor)
  return {
    code: ref.factor.code,
    label: `${ref.tool.name} · ${ref.group.field}: ${ref.factor.label}`,
    tool: ref.tool.name,
    field: ref.group.field,
    target: depth === 0,
    children: srcs.length ? [traceNodeOf(r, srcs[0], depth + 1)].filter(Boolean) : [],
    extra: srcs.slice(1).map(s => traceNodeOf(r, s, depth + 1)).filter(Boolean),
  }
}

function buildTraceOptions(r) {
  const opts = []
  r.chain.forEach(iid => {
    const t = r.byId[iid]
    if (!t) return
    t.groups.forEach(g => g.factors.forEach(f => {
      opts.push({ key: t.instanceId + '::' + f.code, label: `${t.name} [${f.code}] — ${f.label}` })
    }))
  })
  return opts
}

async function loadTraceTree() {
  try {
    reportStatus.value = 'loading'
    const r = await buildToolchainReport()
    traceReport.value = r
    traceOptionsList.value = buildTraceOptions(r)
    reportStatus.value = 'ok'
    if (!activeTraceKey.value) activeTraceKey.value = traceOptionsList.value[0]?.key || ''
    else buildTraceTree()
  } catch (e) {
    reportError.value = e?.message || String(e)
    reportStatus.value = 'error'
    console.error('buildToolchainReport failed:', e)
  }
}

const reportSummary = computed(() => {
  if (!traceReport.value) return null
  const r = traceReport.value
  const factors = r.tools.reduce((n, t) => n + t.groups.reduce((m, g) => m + (g.factors || []).length, 0), 0)
  return {
    case: caseStore.activeCase?.name || '—',
    factors,
    chain: r.chain.map(iid => {
      const t = r.byId[iid]
      return t ? `${t.name} (${t.groups.reduce((n, g) => n + g.factors.length, 0)} factors)` : null
    }).filter(Boolean).join(' → '),
  }
})

onErrorCaptured((err, instance, info) => {
  reportError.value = err?.message || String(err)
  reportStatus.value = 'error'
  console.error('Captured view error:', err, info)
  return false
})

function buildTraceTree() {
  if (!traceReport.value || !activeTraceKey.value) return
  traceTree.value = traceNodeOf(traceReport.value, factorRef(traceReport.value, activeTraceKey.value))
}

watch(activeTraceKey, () => buildTraceTree())

function onSunburstSelect(key) {
  if (!key) return
  activeTraceKey.value = key   // nur Auswahl setzen, kein automatisches Scrollen
}

function onSunburstShowTrace(key) {
  if (!key) return
  activeTraceKey.value = key
  const el = document.querySelector('#trace-path-section')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// Strukturen des Quell-Tools dieser Verbindung
function sourceStructuresFor(conn) {
  return toolStructures(toolName(conn.startId))
}

// Daten-Felder einer Struktur (Meta-Felder bei hideMeta ausgeblendet;
// bereits genutzte Felder dieser Verbindung zuerst)
function structureFields(conn, s) {
  const used = new Set()
  mappingsFor(conn).forEach(m => (m.fieldMappings || []).forEach(fm => used.add(fm.source)))
  const fields = (s.fields || []).map(x => x.name).filter(n => !hideMeta.value || !META_FIELDS.has(n))
  return [...fields].sort((a, b) =>
    (Number(used.has(b)) - Number(used.has(a))) || a.localeCompare(b)
  )
}

function canAdd(conn) {
  const f = form[conn.id]
  return f && f.targetField && f.selectedFields && f.selectedFields.length > 0
}

// ── Data Import Templates (DIT): was ein Tool von welcher Struktur importiert und WIE ──
const showDitForm = ref(false)
const ditForm = reactive({ name: '', sourceTool: '', sourceStructure: '', targetTool: '', mappings: {} })

const ditToolOptions = computed(() => {
  const list = toolsStore.registeredTools.length ? toolsStore.registeredTools : toolchain.placedTools
  return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
})

const ditStructures = computed(() => (ditForm.sourceTool ? toolStructures(ditForm.sourceTool) : []))

const ditFields = computed(() => {
  const s = ditStructures.value.find(x => x.name === ditForm.sourceStructure)
  return s ? (s.fields || []).map(f => f.name) : []
})

// Zielfelder des importierenden Tools (für die Feld-Zuordnung)
const ditTargetFields = computed(() => {
  if (!ditForm.targetTool) return []
  const set = new Set()
  toolStructures(ditForm.targetTool).forEach(s => { (s.fields || []).forEach(f => set.add(f.name)) })
  return [...set]
})

const canSaveDit = computed(() =>
  ditForm.name.trim() && ditForm.sourceTool && ditForm.sourceStructure && ditForm.targetTool &&
  Object.keys(ditForm.mappings).length > 0
)

function toggleDitForm() {
  showDitForm.value = !showDitForm.value
  if (!showDitForm.value) resetDitForm()
}

function resetDitForm() {
  ditForm.name = ''
  ditForm.sourceTool = ''
  ditForm.sourceStructure = ''
  ditForm.targetTool = ''
  ditForm.mappings = {}
}

function saveDit() {
  const s = ditStructures.value.find(x => x.name === ditForm.sourceStructure)
  if (!s) return
  const mappings = Object.entries(ditForm.mappings)
    .filter(([, target]) => target)
    .map(([source, target]) => ({ source, target }))
  toolchain.addDit({
    name: ditForm.name.trim(),
    sourceTool: ditForm.sourceTool,
    sourceStructure: s.name,
    sourceType: s.type,
    sourceSubType: s.subType,
    targetTool: ditForm.targetTool,
    mappings,
  })
  resetDitForm()
  showDitForm.value = false
}

function removeDit(id) {
  if (confirm('DIT wirklich löschen?')) toolchain.removeDit(id)
}

// DITs, deren Quelle UND Ziel zu dieser Verbindung passen (als Template anwendbar)
function ditPresetsFor(conn) {
  const srcStructs = new Set(sourceStructuresFor(conn).map(s => s.name))
  const startName = toolName(conn.startId)
  const endName = toolName(conn.endId)
  return toolchain.dits.filter(d =>
    srcStructs.has(d.sourceStructure) && d.sourceTool === startName && d.targetTool === endName
  )
}

// Template anwenden: legt die Datenfluss-Mappings direkt an (gruppiert nach Zielfeld)
function applyDitPreset(conn, ditId) {
  if (!ditId) return
  const dit = toolchain.dits.find(d => d.id === ditId)
  if (!dit) return
  // Legacy-DITs (vor Feld-Zuordnung): Felder ohne Ziel -> best effort 1:1
  const mappings = (dit.mappings && dit.mappings.length)
    ? dit.mappings
    : (dit.fields || []).map(f => ({ source: f, target: dit.targetField || f }))
  const byTarget = {}
  mappings.forEach((mp) => {
    if (!mp.target || !mp.source) return
    ;(byTarget[mp.target] = byTarget[mp.target] || []).push(mp)
  })
  let added = 0
  Object.entries(byTarget).forEach(([targetField, sources]) => {
    const exists = toolchain.dataFlow.some(m =>
      m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId &&
      m.sourceStructure === dit.sourceStructure && m.targetField === targetField &&
      sources.every(s => (m.fieldMappings || []).some(fm => fm.source === s.source && fm.target === targetField)))
    if (exists) return
    toolchain.addDataFlowMapping({
      sourceInstanceId: conn.startId,
      targetInstanceId: conn.endId,
      sourceToolName: dit.sourceTool,
      targetToolName: dit.targetTool,
      sourceStructure: dit.sourceStructure,
      sourceType: dit.sourceType,
      sourceSubType: dit.sourceSubType,
      targetField,
      forwarded: false,
      fieldMappings: sources.map(({ source, rename, single }) => ({ source, target: targetField, ...(rename ? { rename } : {}), ...(single ? { single } : {}) })),
    })
    added++
  })
  if (added === 0) alert('No new mappings added (already present).')
}

const mappingsFor = (conn) =>
  toolchain.dataFlow.filter(m => m.sourceInstanceId === conn.startId && m.targetInstanceId === conn.endId)

// Aktuelle Auswahl (Struktur + Felder + Zielfeld) des Verbindungs-Editors als DIT-Template speichern
function saveCurrentAsDit(conn) {
  const f = form[conn.id]
  if (!canAdd(conn)) return
  const targetField = f.targetField
  const byStructure = {}
  ;(f.selectedFields || []).forEach((v) => {
    const idx = v.lastIndexOf('::')
    const structName = v.slice(0, idx)
    const field = v.slice(idx + 2)
    if (!byStructure[structName]) byStructure[structName] = []
    byStructure[structName].push(field)
  })
  const srcName = toolName(conn.startId)
  const tgtName = toolName(conn.endId)
  Object.entries(byStructure).forEach(([structName, fields]) => {
    const st = structures.value.find(s => s.name === structName)
    const defaultName = `${tgtName} ← ${structName}`
    const name = prompt('DIT name', defaultName)?.trim()
    if (!name) return
    toolchain.addDit({
      name,
      sourceTool: srcName,
      sourceStructure: structName,
      sourceType: st?.type,
      sourceSubType: st?.subType,
      targetTool: tgtName,
      mappings: fields.map(source => fieldMappingFrom(source, targetField, f)),
    })
  })
}

const targetLabel = (m) => {
  const fms = (m.fieldMappings || []).map(fm => fm.target)
  return [...new Set(fms)].join(', ') || (m.targetField || '?')
}

function addMapping(conn) {
  const f = form[conn.id]
  if (!canAdd(conn)) return
  // Getickte Felder nach Quell-Struktur gruppieren -> je Struktur ein Mapping
  const byStructure = {}
  ;(f.selectedFields || []).forEach((v) => {
    const idx = v.lastIndexOf('::')
    const structName = v.slice(0, idx)
    const field = v.slice(idx + 2)
    if (!byStructure[structName]) byStructure[structName] = []
    byStructure[structName].push(field)
  })
  Object.entries(byStructure).forEach(([structName, fields]) => {
    const st = structures.value.find(s => s.name === structName)
    toolchain.addDataFlowMapping({
      sourceInstanceId: conn.startId,
      targetInstanceId: conn.endId,
      sourceToolName: toolName(conn.startId),
      targetToolName: toolName(conn.endId),
      sourceStructure: structName,
      sourceType: st ? st.type : undefined,
      sourceSubType: st ? st.subType : undefined,
      targetField: f.targetField,
      forwarded: !!f.forwarded,
      ...(f.multiple ? { multiple: true } : {}),
      fieldMappings: fields.map(name => fieldMappingFrom(name, f.targetField, f)),
    })
  })
  f.targetField = ''
  f.forwarded = false
  f.selectedFields = []
  f.rename = ''
  f.single = false
  f.multiple = false
}

// Ein Feld-Mapping aus dem Formular bauen (mit optionaler Umbenennung / Einzelwert)
function fieldMappingFrom(source, target, f) {
  const fm = { source, target }
  const rename = parseRename(f.rename)
  if (Object.keys(rename).length) fm.rename = rename
  if (f.single) fm.single = true
  return fm
}
const renameLabel = (m) => {
  const pairs = {}
  ;(m.fieldMappings || []).forEach(fm => Object.entries(fm.rename || {}).forEach(([a, b]) => { pairs[a] = b }))
  return Object.entries(pairs).map(([a, b]) => `${a}→${b}`).join(', ')
}

// Mappings einer Verbindung als Data Import Template (DocPouch type 0 / subType 1) speichern.
// toolID = Tool Definition Document des Ziel-Tools, incomingStructureId = Quell-Struktur.
// scope 'case' -> nur für den aktiven Case, 'template' -> Vorlage für alle Cases.
// Ob der Benutzer das darf (Rolle manager), entscheidet DocPouch.
const ditBusy = reactive({})
const ditMsg = reactive({})
function placedTool(instanceId) {
  return toolchain.placedTools.find(x => x.instanceId === instanceId) || null
}
async function publishDit(conn, scope) {
  const target = placedTool(conn.endId)
  const targetTool = toolForName(target?.name) || target
  const toolID = targetTool?.docId
  const caseId = caseStore.activeCase?.docId || null
  if (!toolID) { ditMsg[conn.id] = { ok: false, text: 'Target tool is not registered in DocPouch (no tool definition).' }; return }
  if (scope === 'case' && !caseId) { ditMsg[conn.id] = { ok: false, text: 'The active case is not stored in DocPouch yet.' }; return }
  const entries = []
  for (const m of mappingsFor(conn)) {
    const st = structures.value.find(s => s.name === m.sourceStructure)
      || structures.value.find(s => Number(s.type) === Number(m.sourceType) && Number(s.subType) === Number(m.sourceSubType))
    if (!st?._id) continue
    // Mehrere Mappings aus derselben Quell-Struktur ergeben EINEN Eintrag (sonst doppelte Import-Knöpfe)
    const same = entries.find(e => e.incomingStructureId === st._id)
    if (same) {
      same.fieldMappings.push(...(m.fieldMappings || []).map(fm => ({ ...fm })))
      same.multiple = same.multiple || !!m.multiple
      continue
    }
    entries.push({
      templateName: `${m.sourceToolName || toolName(conn.startId)} → ${targetLabel(m)}`,
      incomingStructureId: st._id,
      importString: '',
      fieldMappings: (m.fieldMappings || []).map(fm => ({ ...fm })),
      multiple: !!m.multiple,
    })
  }
  if (!entries.length) { ditMsg[conn.id] = { ok: false, text: 'No source structure found for these mappings.' }; return }
  ditBusy[conn.id] = true
  try {
    const name = `${toolName(conn.endId)} ← ${toolName(conn.startId)}${scope === 'case' ? ' – ' + (caseStore.activeCase?.name || '') : ' (template)'}`
    const content = { toolID, ...(scope === 'case' ? { caseId } : {}), name, structures: entries, updatedAt: new Date().toISOString() }
    // Gibt es diesen DIT schon (gleiches Ziel-Tool, gleicher Case bzw. Vorlage, gleicher Name)? Dann aktualisieren statt verdoppeln.
    const existing = ((await client.fetchDocuments({ type: 0, subType: 1 })) || []).find(d => {
      const c = typeof d.content === 'string' ? JSON.parse(d.content) : (d.content || {})
      return c.toolID === toolID && c.name === name && (scope === 'case' ? c.caseId === caseId : !c.caseId)
    })
    if (existing) await client.updateDocument(existing._id, { title: name, content })
    else await client.createDocument({
      title: name, type: 0, subType: 1, content,
      shareWithGroup: true, shareWithDepartment: scope === 'template', public: false,
    })
    ditMsg[conn.id] = { ok: true, text: `${existing ? 'Updated' : 'Saved as'} DIT (${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}).` }
  } catch (e) {
    const msg = String(e?.message || e)
    ditMsg[conn.id] = { ok: false, text: /403|ROLE_REQUIRED/.test(msg) ? 'Not allowed: saving DITs requires the role manager.' : 'Saving failed: ' + msg }
  } finally {
    ditBusy[conn.id] = false
  }
}

function removeMapping(id) {
  toolchain.removeDataFlowMapping(id)
}
</script>

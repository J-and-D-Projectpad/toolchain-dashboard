<template>
  <div class="space-y-6">
    <h2 class="text-2xl font-bold text-gray-900">DocPouch</h2>

    <div v-for="docType in docTypes" :key="docType.name" class="card">
      <div class="flex justify-between items-center mb-3">
        <div>
          <h3 class="text-lg font-semibold">{{ docType.name }}</h3>
          <p class="text-sm text-gray-500">{{ docType.description }}</p>
        </div>
        <button @click="openTool(docType)" class="btn-primary text-sm">
          Öffnen
        </button>
      </div>

      <div v-if="docType.documents.length === 0" class="text-gray-400 text-sm py-2">
        Noch keine Dokumente vorhanden.
      </div>
      <div v-for="doc in docType.documents" :key="doc._id"
           class="border border-gray-100 rounded-lg p-3 mt-2 bg-gray-50">
        <p class="font-medium text-sm">{{ doc.title }}</p>
        <p class="text-xs text-gray-400">ID: {{ doc._id }}</p>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { loadDocuments } from '@/services/docpouchService.js'
import { DOC_TYPES } from '@/services/setupDocPouch.js'
import client from '@/services/docpouchService.js'

const router = useRouter()

const docTypes = ref([
  { name: 'VisionMissionValues', description: 'Vision, Mission und Corporate Values', route: '/vision',        docType: DOC_TYPES.VISION_MISSION_VALUES, documents: [] },
  { name: 'SWOT',                description: 'Stärken, Schwächen, Chancen, Risiken', route: '/swot',         docType: DOC_TYPES.SWOT,                  documents: [] },
  { name: 'PESTEL',              description: 'Externe Einflussfaktoren',              route: '/pestel',       docType: DOC_TYPES.PESTEL,                documents: [] },
  { name: 'TOWS',                description: 'Strategieentwicklung aus SWOT',         route: '/tows',         docType: DOC_TYPES.TOWS,                  documents: [] },
  { name: 'Scoring',             description: 'Bewertungsmatrix',                      route: '/scoring',      docType: DOC_TYPES.SCORING,               documents: [] },
  { name: 'DistanceCore',        description: 'Distanz vom Kern-Mapper',               route: '/distancecore', docType: DOC_TYPES.DISTANCE_CORE,          documents: [] },
  { name: 'SysConsens',          description: 'Systemischer Konsens',                  route: '/sysconsens',   docType: DOC_TYPES.SYS_CONSENS,           documents: [] },
])

onMounted(async () => {
  // Alle Dokumente laden um zu sehen was in DocPouch ist
  const allDocs = await client.listDocuments()
  console.log('Alle Dokumente:', JSON.stringify(allDocs))

  // Pro Tool Dokumente laden
  for (const tool of docTypes.value) {
    tool.documents = await loadDocuments(tool.docType.type, tool.docType.subType)
    console.log(`📄 ${tool.name}: ${tool.documents.length} Dokumente`)
  }
})

const openTool = (docType) => {
  router.push(docType.route)
}
</script>
<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">Segmente definieren und verwalten</h2>
      <div class="flex space-x-2">
        <button class="btn-secondary">ZurÃ¼ck</button>
        <button class="btn-primary">Weiter</button>
      </div>
    </div>

    <div class="card">
      <div class="text-center py-12">
        <div class="text-6xl mb-4">ðŸš§</div>
        <h3 class="text-xl font-semibold mb-2">In Entwicklung</h3>
        <p class="text-gray-600">Diese Seite wird noch implementiert.</p>
        <p class="text-sm text-gray-500 mt-2">Komponente: SegmentDefinitionView</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
</script>
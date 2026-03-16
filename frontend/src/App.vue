<template>
  <div id="app" class="min-h-screen bg-gray-50">
    <AppLayout>
      <router-view />
    </AppLayout>
  </div>
</template>

<script setup>
import AppLayout from './components/AppLayout.vue'
</script>
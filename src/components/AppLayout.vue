<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-700 via-blue-600 to-blue-400 p-6">

    <!-- Lade-Anzeige während OIDC-Init -->
    <div v-if="!auth.initialized"
         class="fixed inset-0 bg-gray-900 bg-opacity-60 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm text-center">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-4"></div>
        <p class="text-gray-500 text-sm">Verbinde mit DocPouch…</p>
      </div>
    </div>

    <!-- Login-Overlay (OIDC) -->
    <div v-if="auth.initialized && !auth.loggedIn"
         class="fixed inset-0 bg-gray-900 bg-opacity-60 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm text-center">
        <div class="text-4xl mb-4">🔐</div>
        <h2 class="text-xl font-semibold text-gray-900 mb-2">ToolChain-Dashboard</h2>
        <p class="text-gray-500 text-sm mb-6">Bitte melde dich mit deinem DocPouch-Account an.</p>
        <p v-if="auth.errorMessage" class="text-red-600 text-sm mb-4">{{ auth.errorMessage }}</p>
        <button @click="auth.startLogin()" :disabled="auth.loading"
                class="btn-primary w-full">
          {{ auth.loading ? 'Weiterleiten…' : 'Mit DocPouch anmelden' }}
        </button>
      </div>
    </div>

    <!-- Schwebender Container -->
    <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden">

      <!-- Header -->
      <div class="bg-gray-900 text-white px-6 py-4 flex items-center justify-between">

        <!-- Links: Titel → Link zur Startseite -->
        <router-link to="/" class="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div class="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center text-lg">🔗</div>
          <div>
            <h1 class="text-xl font-bold leading-tight">ToolChain-Dashboard</h1>
            <p class="text-gray-400 text-xs">{{ toolchain.companyName }}</p>
          </div>
        </router-link>

        <!-- Rechts: Stats + User -->
        <div class="flex items-center gap-6">
          <div class="flex items-center gap-4 text-sm text-gray-300">

            <router-link to="/" class="hover:text-white transition-colors">
              🛠 {{ toolchain.placedTools.length }} Tools
            </router-link>

            <a href="https://tapassio.pantek.ch/PawCam/index.html"
               target="_blank" class="hover:text-white transition-colors">
              📁 1 Case
            </a>

            <router-link to="/docpouch" class="hover:text-white transition-colors">
              📄 {{ totalDocs }} Dokumente
            </router-link>

            <router-link to="/structures" class="hover:text-white transition-colors">
              📐 {{ totalStructures }} Strukturen
            </router-link>

            <router-link v-if="auth.isAdmin" to="/admin/tools" class="hover:text-white transition-colors">
              ⚙️ Tool-Verwaltung
            </router-link>

          </div>
          <span v-if="auth.loggedIn" class="text-xs text-gray-400">👤 {{ auth.username }}</span>
          <button v-if="auth.loggedIn" @click="auth.logout()"
                  class="text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1.5 rounded-lg">
            Logout
          </button>
        </div>

      </div>

      <!-- Seiteninhalt -->
      <slot />

    </div>

  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { listDocuments, listStructures } from '../services/docpouchService.js'
import { setupDocPouch } from '../services/setupDocPouch.js'

const toolchain  = useToolchainStore()
const auth       = useAuthStore()
const toolsStore = useToolsStore()

const totalDocs       = ref('…')
const totalStructures = ref('…')

const loadCounts = async () => {
  try {
    const docs = await listDocuments()
    totalDocs.value = docs.filter(d => d.subType === 1).length
  } catch { totalDocs.value = '?' }
  try {
    const structs = await listStructures()
    totalStructures.value = structs.length
  } catch { totalStructures.value = '?' }
}

// Laden sobald eingeloggt
watch(() => auth.loggedIn, async (loggedIn) => {
  if (loggedIn) {
    await setupDocPouch()         // Types anlegen + Tools seeden
    await toolsStore.loadTools()  // Tools dynamisch aus DocPouch laden
    loadCounts()
  }
}, { immediate: true })
</script>

<style scoped>
.nav-link {
  @apply text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium;
}
.nav-link.active {
  @apply text-blue-600 bg-blue-50;
}
</style>

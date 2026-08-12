<template>
  <div class="h-screen bg-gradient-to-br from-purple-700 via-blue-600 to-blue-400">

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
        <h2 class="text-xl font-semibold text-gray-900 mb-2">toolchain-dashboard</h2>
        <p class="text-gray-500 text-sm mb-6">Bitte melde dich mit deinem DocPouch-Account an.</p>
        <p v-if="auth.errorMessage" class="text-red-600 text-sm mb-4">{{ auth.errorMessage }}</p>
        <button @click="auth.startLogin()" :disabled="auth.loading"
                class="btn-primary w-full">
          {{ auth.loading ? 'Weiterleiten…' : 'Mit DocPouch anmelden' }}
        </button>
      </div>
    </div>

    <!-- Schwebender Container -->
    <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl h-full flex flex-col" style="max-height:100vh">

      <!-- Header -->
      <div class="bg-gray-900 text-white px-6 py-4 flex items-center justify-between">

        <!-- Links: Titel → Link zur Startseite -->
        <router-link to="/" class="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div class="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center text-lg">🔗</div>
          <div>
            <h1 class="text-xl font-bold leading-tight">toolchain-dashboard</h1>
            <p class="text-gray-400 text-xs">{{ toolchain.companyName }}</p>
          </div>
        </router-link>

        <!-- Rechts: Stats + User -->
        <div class="flex items-center gap-6">
          <div class="flex items-center gap-4 text-sm text-gray-300">

            <router-link to="/toolchain" class="hover:text-white transition-colors">
              🛠 {{ toolchain.placedTools.length }} Tools
            </router-link>

            <a href="https://tapassio.pantek.ch/PawCam/index.html"
               target="_blank" class="hover:text-white transition-colors">
              📁 1 Case
            </a>

            <router-link v-if="auth.isAdmin" to="/admin/tools" class="hover:text-white transition-colors">
              ⚙️ Verwaltung
            </router-link>
            <a :href="docpouchUrl" target="_blank" class="hover:text-white transition-colors">
              🗄️ DocPouch
            </a>

          </div>
          <span v-if="auth.loggedIn" class="text-xs text-gray-400">👤 {{ auth.username }}</span>
          <button v-if="auth.loggedIn" @click="auth.logout()"
                  class="text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1.5 rounded-lg">
            Logout
          </button>
        </div>

      </div>

      <!-- Seiteninhalt -->
      <div class="flex-1 overflow-y-auto">
        <slot />
      </div>

    </div>

  </div>
</template>

<script setup>
import { watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { useToolsStore } from '../stores/toolsStore.js'
import { setupDocPouch } from '../services/setupDocPouch.js'
import { useCaseStore } from '../stores/caseStore.js'

import { DOCPOUCH_URL } from '../utils/docpouch.js'

const toolchain  = useToolchainStore()
const auth       = useAuthStore()
const toolsStore = useToolsStore()
const caseStore  = useCaseStore()

const docpouchUrl = DOCPOUCH_URL

// Laden sobald eingeloggt
watch(() => auth.loggedIn, async (loggedIn) => {
  if (loggedIn) {
    await setupDocPouch()         // Types anlegen + Tools seeden
    await toolsStore.loadTools()  // Tools dynamisch aus DocPouch laden
    await caseStore.loadCases()   // Cases laden (inkl. ggf. frisch geseedetem PawCam)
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

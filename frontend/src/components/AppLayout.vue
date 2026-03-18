<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-700 via-blue-600 to-blue-400 p-6">

    <!-- Login-Overlay -->
    <div v-if="!auth.loggedIn"
         class="fixed inset-0 bg-gray-900 bg-opacity-60 flex items-center justify-center z-50">
      <div class="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm">
        <h2 class="text-xl font-semibold text-gray-900 mb-6">🔐 Login</h2>
        <div class="space-y-4">
          <div>
            <label class="form-label">Benutzername</label>
            <input v-model="loginForm.username" type="text"
                   class="form-input" placeholder="Benutzername"
                   @keyup.enter="doLogin" />
          </div>
          <div>
            <label class="form-label">Passwort</label>
            <input v-model="loginForm.password" type="password"
                   class="form-input" placeholder="Passwort"
                   @keyup.enter="doLogin" />
          </div>
          <p v-if="auth.errorMessage" class="text-red-600 text-sm">{{ auth.errorMessage }}</p>
          <button @click="doLogin" class="btn-primary w-full">Anmelden</button>
        </div>
      </div>
    </div>

    <!-- Schwebender Container -->
    <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden">

      <!-- Header im Container-Stil wie PESTEL/TOWS -->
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

            <!-- Tools → Link zur Startseite -->
            <router-link to="/" class="hover:text-white transition-colors">
              🛠 {{ toolchain.placedTools.length }} Tools
            </router-link>

            <!-- Case → externer Link -->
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
import { reactive, ref, onMounted, watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { useToolchainStore } from '../stores/toolchainStore.js'
import { listDocuments, listStructures } from '../services/docpouchService.js'

const toolchain = useToolchainStore()
const auth = useAuthStore()
const loginForm = reactive({ username: '', password: '' })

const totalDocs       = ref('…')
const totalStructures = ref('…')

const loadCounts = async () => {
  try {
    const docs = await listDocuments()
    // Nur ToolChain-Dokumente zählen (subType=1)
    totalDocs.value = docs.filter(d => d.subType === 1).length
  } catch { totalDocs.value = '?' }
  try {
    const structs = await listStructures()
    totalStructures.value = structs.length
  } catch { totalStructures.value = '?' }
}

// Laden sobald eingeloggt
watch(() => auth.loggedIn, (loggedIn) => {
  if (loggedIn) loadCounts()
}, { immediate: true })

async function doLogin() {
  await auth.login(loginForm.username, loginForm.password)
}
</script>

<style scoped>
.nav-link {
  @apply text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium;
}
.nav-link.active {
  @apply text-blue-600 bg-blue-50;
}
</style>
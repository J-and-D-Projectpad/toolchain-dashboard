<template>
  <div class="min-h-screen bg-gray-50">

    <!-- Login-Overlay (wird angezeigt wenn nicht eingeloggt) -->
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

          <p v-if="auth.errorMessage" class="text-red-600 text-sm">
            {{ auth.errorMessage }}
          </p>

          <button @click="doLogin" class="btn-primary w-full">
            Anmelden
          </button>
        </div>
      </div>
    </div>

    <!-- Header -->
    <header class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16 items-center">

          <h1 class="text-xl font-semibold text-gray-900">
            ToolChain-Dashboard
          </h1>

          <nav class="flex space-x-4 items-center">
            <router-link to="/"           class="nav-link" :class="{ active: $route.name === 'home' }">Home</router-link>
            <router-link to="/segments"   class="nav-link" :class="{ active: $route.name === 'segments' }">Segmente</router-link>
            <router-link to="/evaluation" class="nav-link" :class="{ active: $route.name === 'evaluation' }">Bewertung</router-link>
            <router-link to="/canvas"     class="nav-link" :class="{ active: $route.name === 'canvas' }">Canvas</router-link>
            <router-link to="/export"     class="nav-link" :class="{ active: $route.name === 'export' }">Export</router-link>

            <span v-if="auth.loggedIn" class="text-sm text-gray-500 ml-4">
              👤 {{ auth.username }}
            </span>
            <button v-if="auth.loggedIn" @click="auth.logout()" class="btn-secondary text-sm py-1.5">
              Logout
            </button>
          </nav>

        </div>
      </div>
    </header>

    <!-- Hauptinhalt -->
    <main class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <slot />
    </main>

  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()

// Debug: in Console prüfen
console.log('AppLayout: auth.loggedIn =', auth.loggedIn)
console.log('AppLayout: token =', auth.token)

const loginForm = reactive({ username: '', password: '' })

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
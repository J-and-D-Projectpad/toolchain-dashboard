// =============================================================================
// Auth Store
// Datei: frontend/src/stores/auth.js
// =============================================================================

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as docpouchLogin, logout as docpouchLogout, isLoggedIn } from '../utils/docpouch.js'

export const useAuthStore = defineStore('auth', () => {

    // Beim Start prüfen ob Token bereits im localStorage vorhanden
    const token = ref(localStorage.getItem('authToken') || null)
    const username = ref(null)
    const errorMessage = ref(null)

    const loggedIn = computed(() => !!token.value)

    async function login(user, password) {
        errorMessage.value = null
        try {
            const data = await docpouchLogin(user, password)
            token.value = data.token
            username.value = user
        } catch (e) {
            errorMessage.value = 'Login fehlgeschlagen. Bitte Zugangsdaten prüfen.'
        }
    }

    function logout() {
        docpouchLogout()
        token.value = null
        username.value = null
    }

    return { token, username, loggedIn, errorMessage, login, logout }
})
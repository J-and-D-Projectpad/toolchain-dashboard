// src/stores/auth.js – OIDC mit API-basierter Admin-Ermittlung
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { OIDC_CONFIG, DOCPOUCH_URL } from '../utils/docpouch.js'
import client from '../utils/docpouch.js'
const setClientToken = (token) => client.setToken(token)

const TOKEN_KEY  = 'oidc_access_token'
const LOGOUT_KEY = 'oidc_just_logged_out'

export const useAuthStore = defineStore('auth', () => {

    const initialized  = ref(false)
    const loggedIn     = ref(false)
    const username     = ref(null)
    const isAdmin      = ref(false)
    const errorMessage = ref(null)
    const loading      = ref(false)

    function decodeJwtPayload(token) {
        try { return JSON.parse(atob(token.split('.')[1])) }
        catch { return null }
    }

    async function _tryRestoreSession(savedToken) {
        setClientToken(savedToken)

        // 1. JWT vorab dekodieren → exp-Prüfung
        const payload = decodeJwtPayload(savedToken)
        if (payload?.exp && payload.exp * 1000 < Date.now()) {
            localStorage.removeItem(TOKEN_KEY)
            setClientToken(null)
            return false
        }

        // 2. JWT-Basisdaten merken (Fallback falls API fehlschlägt)
        if (payload) {
            username.value = payload?.preferred_username ?? payload?.sub ?? payload?.name ?? 'User'
        }

        // 3. API-basierte Admin-Prüfung
        let apiFailed = false
        try {
            const me = await client.getCurrentUser()
            if (!me) {
                apiFailed = true  // null/undefined → Auth fehlgeschlagen
            } else {
                isAdmin.value = me?.isAdmin ?? false
                username.value = me?.name ?? me?.username ?? username.value
            }
        } catch {
            apiFailed = true
        }
        if (apiFailed) {
            isAdmin.value = false
            localStorage.removeItem(TOKEN_KEY)
            setClientToken(null)
            return false
        }
        loggedIn.value = true
        return true
    }

    // =========================================================================
    // initOidc – beim Seitenload (main.js)
    // =========================================================================
    async function initOidc() {
        loading.value = true
        try {
            if (window.location.search.includes('code=')) {
                await _handleCallback()
                return
            }
            // Kein aktiver Callback → veraltete Session-Daten bereinigen
            ;['docpouch_oidc_state','docpouch_oidc_code_verifier',
              'docpouch_oidc_issuer','docpouch_oidc_client_id',
              'docpouch_oidc_redirect_uri'].forEach(k => sessionStorage.removeItem(k))
            if (sessionStorage.getItem(LOGOUT_KEY)) {
                sessionStorage.removeItem(LOGOUT_KEY)
                loggedIn.value = false
                return
            }
            const savedToken = localStorage.getItem(TOKEN_KEY)
            if (savedToken) {
                const restored = await _tryRestoreSession(savedToken)
                if (restored) return
            }
        } catch (e) {
            console.warn('OIDC-Init:', e.message)
            errorMessage.value = 'Sitzung abgelaufen – bitte neu anmelden.'
        } finally {
            initialized.value = true
            loading.value = false
        }
        loggedIn.value = false
    }

    // =========================================================================
    // Callback: ?code= gegen Token tauschen
    // =========================================================================
    async function _handleCallback() {
        const params       = new URLSearchParams(window.location.search)
        const code         = params.get('code')
        const returnState  = params.get('state')
        const savedState   = sessionStorage.getItem('docpouch_oidc_state')
        const codeVerifier = sessionStorage.getItem('docpouch_oidc_code_verifier')
        // clientId und redirectUri immer aus der aktuellen Config (nicht aus sessionStorage)
        const clientId     = OIDC_CONFIG.clientId
        const redirectUri  = OIDC_CONFIG.redirectUri

        if (!code || returnState !== savedState) {
            errorMessage.value = 'OIDC-Callback ungültig.'
            loggedIn.value = false
            return
        }

        const discovery = await fetch(`${DOCPOUCH_URL}/.well-known/openid-configuration`)
            .then(r => r.json())

        const resp = await fetch(discovery.token_endpoint, {
            method:  'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type:    'authorization_code',
                code,
                redirect_uri:  redirectUri,
                client_id:     clientId,
                code_verifier: codeVerifier,
            })
        })

        if (!resp.ok) {
            errorMessage.value = 'Token-Exchange fehlgeschlagen (' + resp.status + ')'
            loggedIn.value = false
            return
        }

        const tokens = await resp.json()
        localStorage.setItem(TOKEN_KEY, tokens.access_token)
        const restored = await _tryRestoreSession(tokens.access_token)

        ;['docpouch_oidc_state','docpouch_oidc_code_verifier',
          'docpouch_oidc_issuer','docpouch_oidc_client_id',
          'docpouch_oidc_redirect_uri'].forEach(k => sessionStorage.removeItem(k))
        window.history.replaceState({}, '', window.location.pathname)

        if (!restored) {
            loggedIn.value = false
            errorMessage.value = 'Sitzung konnte nicht hergestellt werden.'
            return
        }
        loggedIn.value = true
    }

    // =========================================================================
    // startLogin – weiterleiten zu DocPouch OIDC
    // =========================================================================
    async function startLogin() {
        loading.value = true
        errorMessage.value = null
        try {
            const discovery = await fetch(`${DOCPOUCH_URL}/.well-known/openid-configuration`)
                .then(r => r.json())

            const verifierBytes = crypto.getRandomValues(new Uint8Array(48))
            const codeVerifier  = btoa(String.fromCharCode(...verifierBytes))
                .replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')
            const hash = await crypto.subtle.digest('SHA-256',
                new TextEncoder().encode(codeVerifier))
            const codeChallenge = btoa(String.fromCharCode(...new Uint8Array(hash)))
                .replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')
            const state = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
                .replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')

            sessionStorage.setItem('docpouch_oidc_state',         state)
            sessionStorage.setItem('docpouch_oidc_code_verifier', codeVerifier)
            sessionStorage.setItem('docpouch_oidc_issuer',        OIDC_CONFIG.issuer)
            sessionStorage.setItem('docpouch_oidc_client_id',     OIDC_CONFIG.clientId)
            sessionStorage.setItem('docpouch_oidc_redirect_uri',  OIDC_CONFIG.redirectUri)

            const loginParams = new URLSearchParams({
                response_type: 'code', client_id: OIDC_CONFIG.clientId,
                redirect_uri: OIDC_CONFIG.redirectUri, scope: OIDC_CONFIG.scope,
                state, code_challenge: codeChallenge, code_challenge_method: 'S256',
                prompt: 'login',
            })
            window.location.href = `${discovery.authorization_endpoint}?${loginParams}`
        } catch (e) {
            errorMessage.value = 'Login fehlgeschlagen: ' + e.message
            loading.value = false
        }
    }

    // =========================================================================
    // logout
    // =========================================================================
    function logout() {
        localStorage.removeItem(TOKEN_KEY)
        sessionStorage.setItem(LOGOUT_KEY, '1')
        setClientToken(null)
        loggedIn.value = false
        username.value = null
        isAdmin.value  = false
    }

    return {
        initialized, loggedIn, username, isAdmin, errorMessage, loading,
        initOidc, startLogin, logout
    }
})

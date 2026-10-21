import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { OIDC_CONFIG, DOCPOUCH_URL } from '../utils/docpouch.js'
import client from '../utils/docpouch.js'
const setClientToken = (token) => client.setToken(token)

const TOKEN_KEY  = 'oidc_access_token'
const LOGOUT_KEY = 'oidc_just_logged_out'

function decodeJwt(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        console.log('JWT Payload:', JSON.stringify(payload, null, 2))
        return payload
    } catch {
        return null
    }
}

export const useAuthStore = defineStore('auth', () => {

    const initialized = ref(false)
    const loggedIn     = ref(false)
    const username     = ref(null)
    const role         = ref('user')
    const errorMessage = ref(null)
    const loading      = ref(false)

    const isAdmin      = computed(() => role.value === 'admin')
    const isInstructor = computed(() => role.value === 'instructor' || role.value === 'admin')
    const canEdit      = computed(() => role.value !== 'viewer')
    // DITs anlegen darf ab der Rolle manager (manager, admin, superadmin)
    const canManageDits = computed(() => ['manager', 'admin', 'superadmin'].includes(role.value))

    async function _fetchWhoami() {
        try {
            const resp = await fetch(`${DOCPOUCH_URL}/users/whoami`, {
                headers: client.authToken
                    ? { 'Authorization': `Bearer ${client.authToken}` }
                    : {}
            })
            if (!resp.ok) return null
            const data = await resp.json()
            console.log('whoami:', JSON.stringify(data, null, 2))
            return data
        } catch (e) {
            console.warn('whoami fehlgeschlagen:', e.message)
            return null
        }
    }

    function _applyToken(token, idToken, refreshToken, expiresIn) {
        setClientToken(token)
        // OIDC-Session mit Refresh setzen, damit der Client bei Ablauf selbst auffrischt.
        if (refreshToken) {
            client.setOidcTokens({
                accessToken:  token,
                refreshToken,
                idToken:      idToken || null,
                expiresIn:    expiresIn || 3600,
            })
        }
        const payload = decodeJwt(idToken || token)
        username.value = payload?.preferred_username ?? payload?.name ?? payload?.email ?? 'User'
        role.value     = payload?.role ?? payload?.roles?.[0] ?? payload?.realm_access?.roles?.[0] ?? payload?.groups?.[0] ?? 'user'
        console.log('User:', username.value, '| Rolle:', role.value)
    }

    async function _updateRoleFromWhoami() {
        const whoami = await _fetchWhoami()
        if (whoami) {
            if (whoami.isAdmin) role.value = 'admin'
            else if (whoami.role) role.value = whoami.role
            else if (whoami.roles?.[0]) role.value = whoami.roles[0]
            console.log('Rolle aktualisiert via whoami:', role.value)
            const n = whoami.name || whoami.username || whoami.displayName
            if (n) username.value = n
        }
    }

    async function initOidc() {
        loading.value = true
        try {
            if (window.location.search.includes('code=')) {
                await _handleCallback()
                return
            }
            if (sessionStorage.getItem(LOGOUT_KEY)) {
                sessionStorage.removeItem(LOGOUT_KEY)
                loggedIn.value = false
                return
            }
            const savedToken = localStorage.getItem(TOKEN_KEY)
            if (savedToken) {
                const savedIdToken   = localStorage.getItem('oidc_id_token')
                const savedRefresh   = localStorage.getItem('oidc_refresh_token')
                _applyToken(savedToken, savedIdToken, savedRefresh)
                await _updateRoleFromWhoami()
                loggedIn.value = true
                return
            }
        } catch (e) {
            console.warn('OIDC-Init:', e.message)
            errorMessage.value = 'Session expired – please sign in again.'
        } finally {
            initialized.value = true
            loading.value = false
        }
        loggedIn.value = false
    }

    function cleanUrl() {
        window.history.replaceState({}, '', window.location.pathname)
    }

    async function _handleCallback() {
        const params       = new URLSearchParams(window.location.search)
        const code         = params.get('code')
        const returnState  = params.get('state')
        const savedState   = sessionStorage.getItem('docpouch_oidc_state')
        const codeVerifier = sessionStorage.getItem('docpouch_oidc_code_verifier')
        const redirectUri  = sessionStorage.getItem('docpouch_oidc_redirect_uri') ?? OIDC_CONFIG.redirectUri
        const clientId     = sessionStorage.getItem('docpouch_oidc_client_id')    ?? OIDC_CONFIG.clientId

        cleanUrl()

        if (!code || returnState !== savedState) {
            ['docpouch_oidc_state','docpouch_oidc_code_verifier',
              'docpouch_oidc_issuer','docpouch_oidc_client_id',
              'docpouch_oidc_redirect_uri'].forEach(k => sessionStorage.removeItem(k))
            errorMessage.value = 'Invalid OIDC callback.'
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
            errorMessage.value = 'Token exchange failed (' + resp.status + ')'
            loggedIn.value = false
            return
        }

        const tokens = await resp.json()
        localStorage.setItem(TOKEN_KEY, tokens.access_token)
        if (tokens.refresh_token) localStorage.setItem('oidc_refresh_token', tokens.refresh_token)
        if (tokens.id_token) localStorage.setItem('oidc_id_token', tokens.id_token)
        _applyToken(tokens.access_token, tokens.id_token, tokens.refresh_token, tokens.expires_in)
        await _updateRoleFromWhoami()

        ;['docpouch_oidc_state','docpouch_oidc_code_verifier',
          'docpouch_oidc_issuer','docpouch_oidc_client_id',
          'docpouch_oidc_redirect_uri'].forEach(k => sessionStorage.removeItem(k))

        loggedIn.value = true
    }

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
            })
            window.location.href = `${discovery.authorization_endpoint}?${loginParams}`
        } catch (e) {
            errorMessage.value = 'Login failed: ' + e.message
            loading.value = false
        }
    }

    function logout() {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem('oidc_id_token')
        localStorage.removeItem('oidc_refresh_token')
        sessionStorage.setItem(LOGOUT_KEY, '1')
        setClientToken(null)
        client.clearOidcTokens()
        loggedIn.value = false
        username.value = null
        role.value     = 'user'
    }

    return {
        initialized, loggedIn, username, role, errorMessage, loading,
        isAdmin, isInstructor, canEdit, canManageDits,
        initOidc, startLogin, logout
    }
})

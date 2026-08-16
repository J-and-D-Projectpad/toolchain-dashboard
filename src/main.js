import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router.js'
import App from './App.vue'
import './assets/styles/main.css'
import { useAuthStore } from './stores/auth.js'

const VERSION_KEY = 'dashboard_app_version'
const RELOADED_KEY = 'dashboard_checked_version'
const BASE = import.meta.env.BASE_URL

async function ensureCurrentVersion() {
    try {
        const res = await fetch(`${BASE}version.json?cb=${Date.now()}`, { cache: 'no-store' })
        const data = await res.json()
        const remote = data && data.version ? data.version : null
        if (!remote) return
        const local = localStorage.getItem(VERSION_KEY)
        if (local !== remote) {
            localStorage.setItem(VERSION_KEY, remote)
            const alreadyReloaded = sessionStorage.getItem(RELOADED_KEY) === '1'
            if (alreadyReloaded) return
            sessionStorage.setItem(RELOADED_KEY, '1')
            const url = window.location.href
            const hashIdx = url.indexOf('#')
            const base = hashIdx === -1 ? url : url.slice(0, hashIdx)
            const hash = hashIdx === -1 ? '' : url.slice(hashIdx)
            const sep = base.includes('?') ? '&' : '?'
            window.location.replace(base + sep + 'v=' + encodeURIComponent(remote) + hash)
        }
    } catch (e) {
        console.warn('Version check skipped:', e)
    }
}

async function boot() {
    await ensureCurrentVersion()

    const app = createApp(App)
    const pinia = createPinia()
    app.use(pinia)
    app.use(router)

    const auth = useAuthStore()

    router.beforeEach(async (to) => {
        if (!auth.initialized) await auth.initOidc()
        if (!auth.loggedIn && to.name !== 'home') {
            return { name: 'home' }
        }
        if (to.meta.requiresAdmin && !auth.isAdmin) {
            return { name: 'home' }
        }
    })

    app.mount('#app')
}

boot()

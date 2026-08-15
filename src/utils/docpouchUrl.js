// src/utils/docpouchUrl.js
const LOCAL  = import.meta.env.VITE_DOCPOUCH_LOCAL  ?? 'http://localhost:3030'
const REMOTE = import.meta.env.VITE_DOCPOUCH_REMOTE ?? 'https://docpouch.pantek.app'

const CACHE_TTL = 30_000

async function detect() {
    // Nur im Dev-Build lokal testen; Produktions-Build nutzt immer Remote.
    // (import.meta.env.DEV wird zur Build-Zeit statisch ersetzt.)
    if (import.meta.env.DEV) {
        try {
            const ctrl = new AbortController()
            setTimeout(() => ctrl.abort(), 1500)
            // Ohne no-cors: echte Antwort prüfen (CORS muss in DocPouch erlaubt sein)
            const resp = await fetch(`${LOCAL}/.well-known/openid-configuration`, {
                signal: ctrl.signal
            })
            if (resp.ok) {
                const data = await resp.json()
                if (data.issuer) {
                    console.log('🏠 Lokale DocPouch-Instanz gefunden:', LOCAL)
                    return LOCAL
                }
            }
        } catch {}
    }
    console.log('☁️ Remote DocPouch:', REMOTE)
    return REMOTE
}

let cache = null
let cacheTime = 0

export async function resolveDocPouchUrl() {
    const now = Date.now()
    if (cache && (now - cacheTime) < CACHE_TTL) return cache
    cache = await detect()
    cacheTime = now
    return cache
}

export function getCachedUrl() {
    return cache ?? REMOTE
}

// =============================================================================
// src/services/manifestService.js
// Lädt manifest.json von der URL eines externen Tools (Toolchain-Spec).
// =============================================================================

// Reihenfolge der Kandidaten-URLs für ein Tool:
// 1. registrierte URL wie gespeichert
// 2. Deploy-Pfad-Migration /Tools/ -> /tc/ (Familien-Konvention)
function manifestCandidates(toolUrl) {
    const base = toolUrl.replace(/\/+$/, '')
    const candidates = [`${base}/manifest.json`]
    if (base.includes('/Tools/')) {
        candidates.push(`${base.replace('/Tools/', '/tc/')}/manifest.json`)
    }
    return candidates
}

export async function fetchManifest(toolUrl) {
    let lastError = null
    for (const url of manifestCandidates(toolUrl)) {
        let res
        try {
            res = await fetch(url)
        } catch (e) {
            throw new Error(`Manifest not reachable at ${url}: ${e.message}`)
        }
        if (!res.ok) {
            lastError = new Error(`Manifest fetch failed (${res.status}) – ${url}`)
            continue
        }
        let manifest
        try {
            manifest = await res.json()
        } catch (e) {
            lastError = new Error('Response is not valid JSON: ' + e.message)
            continue
        }
        if (!manifest.tool) {
            lastError = new Error('Invalid manifest: required field "tool" is missing')
            continue
        }
        return manifest
    }
    throw lastError || new Error(`Manifest not found for ${toolUrl}`)
}

// Lädt Manifeste für eine Liste von Tools (parallel, fehlertolerant).
// Gibt eine Map normalizedUrl -> manifest zurück; Tools ohne Manifest fehlen
// einfach in der Map (Fehler werden als string in `errors` gesammelt).
export async function fetchManifestsForTools(tools) {
    const map = new Map()
    const errors = {}
    await Promise.all(tools.map(async (tool) => {
        const url = (tool.toolUrl || tool.url || '').trim()
        if (!url) return
        try {
            map.set(url.replace(/\/+$/, ''), await fetchManifest(url))
        } catch (e) {
            errors[url] = e.message
        }
    }))
    return { manifests: map, errors }
}

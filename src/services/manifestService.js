// =============================================================================
// src/services/manifestService.js
// Lädt manifest.json von der URL eines externen Tools (Toolchain-Spec).
// =============================================================================

export async function fetchManifest(toolUrl) {
    const base = toolUrl.replace(/\/$/, '')
    const url  = `${base}/manifest.json`

    let res
    try {
        res = await fetch(url)
    } catch (e) {
        throw new Error(`Manifest not reachable at ${url}: ${e.message}`)
    }

    if (!res.ok) {
        throw new Error(`Manifest fetch failed (${res.status}) – ${url}`)
    }

    let manifest
    try {
        manifest = await res.json()
    } catch (e) {
        throw new Error('Response is not valid JSON: ' + e.message)
    }

    if (!manifest.tool) {
        throw new Error('Invalid manifest: required field "tool" is missing')
    }

    return manifest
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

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
        throw new Error(`Manifest nicht erreichbar unter ${url}: ${e.message}`)
    }

    if (!res.ok) {
        throw new Error(`Manifest-Abruf fehlgeschlagen (${res.status}) – ${url}`)
    }

    let manifest
    try {
        manifest = await res.json()
    } catch (e) {
        throw new Error('Antwort ist kein gültiges JSON: ' + e.message)
    }

    if (!manifest.tool) {
        throw new Error('Manifest ungültig: Pflichtfeld "tool" fehlt')
    }

    return manifest
}

// =============================================================================
// src/services/setupDocPouch.js
// Wird einmalig nach dem Login aufgerufen (main.js).
// Legt fehlende Document Types und Tool-Definitionen in DocPouch an.
// =============================================================================

import { getTypes, createType, loadDocuments, saveDocument } from './docpouchService.js'
import toolsData from '../data/management-tools.json'

// DocPouch-Typ für Tool-Konfigurationen (reservierter Typ)
const TOOL_DOC_TYPE    = 0
const TOOL_DOC_SUBTYPE = 0

// Mapping: Tool-Name (aus management-tools.json) → Schlüssel, den die Views erwarten
const NAME_TO_KEY = {
    SWOT:         'SWOT',
    PESTEL:       'PESTEL',
    TOWS:         'TOWS',
    Scoring:      'SCORING',
    SysConsens:   'SYS_CONSENS',
    Vision:       'VISION_MISSION_VALUES',
    DistanceCore: 'DISTANCE_CORE',
}

// DOC_TYPES wird aus management-tools.json gebaut: type=1 für alle, subType=tool.id
export const DOC_TYPES = Object.fromEntries(
    toolsData.tools.map(tool => [
        NAME_TO_KEY[tool.name] ?? tool.name.toUpperCase(),
        { type: 1, subType: tool.id }
    ])
)



// =============================================================================
// Document Types anlegen (einmalig)
// Jedes Tool braucht einen eigenen Type in DocPouch (subType = tool.id)
// =============================================================================
async function setupDocumentTypes() {
    let existing = []
    try {
        existing = await getTypes()
    } catch (e) {
        console.warn('⚠️ getTypes fehlgeschlagen:', e.message)
        return
    }

    for (const tool of toolsData.tools) {
        const alreadyExists = existing.some(t =>
            t.type === 1 && t.subType === tool.id
        )
        if (alreadyExists) {
            console.log(`⏭ Type vorhanden: ${tool.name}`)
            continue
        }
        try {
            await createType({
                name:    tool.name,
                type:    1,
                subType: tool.id,
            })
            console.log(`✅ Type angelegt: ${tool.name}`)
        } catch (e) {
            console.warn(`⚠️ Type ${tool.name} nicht angelegt:`, e.message)
        }
    }
}

// =============================================================================
// Tools als Dokumente seeden (einmalig)
// Erlaubt der App, Tools dynamisch aus DocPouch zu laden (toolsStore.js)
// =============================================================================
async function seedTools() {
    let existing = []
    try {
        existing = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
    } catch (e) {
        console.warn('⚠️ loadDocuments fehlgeschlagen:', e.message)
        return
    }

    const existingIds = existing.map(doc => {
        const c = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
        return c?.id
    })

    for (const tool of toolsData.tools) {
        if (existingIds.includes(tool.id)) {
            console.log(`⏭ Tool-Dokument vorhanden: ${tool.name}`)
            continue
        }
        try {
            await saveDocument(tool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, tool)
            console.log(`✅ Tool-Dokument angelegt: ${tool.name}`)
        } catch (e) {
            console.warn(`⚠️ Tool ${tool.name} nicht angelegt:`, e.message)
        }
    }
}

// =============================================================================
// Hauptfunktion – von main.js aufgerufen
// =============================================================================
export async function setupDocPouch() {
    console.log('🔧 setupDocPouch startet…')
    await setupDocumentTypes()
    await seedTools()
    console.log('🎉 setupDocPouch abgeschlossen')
}

import client from '../utils/docpouch.js'

export const STRUCTURE_IDS = {}

export const STRUCTURES = [
    { name: 'VisionMissionValues', type: 1, subType: 1, description: 'Vision, Mission und Corporate Values', fields: [
            { name: 'company',  type: 'string' },
            { name: 'vision',   type: 'string' },
            { name: 'mission',  type: 'string' },
            { name: 'values',   type: 'array', items: 'string' }
        ]},
    { name: 'SWOT', type: 2, subType: 1, description: 'Stärken, Schwächen, Chancen, Risiken', fields: [
            { name: 'title',         type: 'string' },
            { name: 'strengths',     type: 'array', items: 'string' },
            { name: 'weaknesses',    type: 'array', items: 'string' },
            { name: 'opportunities', type: 'array', items: 'string' },
            { name: 'threats',       type: 'array', items: 'string' }
        ]},
    { name: 'PESTEL', type: 3, subType: 1, description: 'Externe Einflussfaktoren', fields: [
            { name: 'title',         type: 'string' },
            { name: 'political',     type: 'array', items: 'string' },
            { name: 'economic',      type: 'array', items: 'string' },
            { name: 'social',        type: 'array', items: 'string' },
            { name: 'technological', type: 'array', items: 'string' },
            { name: 'environmental', type: 'array', items: 'string' },
            { name: 'legal',         type: 'array', items: 'string' }
        ]},
    { name: 'TOWS', type: 4, subType: 1, description: 'Strategieentwicklung aus SWOT', fields: [
            { name: 'title',         type: 'string' },
            { name: 'so_strategies', type: 'array', items: 'string' },
            { name: 'st_strategies', type: 'array', items: 'string' },
            { name: 'wo_strategies', type: 'array', items: 'string' },
            { name: 'wt_strategies', type: 'array', items: 'string' }
        ]},
    { name: 'Scoring', type: 5, subType: 1, description: 'Bewertungsmatrix', fields: [
            { name: 'title',        type: 'string' },
            { name: 'alternatives', type: 'array', items: 'string' },
            { name: 'criteria',     type: 'array', items: 'string' },
            { name: 'scores',       type: 'array', items: 'string' }
        ]},
    { name: 'DistanceCore', type: 6, subType: 1, description: 'Distanz vom Kern-Mapper', fields: [
            { name: 'title',               type: 'string' },
            { name: 'customerSegments',    type: 'string' },
            { name: 'products',            type: 'string' },
            { name: 'geographies',         type: 'string' },
            { name: 'capabilities',        type: 'string' },
            { name: 'verticalIntegration', type: 'string' },
            { name: 'channels',            type: 'string' },
            { name: 'needs',               type: 'string' },
            { name: 'opportunities',       type: 'array', items: 'string' }
        ]},
    { name: 'SysConsens', type: 7, subType: 1, description: 'Systemischer Konsens', fields: [
            { name: 'title',        type: 'string' },
            { name: 'question',     type: 'string' },
            { name: 'options',      type: 'array', items: 'string' },
            { name: 'participants', type: 'array', items: 'string' },
            { name: 'votes',        type: 'array', items: 'string' }
        ]}
]

// Backward-compatible DOC_TYPES export (derived from STRUCTURES)
export const DOC_TYPES = {}
STRUCTURES.forEach(s => {
    const key = s.name.toUpperCase().replace(/([A-Z])/g, '_$1').toUpperCase().replace(/^_/, '')
    DOC_TYPES[key] = { type: s.type, subType: s.subType }
})

export const setupDocPouch = async () => {
    console.log('🚀 Setup DocPouch gestartet...')

    const existingStructures = await client.getStructures()
    console.log('📋 Vorhandene Strukturen:', existingStructures.length, existingStructures.map(s => JSON.stringify({id: s._id, title: s.title, name: s.name})))

    for (const structure of STRUCTURES) {
        const existing = existingStructures.find(s =>
            s.title === structure.name || s.name === structure.name
        )
        console.log(`🔍 Suche "${structure.name}" → ${existing ? 'gefunden: ' + existing._id : 'NICHT gefunden'}`)
        if (existing) {
            STRUCTURE_IDS[structure.name] = existing._id
        } else {
            const created = await client.createStructure(structure)
            STRUCTURE_IDS[structure.name] = created._id
            console.log(`✅ Structure angelegt: ${structure.name}`)
        }
    }

    console.log('🎉 Setup abgeschlossen!')
}
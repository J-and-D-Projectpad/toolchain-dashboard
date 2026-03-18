import client from '../utils/docpouch.js'

export const STRUCTURE_IDS = {}
export const DOC_TYPES = {
    VISION_MISSION_VALUES: { type: 1, subType: 1 },
    SWOT:                  { type: 2, subType: 1 },
    PESTEL:                { type: 3, subType: 1 },
    TOWS:                  { type: 4, subType: 1 },
    SCORING:               { type: 5, subType: 1 },
    DISTANCE_CORE:         { type: 6, subType: 1 },
    SYS_CONSENS:           { type: 7, subType: 1 },
}

const structures = [
    { name: 'VisionMissionValues', fields: [
            { name: 'company',  type: 'string' },
            { name: 'vision',   type: 'string' },
            { name: 'mission',  type: 'string' },
            { name: 'values',   type: 'array', items: 'string' }
        ]},
    { name: 'SWOT', fields: [
            { name: 'title',         type: 'string' },
            { name: 'strengths',     type: 'array', items: 'string' },
            { name: 'weaknesses',    type: 'array', items: 'string' },
            { name: 'opportunities', type: 'array', items: 'string' },
            { name: 'threats',       type: 'array', items: 'string' }
        ]},
    { name: 'PESTEL', fields: [
            { name: 'title',         type: 'string' },
            { name: 'political',     type: 'array', items: 'string' },
            { name: 'economic',      type: 'array', items: 'string' },
            { name: 'social',        type: 'array', items: 'string' },
            { name: 'technological', type: 'array', items: 'string' },
            { name: 'environmental', type: 'array', items: 'string' },
            { name: 'legal',         type: 'array', items: 'string' }
        ]},
    { name: 'TOWS', fields: [
            { name: 'title',         type: 'string' },
            { name: 'so_strategies', type: 'array', items: 'string' },
            { name: 'st_strategies', type: 'array', items: 'string' },
            { name: 'wo_strategies', type: 'array', items: 'string' },
            { name: 'wt_strategies', type: 'array', items: 'string' }
        ]},
    { name: 'Scoring', fields: [
            { name: 'title',        type: 'string' },
            { name: 'alternatives', type: 'array', items: 'string' },
            { name: 'criteria',     type: 'array', items: 'string' },
            { name: 'scores',       type: 'array', items: 'string' }
        ]},
    { name: 'DistanceCore', fields: [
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
    { name: 'SysConsens', fields: [
            { name: 'title',        type: 'string' },
            { name: 'question',     type: 'string' },
            { name: 'options',      type: 'array', items: 'string' },
            { name: 'participants', type: 'array', items: 'string' },
            { name: 'votes',        type: 'array', items: 'string' }
        ]}
]

const docTypes = [
    { name: 'VisionMissionValues', description: 'Vision, Mission und Corporate Values', ...DOC_TYPES.VISION_MISSION_VALUES },
    { name: 'SWOT',                description: 'Stärken, Schwächen, Chancen, Risiken', ...DOC_TYPES.SWOT },
    { name: 'PESTEL',              description: 'Externe Einflussfaktoren',              ...DOC_TYPES.PESTEL },
    { name: 'TOWS',                description: 'Strategieentwicklung aus SWOT',         ...DOC_TYPES.TOWS },
    { name: 'Scoring',             description: 'Bewertungsmatrix',                      ...DOC_TYPES.SCORING },
    { name: 'DistanceCore',        description: 'Distanz vom Kern-Mapper',               ...DOC_TYPES.DISTANCE_CORE },
    { name: 'SysConsens',          description: 'Systemischer Konsens',                  ...DOC_TYPES.SYS_CONSENS },
]

export const setupDocPouch = async () => {
    console.log('🚀 Setup DocPouch gestartet...')

    const existingStructures = await client.getStructures()
    console.log('📋 Vorhandene Strukturen:', existingStructures.length, existingStructures.map(s => JSON.stringify({id: s._id, title: s.title, name: s.name})))
    const structureIds = {}
    for (const structure of structures) {
        const existing = existingStructures.find(s =>
            s.title === structure.name || s.name === structure.name
        )
        console.log(`🔍 Suche "${structure.name}" → ${existing ? 'gefunden: ' + existing._id : 'NICHT gefunden'}`)
        if (existing) {
            structureIds[structure.name] = existing._id
            STRUCTURE_IDS[structure.name] = existing._id
        } else {
            const created = await client.createStructure(structure)
            structureIds[structure.name] = created._id
            STRUCTURE_IDS[structure.name] = created._id
            console.log(`✅ Structure angelegt: ${structure.name}`)
        }
    }

    const existingTypes = await client.getTypes()
    for (const docType of docTypes) {
        const existing = existingTypes.find(t =>
            t.type === docType.type && t.subType === docType.subType
        )
        if (existing) {
            console.log(`✅ DocumentType bereits vorhanden: ${docType.name}`)
        } else {
            await client.createType({
                ...docType,
                defaultStructureID: structureIds[docType.name]
            })
            console.log(`✅ DocumentType neu angelegt: ${docType.name}`)
        }
    }

    console.log('🎉 Setup abgeschlossen!')
}

export const cleanupDuplicateTypes = async () => {
    const allTypes = await client.getTypes()
    console.log(`📋 ${allTypes.length} Document Types gefunden`)

    const seen = {}
    for (const t of allTypes) {
        const key = `${t.type}-${t.subType}`
        if (seen[key]) {
            await client.removeType(t._id)
            console.log(`🗑 Dublette gelöscht: ${t.name} (${t._id})`)
        } else {
            seen[key] = t
        }
    }
    console.log('✅ Bereinigung abgeschlossen!')
}
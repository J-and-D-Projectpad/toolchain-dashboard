import { getTypes, createType, loadDocuments, saveDocument } from './docpouchService.js'
import toolsData from '../data/management-tools.json'

// DocPouch type/subType taxonomy:
//   type: 0 = system config       subType: 0 = tool definitions
//                                 subType: 1 = Cases
//   type: 1 = normative tools     subType: tool.id
//   type: 2 = strategic tools     subType: tool.id
//   type: 3 = operative tools     subType: tool.id
//   type: 4 = toolchain config    subType: 0 = mapping templates
//   type: 99 = consolidated docs  subType: 1 = toolchain export

const TOOL_DOC_TYPE    = 0
const TOOL_DOC_SUBTYPE = 0
const MAPPING_TEMPLATE_TYPE    = 4
const MAPPING_TEMPLATE_SUBTYPE = 0

const TYPE_STR_TO_NUM = { normative: 1, strategic: 2, operative: 3 }

const NAME_TO_KEY = {
    SWOT:         'SWOT',
    PESTEL:       'PESTEL',
    TOWS:         'TOWS',
    Scoring:      'SCORING',
    SysConsens:   'SYS_CONSENS',
    Vision:       'VISION_MISSION_VALUES',
    DistanceCore: 'DISTANCE_CORE',
}

export const DOC_TYPES = {
    ...Object.fromEntries(
        toolsData.tools.map(tool => [
            NAME_TO_KEY[tool.name] ?? tool.name.toUpperCase(),
            { type: TYPE_STR_TO_NUM[tool.type] ?? 1, subType: tool.id }
        ])
    ),
    MAPPING_TEMPLATE: { type: MAPPING_TEMPLATE_TYPE, subType: MAPPING_TEMPLATE_SUBTYPE }
}

const EXTRA_TYPES = [
    { name: 'MappingTemplate', type: MAPPING_TEMPLATE_TYPE, subType: MAPPING_TEMPLATE_SUBTYPE },
]

async function setupDocumentTypes() {
    let existing = []
    try {
        existing = await getTypes()
    } catch (e) {
        console.warn('getTypes failed:', e.message)
        return
    }

    for (const tool of toolsData.tools) {
        const numType = TYPE_STR_TO_NUM[tool.type] ?? 1
        const alreadyExists = existing.some(t =>
            t.type === numType && t.subType === tool.id
        )
        if (alreadyExists) continue
        try {
            await createType({ name: tool.name, type: numType, subType: tool.id })
            console.log(`Type created: ${tool.name} (type=${numType}, subType=${tool.id})`)
        } catch (e) {
            console.warn(`Type ${tool.name} not created:`, e.message)
        }
    }

    for (const xt of EXTRA_TYPES) {
        const alreadyExists = existing.some(t => t.type === xt.type && t.subType === xt.subType)
        if (alreadyExists) continue
        try {
            await createType({ name: xt.name, type: xt.type, subType: xt.subType })
            console.log(`Type created: ${xt.name} (type=${xt.type}, subType=${xt.subType})`)
        } catch (e) {
            console.warn(`Type ${xt.name} not created:`, e.message)
        }
    }
}

async function seedTools() {
    let existing = []
    try {
        existing = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
    } catch (e) {
        console.warn('loadDocuments failed:', e.message)
        return
    }

    const existingIds = existing.map(doc => {
        const c = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
        return c?.id
    })

    for (const tool of toolsData.tools) {
        if (existingIds.includes(tool.id)) continue
        try {
            await saveDocument(tool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, tool)
            console.log(`Tool seeded: ${tool.name}`)
        } catch (e) {
            console.warn(`Tool ${tool.name} not seeded:`, e.message)
        }
    }
}

function buildDefaultTemplate() {
    return {
        name: 'PawCam Standard-Toolchain',
        description: 'Vordefinierte Feld-Verknüpfungen für die PawCam-Toolchain (Vision → PESTEL → SWOT → TOWS → Scoring → SysConsens)',
        entries: [
            // Vision → PESTEL
            { id: 'v2p_1', targetTool: 'PESTEL', targetField: 'political',   mappingType: 'basis',       hint: 'Politische Implikationen aus Vision/Mission ableiten',      sources: [{ tool: 'Vision', field: 'vision' }, { tool: 'Vision', field: 'mission' }] },
            { id: 'v2p_2', targetTool: 'PESTEL', targetField: 'economic',     mappingType: 'basis',       hint: 'Wirtschaftliche Faktoren aus Unternehmenswerten ableiten', sources: [{ tool: 'Vision', field: 'values' }] },
            { id: 'v2p_3', targetTool: 'PESTEL', targetField: 'social',       mappingType: 'hintergrund', hint: 'Soziale Aspekte der Mission als Hintergrund',              sources: [{ tool: 'Vision', field: 'mission' }] },
            { id: 'v2p_4', targetTool: 'PESTEL', targetField: 'technological', mappingType: 'hintergrund', hint: 'Technologische Relevanz aus Vision ableiten',              sources: [{ tool: 'Vision', field: 'vision' }] },
            // PESTEL → SWOT
            { id: 'p2s_1', targetTool: 'SWOT', targetField: 'opportunities', mappingType: 'basis',  hint: 'Positive externe Trends als Chancen übernehmen',  sources: [{ tool: 'PESTEL', field: 'social' }, { tool: 'PESTEL', field: 'technological' }, { tool: 'PESTEL', field: 'economic' }] },
            { id: 'p2s_2', targetTool: 'SWOT', targetField: 'threats',       mappingType: 'basis',  hint: 'Negative externe Faktoren als Risiken übernehmen',  sources: [{ tool: 'PESTEL', field: 'political' }, { tool: 'PESTEL', field: 'legal' }, { tool: 'PESTEL', field: 'environmental' }] },
            // Vision → SWOT
            { id: 'v2s_1', targetTool: 'SWOT', targetField: 'strengths',  mappingType: 'basis',       hint: 'Stärken aus Vision, Mission und Werten ableiten', sources: [{ tool: 'Vision', field: 'vision' }, { tool: 'Vision', field: 'mission' }, { tool: 'Vision', field: 'values' }] },
            { id: 'v2s_2', targetTool: 'SWOT', targetField: 'weaknesses', mappingType: 'hintergrund', hint: 'Schwächen als Lücken zwischen Vision und Realität',  sources: [{ tool: 'Vision', field: 'vision' }] },
            // SWOT → TOWS
            { id: 's2t_1', targetTool: 'TOWS', targetField: 'so_strategies', mappingType: 'basis', hint: 'SO-Strategien: Stärken nutzen um Chancen zu ergreifen', sources: [{ tool: 'SWOT', field: 'strengths' }, { tool: 'SWOT', field: 'opportunities' }] },
            { id: 's2t_2', targetTool: 'TOWS', targetField: 'st_strategies', mappingType: 'basis', hint: 'ST-Strategien: Stärken nutzen um Risiken abzuwehren',  sources: [{ tool: 'SWOT', field: 'strengths' }, { tool: 'SWOT', field: 'threats' }] },
            { id: 's2t_3', targetTool: 'TOWS', targetField: 'wo_strategies', mappingType: 'basis', hint: 'WO-Strategien: Chancen nutzen um Schwächen zu überwinden', sources: [{ tool: 'SWOT', field: 'weaknesses' }, { tool: 'SWOT', field: 'opportunities' }] },
            { id: 's2t_4', targetTool: 'TOWS', targetField: 'wt_strategies', mappingType: 'basis', hint: 'WT-Strategien: Risiken minimieren trotz Schwächen',    sources: [{ tool: 'SWOT', field: 'weaknesses' }, { tool: 'SWOT', field: 'threats' }] },
            // TOWS → Scoring
            { id: 't2c_1', targetTool: 'Scoring', targetField: 'alternatives', mappingType: 'direkt', hint: 'TOWS-Strategien als zu bewertende Alternativen', sources: [{ tool: 'TOWS', field: 'so_strategies' }] },
            // Scoring → SysConsens
            { id: 'c2y_1', targetTool: 'SysConsens', targetField: 'options', mappingType: 'direkt', hint: 'Top-bewertete Alternativen zur Abstimmung stellen', sources: [{ tool: 'Scoring', field: 'alternatives' }] },
        ]
    }
}

async function seedMappingTemplate() {
    let existing = []
    try { existing = await loadDocuments(MAPPING_TEMPLATE_TYPE, MAPPING_TEMPLATE_SUBTYPE) }
    catch { return }
    if (existing.length > 0) return
    try {
        await saveDocument('PawCam Standard-Toolchain', MAPPING_TEMPLATE_TYPE, MAPPING_TEMPLATE_SUBTYPE, buildDefaultTemplate())
        console.log('Mapping template seeded')
    } catch (e) {
        console.warn('Mapping template not seeded:', e.message)
    }
}

export async function setupDocPouch() {
    console.log('setupDocPouch started')
    await setupDocumentTypes()
    await seedTools()
    await seedMappingTemplate()
    console.log('setupDocPouch done')
}

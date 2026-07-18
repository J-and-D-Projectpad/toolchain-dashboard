import { loadDocuments, saveDocument, listStructures, createStructure } from './docpouchService.js'
import toolsData from '../data/management-tools.json'

const TOOL_DOC_TYPE    = 0
const TOOL_DOC_SUBTYPE = 0

const NAME_TO_KEY = {
    SWOT:         'SWOT',
    PESTEL:       'PESTEL',
    TOWS:         'TOWS',
    Scoring:      'SCORING',
    SysConsens:   'SYS_CONSENS',
    Vision:       'VISION_MISSION_VALUES',
    DistanceCore: 'DISTANCE_CORE',
}

const TYPE_MAP = { normative: 1, strategic: 2, operative: 3 }

export const DOC_TYPES = Object.fromEntries(
    toolsData.tools.map(tool => {
        const key = NAME_TO_KEY[tool.name] ?? tool.name.toUpperCase()
        return [key, { type: TYPE_MAP[tool.type] ?? 1, subType: tool.id }]
    })
)

const TOOL_STRUCTURES = [
  {
    title: 'SWOT',
    fields: [
      { name: 'strengths', label: 'Stärken (Strengths)', type: 'string', multi: true, icon: '💪', placeholder: 'Stärke eintragen…' },
      { name: 'weaknesses', label: 'Schwächen (Weaknesses)', type: 'string', multi: true, icon: '⚠️', placeholder: 'Schwäche eintragen…' },
      { name: 'opportunities', label: 'Chancen (Opportunities)', type: 'string', multi: true, icon: '🌟', placeholder: 'Chance eintragen…' },
      { name: 'threats', label: 'Risiken (Threats)', type: 'string', multi: true, icon: '🔥', placeholder: 'Risiko eintragen…' },
    ]
  },
  {
    title: 'PESTEL',
    fields: [
      { name: 'political', label: 'Politisch', type: 'string', multi: true, icon: '🏛️', placeholder: 'Politischer Faktor…' },
      { name: 'economic', label: 'Wirtschaftlich', type: 'string', multi: true, icon: '💰', placeholder: 'Wirtschaftlicher Faktor…' },
      { name: 'social', label: 'Sozial', type: 'string', multi: true, icon: '👥', placeholder: 'Sozialer Faktor…' },
      { name: 'technological', label: 'Technologisch', type: 'string', multi: true, icon: '⚙️', placeholder: 'Technologischer Faktor…' },
      { name: 'environmental', label: 'Umwelt', type: 'string', multi: true, icon: '🌿', placeholder: 'Umweltfaktor…' },
      { name: 'legal', label: 'Rechtlich', type: 'string', multi: true, icon: '⚖️', placeholder: 'Rechtlicher Faktor…' },
    ]
  },
  {
    title: 'TOWS',
    fields: [
      { name: 'so_strategies', label: 'SO-Strategien', type: 'string', multi: true, icon: '🚀', placeholder: 'SO-Strategie…' },
      { name: 'wo_strategies', label: 'WO-Strategien', type: 'string', multi: true, icon: '🔧', placeholder: 'WO-Strategie…' },
      { name: 'st_strategies', label: 'ST-Strategien', type: 'string', multi: true, icon: '🛡️', placeholder: 'ST-Strategie…' },
      { name: 'wt_strategies', label: 'WT-Strategien', type: 'string', multi: true, icon: '⚠️', placeholder: 'WT-Strategie…' },
    ]
  },
  {
    title: 'Scoring',
    fields: [
      { name: 'criteria', label: 'Kriterien', type: 'string', multi: true, icon: '📋', placeholder: 'Kriterium…' },
      { name: 'options', label: 'Optionen', type: 'string', multi: true, icon: '🎯', placeholder: 'Option…' },
      { name: 'scores', label: 'Bewertungen', type: 'string', multi: true, icon: '📊', placeholder: 'Bewertung…' },
    ]
  },
  {
    title: 'SysConsens',
    fields: [
      { name: 'proposals', label: 'Vorschläge', type: 'string', multi: true, icon: '💡', placeholder: 'Vorschlag…' },
      { name: 'votes', label: 'Abstimmungen', type: 'string', multi: true, icon: '🗳️', placeholder: 'Abstimmung…' },
      { name: 'result', label: 'Ergebnis', type: 'string', icon: '✅', placeholder: 'Ergebnis…' },
    ]
  },
  {
    title: 'Vision',
    fields: [
      { name: 'vision', label: 'Vision', type: 'string', icon: '🔭', placeholder: 'Vision…' },
      { name: 'mission', label: 'Mission', type: 'string', icon: '🎯', placeholder: 'Mission…' },
      { name: 'values', label: 'Werte', type: 'string', multi: true, icon: '💎', placeholder: 'Wert…' },
    ]
  },
  {
    title: 'DistanceCore',
    fields: [
      { name: 'core_elements', label: 'Kernelemente', type: 'string', multi: true, icon: '🎯', placeholder: 'Kernelement…' },
      { name: 'distance_factors', label: 'Distanzfaktoren', type: 'string', multi: true, icon: '📏', placeholder: 'Distanzfaktor…' },
      { name: 'analysis', label: 'Analyse', type: 'string', icon: '📝', placeholder: 'Analyse…' },
    ]
  },
]

async function seedStructures() {
  let existing = []
  try {
    existing = await listStructures()
  } catch (e) {
    console.warn('listStructures fehlgeschlagen:', e.message)
    return
  }

  for (const s of TOOL_STRUCTURES) {
    if (existing.some(e => e.name === s.title || e.title === s.title)) {
      console.log('Struktur vorhanden:', s.title)
      continue
    }
    try {
      await createStructure(s.title, s.fields)
      console.log('Struktur angelegt:', s.title)
    } catch (e) {
      console.warn('Struktur', s.title, 'nicht angelegt:', e.message)
    }
  }
}

async function seedTools() {
    let existing = []
    try {
        existing = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE)
    } catch (e) {
        console.warn('loadDocuments fehlgeschlagen:', e.message)
        return
    }

    const existingIds = existing.map(doc => {
        const c = typeof doc.content === 'string' ? JSON.parse(doc.content) : doc.content
        return c?.id
    })

    for (const tool of toolsData.tools) {
        if (existingIds.includes(tool.id)) {
            console.log('Tool-Dokument vorhanden:', tool.name)
            continue
        }
        try {
            await saveDocument(tool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, tool)
            console.log('Tool-Dokument angelegt:', tool.name)
        } catch (e) {
            console.warn('Tool', tool.name, 'nicht angelegt:', e.message)
        }
    }
}

export async function setupDocPouch() {
    console.log('setupDocPouch startet…')
    await seedStructures()
    await seedTools()
    console.log('setupDocPouch abgeschlossen')
}

import {
  loadDocuments,
  saveDocument,
  listStructures,
  createStructure,
  updateStructure,
} from "./docpouchService.js";
import toolsData from "../data/management-tools.json";

const TOOL_DOC_TYPE = 0;
const TOOL_DOC_SUBTYPE = 0;

const NAME_TO_KEY = {
  SWOT: "SWOT",
  PESTEL: "PESTEL",
  TOWS: "TOWS",
  Scoring: "SCORING",
  SysConsens: "SYS_CONSENS",
  Vision: "VISION_MISSION_VALUES",
  DistanceCore: "DISTANCE_CORE",
  Kano: "KANO",
  TAMSAMSOM: "TAM_SAM_SOM",
  Ranker: "RANKER",
  ToolManager: "TOOL_MANAGER",
};

const TYPE_MAP = { normative: 1, strategic: 2, operative: 3 };

export const DOC_TYPES = Object.fromEntries(
  toolsData.tools.map((tool) => {
    const key = NAME_TO_KEY[tool.name] ?? tool.name.toUpperCase();
    return [key, { type: TYPE_MAP[tool.type] ?? 1, subType: tool.id }];
  }),
);

const TOOL_STRUCTURES = [
  {
    title: "SWOT",
    fields: [
      {
        name: "strengths",
        label: "Strengths",
        type: "string",
        multi: true,
        icon: "💪",
        placeholder: "Enter a strength…",
      },
      {
        name: "weaknesses",
        label: "Weaknesses",
        type: "string",
        multi: true,
        icon: "⚠️",
        placeholder: "Enter a weakness…",
      },
      {
        name: "opportunities",
        label: "Opportunities",
        type: "string",
        multi: true,
        icon: "🌟",
        placeholder: "Enter an opportunity…",
      },
      {
        name: "threats",
        label: "Threats",
        type: "string",
        multi: true,
        icon: "🔥",
        placeholder: "Enter a threat…",
      },
    ],
  },
  {
    title: "PESTEL",
    fields: [
      {
        name: "political",
        label: "Political",
        type: "string",
        multi: true,
        icon: "🏛️",
        placeholder: "Political factor…",
      },
      {
        name: "economic",
        label: "Economic",
        type: "string",
        multi: true,
        icon: "💰",
        placeholder: "Economic factor…",
      },
      {
        name: "social",
        label: "Social",
        type: "string",
        multi: true,
        icon: "👥",
        placeholder: "Social factor…",
      },
      {
        name: "technological",
        label: "Technological",
        type: "string",
        multi: true,
        icon: "⚙️",
        placeholder: "Technological factor…",
      },
      {
        name: "environmental",
        label: "Environment",
        type: "string",
        multi: true,
        icon: "🌿",
        placeholder: "Environmental factor…",
      },
      {
        name: "legal",
        label: "Legal",
        type: "string",
        multi: true,
        icon: "⚖️",
        placeholder: "Legal factor…",
      },
    ],
  },
  {
    title: "TOWS",
    fields: [
      {
        name: "so_strategies",
        label: "SO Strategies",
        type: "string",
        multi: true,
        icon: "🚀",
        placeholder: "SO strategy…",
      },
      {
        name: "wo_strategies",
        label: "WO Strategies",
        type: "string",
        multi: true,
        icon: "🔧",
        placeholder: "WO strategy…",
      },
      {
        name: "st_strategies",
        label: "ST Strategies",
        type: "string",
        multi: true,
        icon: "🛡️",
        placeholder: "ST strategy…",
      },
      {
        name: "wt_strategies",
        label: "WT Strategies",
        type: "string",
        multi: true,
        icon: "⚠️",
        placeholder: "WT strategy…",
      },
    ],
  },
  {
    title: "Scoring",
    fields: [
      {
        name: "alternatives",
        label: "Alternatives",
        type: "string",
        multi: true,
        icon: "🎯",
        placeholder: "Alternative…",
      },
      {
        name: "criteria",
        label: "Criteria",
        type: "string",
        multi: true,
        icon: "📋",
        placeholder: "Criterion…",
      },
      {
        name: "scores",
        label: "Ratings",
        type: "string",
        multi: true,
        icon: "📊",
        placeholder: "Rating…",
      },
    ],
  },
  {
    title: "SysConsens",
    fields: [
      {
        name: "proposals",
        label: "Proposals",
        type: "string",
        multi: true,
        icon: "💡",
        placeholder: "Proposal…",
      },
      {
        name: "votes",
        label: "Votes",
        type: "string",
        multi: true,
        icon: "🗳️",
        placeholder: "Vote…",
      },
      {
        name: "result",
        label: "Result",
        type: "string",
        icon: "✅",
        placeholder: "Result…",
      },
    ],
  },
  {
    title: "Vision",
    fields: [
      {
        name: "vision",
        label: "Vision",
        type: "string",
        icon: "🔭",
        placeholder: "Vision…",
      },
      {
        name: "mission",
        label: "Mission",
        type: "string",
        icon: "🎯",
        placeholder: "Mission…",
      },
      {
        name: "values",
        label: "Values",
        type: "string",
        multi: true,
        icon: "💎",
        placeholder: "Value…",
      },
    ],
  },
  {
    title: "DistanceCore",
    fields: [
      {
        name: "core_elements",
        label: "Core elements",
        type: "string",
        multi: true,
        icon: "🎯",
        placeholder: "Core element…",
      },
      {
        name: "distance_factors",
        label: "Distance factors",
        type: "string",
        multi: true,
        icon: "📏",
        placeholder: "Distance factor…",
      },
      {
        name: "analysis",
        label: "Analysis",
        type: "string",
        icon: "📝",
        placeholder: "Analysis…",
      },
    ],
  },
];

async function seedStructures() {
  let existing = [];
  try {
    existing = await listStructures();
  } catch (e) {
    console.warn("listStructures fehlgeschlagen:", e.message);
    return;
  }

  for (const s of TOOL_STRUCTURES) {
    if (existing.some((e) => e.name === s.title || e.title === s.title)) {
      console.log("Struktur vorhanden:", s.title);
      continue;
    }
    try {
      await createStructure(s.title, s.fields);
      console.log("Struktur angelegt:", s.title);
    } catch (e) {
      console.warn("Struktur", s.title, "nicht angelegt:", e.message);
    }
  }

  // Migration: Scoring-Struktur – veraltetes Feld "options" -> "alternatives"
  // (die PawCam-Beispieldaten und management-tools.json verwenden "alternatives").
  try {
    const scoring = existing.find(
      (e) => e.name === "Scoring" || e.title === "Scoring",
    );
    if (scoring) {
      const fields = scoring.fields || [];
      if (
        fields.some((f) => f.name === "options") &&
        !fields.some((f) => f.name === "alternatives")
      ) {
        const migrated = fields.map((f) =>
          f.name === "options"
            ? {
                ...f,
                name: "alternatives",
                label: f.label ?? f.displayName ?? "Alternatives",
              }
            : f,
        );
        await updateStructure(
          scoring._id,
          scoring.title || "Scoring",
          migrated,
        );
        console.log("Scoring-Struktur migriert: options -> alternatives");
      }
    }
  } catch (e) {
    console.warn("Scoring-Struktur-Migration fehlgeschlagen:", e.message);
  }
}

async function seedTools() {
  let existing = [];
  try {
    existing = await loadDocuments(TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE);
  } catch (e) {
    console.warn("loadDocuments fehlgeschlagen:", e.message);
    return;
  }

  const existingIds = existing.map((doc) => {
    const c =
      typeof doc.content === "string" ? JSON.parse(doc.content) : doc.content;
    return c?.id;
  });

  for (const tool of toolsData.tools) {
    if (existingIds.includes(tool.id)) {
      console.log("Tool-Dokument vorhanden:", tool.name);
      continue;
    }
    try {
      await saveDocument(tool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, tool);
      console.log("Tool-Dokument angelegt:", tool.name);
    } catch (e) {
      console.warn("Tool", tool.name, "nicht angelegt:", e.message);
    }
  }
}

export async function setupDocPouch() {
  console.log("setupDocPouch startet…");
  await seedStructures();
  await seedTools();
  console.log("setupDocPouch abgeschlossen");
}

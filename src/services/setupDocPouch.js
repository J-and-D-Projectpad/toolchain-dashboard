import {
  loadDocuments,
  saveDocument,
  updateDocument,
  listStructures,
  createStructure,
  updateStructure,
} from "./docpouchService.js";
import toolsData from "../data/management-tools.json";
import { toolUrlFromSlug } from "../utils/toolBase.js";
import { SEED_STRUCTURES, REF_PREFIX } from "../utils/seedStructures.js";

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
    return [];
  }

  // Strukturen brauchen eine explizite (type, subType)-Platzierung. Für die
  // Tool-Strukturen entspricht sie der Toolchain-Position aus DOC_TYPES.
  const placementFor = (title) => {
    const key = NAME_TO_KEY[title] ?? title.toUpperCase();
    return DOC_TYPES[key] ?? { type: 0, subType: 0 };
  };

  const allStructures = [...existing];
  for (const s of TOOL_STRUCTURES) {
    if (existing.some((e) => e.name === s.title || e.title === s.title)) {
      console.log("Struktur vorhanden:", s.title);
      continue;
    }
    const placement = placementFor(s.title);
    try {
      const created = await createStructure(
        s.title,
        s.fields,
        placement.type,
        placement.subType,
      );
      if (created) allStructures.push(created);
      console.log("Struktur angelegt:", s.title);
    } catch (e) {
      console.warn("Struktur", s.title, "nicht angelegt:", e.message);
    }
  }

  // Dashboard-owned structures (D8): Data Import String (0/2),
  // Data Import Template (0/1), Documents Flow Recommendation (0/3) and the
  // Tool Definition (0/0). Seeded in array order so __REF__ targets exist.
  for (const seed of SEED_STRUCTURES) {
    if (
      allStructures.some((e) => e.name === seed.name || e.title === seed.name)
    ) {
      continue;
    }
    const fields = seed.fields.map((field) => {
      if (!field.items?.startsWith(REF_PREFIX)) return field;
      const refName = field.items.slice(REF_PREFIX.length);
      const target = allStructures.find(
        (s) => s.name === refName || s.title === refName,
      );
      return target?._id ? { ...field, items: target._id } : field;
    });
    try {
      const created = await createStructure(
        seed.name,
        fields,
        seed.type,
        seed.subType,
        seed.description,
      );
      if (created) allStructures.push(created);
      console.log("Struktur angelegt:", seed.name);
    } catch (e) {
      console.warn("Struktur", seed.name, "nicht angelegt:", e.message);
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
          scoring.type ?? 0,
          scoring.subType ?? 0,
          scoring.description ?? "",
        );
        console.log("Scoring-Struktur migriert: options -> alternatives");
      }
    }
  } catch (e) {
    console.warn("Scoring-Struktur-Migration fehlgeschlagen:", e.message);
  }
  return allStructures;
}

// Fills the D2 content shape without overwriting values an operator already
// edited (used for both fresh seeds and legacy-document migration).
function withToolDefaults(content, tool, structureByName) {
  const ownStructure =
    structureByName.get(String(tool.name).toLowerCase()) || null;
  return {
    ...content,
    url: content.url || toolUrlFromSlug(content.slug || tool.slug),
    responsible: content.responsible ?? "",
    icon: content.icon ?? tool.icon ?? "",
    incomingDataStructureIDs: content.incomingDataStructureIDs ?? [],
    outgoingDataStructureIDs:
      content.outgoingDataStructureIDs ??
      (ownStructure?._id ? [ownStructure._id] : []),
    assignments: content.assignments ?? {},
  };
}

async function seedTools(structures = []) {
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

  const structureByName = new Map(
    structures
      .filter((s) => s?._id && s.name)
      .map((s) => [String(s.name).toLowerCase(), s]),
  );

  // Migration: legacy seeds from management-tools.json lack the D2 fields.
  for (const doc of existing) {
    const content =
      typeof doc.content === "string"
        ? JSON.parse(doc.content)
        : doc.content || {};
    const tool = toolsData.tools.find((t) => t.id === content.id);
    if (!tool) continue;
    const patched = withToolDefaults(content, tool, structureByName);
    if (JSON.stringify(patched) === JSON.stringify(content)) continue;
    try {
      await updateDocument(doc._id, {
        _id: doc._id,
        title: doc.title || `Tool — ${patched.name || tool.name}`,
        content: patched,
        type: TOOL_DOC_TYPE,
        subType: TOOL_DOC_SUBTYPE,
        public: true,
      });
      console.log("Tool-Dokument migriert:", tool.name);
    } catch (e) {
      console.warn("Tool", tool.name, "nicht migriert:", e.message);
    }
  }

  for (const tool of toolsData.tools) {
    if (existingIds.includes(tool.id)) {
      console.log("Tool-Dokument vorhanden:", tool.name);
      continue;
    }
    // Seed every 0/0 tool document with the complete D2 content shape. The
    // static catalogue only carries UI metadata (slug/link/emoji icon), so the
    // discovery URL and the D2 arrays/assignments are derived/filled here.
    const seeded = withToolDefaults({ ...tool }, tool, structureByName);
    try {
      await saveDocument(tool.name, TOOL_DOC_TYPE, TOOL_DOC_SUBTYPE, seeded);
      console.log("Tool-Dokument angelegt:", tool.name);
    } catch (e) {
      console.warn("Tool", tool.name, "nicht angelegt:", e.message);
    }
  }
}

export async function setupDocPouch() {
  console.log("setupDocPouch startet…");
  const structures = await seedStructures();
  await seedTools(structures);
  console.log("setupDocPouch abgeschlossen");
}

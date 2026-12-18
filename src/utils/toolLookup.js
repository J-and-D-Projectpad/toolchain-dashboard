// =============================================================================
// src/utils/toolLookup.js
// Tool-agnostische Helfer: Tools, Strukturen und DocPouch-Platzierungen
// (type/subType) werden aus den DATEN abgeleitet – keine Tool-Namen im Code.
// =============================================================================

// Toolchain-Ebene → DocPouch-"type" (Standard, falls ein Tool keine eigene
// Platzierung `docType: { type, subType }` mitbringt).
export const TYPE_MAP = { normative: 1, strategic: 2, operative: 3 };

// "DISTANCE_CORE", "Distance Core", "distancecore" → "distancecore"
export function normKey(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// Alle Schlüssel, unter denen ein Tool gefunden werden kann.
export function toolKeys(tool) {
  if (!tool) return [];
  const link =
    typeof tool.link === "string" && tool.link.startsWith("/")
      ? tool.link.slice(1)
      : "";
  return [tool.slug, tool.name, tool.structureName, link]
    .filter(Boolean)
    .map(normKey)
    .filter(Boolean);
}

// Sucht ein Tool per Slug, Name, Strukturname oder Router-Link.
export function findTool(tools, key) {
  const k = normKey(key);
  if (!k || !Array.isArray(tools)) return null;
  return tools.find((t) => toolKeys(t).includes(k)) ?? null;
}

// DocPouch-Platzierung eines Tools:
// 1) explizit im Tool-Dokument (`docType: { type, subType }`)
// 2) sonst abgeleitet: Ebene (normative/strategic/operative) + Tool-ID
export function docTypeFor(tool) {
  if (!tool) return null;
  const d = tool.docType;
  if (
    d &&
    d.type !== "" &&
    d.subType !== "" &&
    Number.isFinite(Number(d.type)) &&
    Number.isFinite(Number(d.subType))
  ) {
    return { type: Number(d.type), subType: Number(d.subType) };
  }
  const subType = Number(tool.id);
  if (tool.id == null || !Number.isFinite(subType)) return null;
  return { type: TYPE_MAP[tool.type] ?? 1, subType };
}

// Findet die Eingabe-Struktur eines Tools (per Name/Titel der Struktur).
export function findStructureForTool(structures, tool, extraKey) {
  if (!Array.isArray(structures)) return null;
  const keys = new Set([...toolKeys(tool), normKey(extraKey)].filter(Boolean));
  if (!keys.size) return null;
  return (
    structures.find(
      (s) => keys.has(normKey(s?.name)) || keys.has(normKey(s?.title)),
    ) ?? null
  );
}

// Platzierung (type/subType) einer Struktur:
// 1) explizit angegebene Nummern (z.B. aus einer Konfig-Datei) gewinnen,
// 2) sonst wird die Struktur per Name in DocPouch nachgeschlagen
//    (nur wenn der Name eindeutig ist).
export function resolveStructurePlacement(structures, name, explicit = {}) {
  if (
    explicit.type != null &&
    explicit.subType != null &&
    explicit.type !== "" &&
    explicit.subType !== ""
  ) {
    return { type: Number(explicit.type), subType: Number(explicit.subType) };
  }
  const k = normKey(name);
  if (!k) return null;
  const candidates = (structures || []).filter(
    (s) =>
      s &&
      s.type != null &&
      s.subType != null &&
      (normKey(s.name) === k || normKey(s.title) === k),
  );
  if (candidates.length !== 1) return null;
  return {
    type: Number(candidates[0].type),
    subType: Number(candidates[0].subType),
  };
}

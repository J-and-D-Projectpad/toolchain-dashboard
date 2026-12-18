// =============================================================================
// src/utils/toolLookup.js
// Tool-agnostische Helfer: Tools, Strukturen und DocPouch-Platzierungen
// (type/subType) werden aus den DATEN abgeleitet – keine Tool-Namen im Code.
// =============================================================================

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

// ── Rollen (Vertrag: Tool-Definition in DocPouch) ─────────────────────────
// Wo die Dokumente eines Tools liegen, steht AUSSCHLIESSLICH in der
// Tool-Definition (0/0) unter `assignments[rolle] = { structureId, type, subType }`.
// Der Tool Manager legt sie an (Manifest → Rollen-Review). Das Dashboard
// rechnet keine eigenen Nummern aus.

const isNum = (v) => v !== "" && v != null && Number.isFinite(Number(v));

// Alle zugeordneten Rollen eines Tools, mit Richtung aus dem Manifest.
// Richtung ohne Angabe = "provides" (wie in portGraph.js / PORTS.md).
export function toolRoles(tool) {
  const asg = tool?.assignments;
  if (!asg || typeof asg !== "object") return [];
  const manifestRoles = Array.isArray(tool?.manifest?.roles)
    ? tool.manifest.roles
    : [];
  return Object.entries(asg)
    .filter(([, a]) => a && a.structureId && isNum(a.type) && isNum(a.subType))
    .map(([key, a]) => {
      const role = manifestRoles.find((r) => (r?.key ?? r?.name) === key);
      return {
        key,
        direction: role?.direction ?? "provides",
        description: role?.description ?? "",
        structureId: a.structureId,
        type: Number(a.type),
        subType: Number(a.subType),
      };
    });
}

// Rollen, in die das Tool selbst schreibt (provides/both).
export function writableRoles(tool) {
  return toolRoles(tool).filter(
    (r) => r.direction === "provides" || r.direction === "both",
  );
}

// Eine Rolle wählen: per Schlüssel, per Strukturname/-ID, sonst die einzige
// beschreibbare Rolle. Mehrdeutig oder nichts zugeordnet → null.
export function pickRole(
  tool,
  { roleKey, structureId, structureName, structures } = {},
) {
  const roles = toolRoles(tool);
  if (!roles.length) return null;
  if (roleKey) {
    const byKey = roles.find((r) => r.key === roleKey);
    if (byKey) return byKey;
  }
  if (structureId) {
    const byId = roles.find((r) => r.structureId === structureId);
    if (byId) return byId;
  }
  if (structureName && Array.isArray(structures)) {
    const k = normKey(structureName);
    const byName = roles.find((r) => {
      const s = structures.find((x) => x?._id === r.structureId);
      return s && (normKey(s.name) === k || normKey(s.title) === k);
    });
    if (byName) return byName;
  }
  const writable = writableRoles(tool);
  return writable.length === 1 ? writable[0] : null;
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

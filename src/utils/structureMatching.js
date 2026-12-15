import { newStemmer } from "snowball-stemmers";
import { toolSpecificFields } from "./provenanceFields.js";

const STRUCTURE_SYNONYMS = {
  criterion: ["criteria", "measure", "metric"],
  criteria: ["criterion", "measures", "metrics"],
  desc: ["description", "details", "summary"],
  description: ["desc", "details", "summary"],
  set: ["collection", "container", "group", "list"],
  collection: ["set", "list", "group"],
  container: ["set", "collection", "list"],
  list: ["set", "collection"],
  group: ["set", "collection"],
  name: ["title", "label"],
  title: ["name", "label"],
  label: ["name", "title"],
  value: ["amount", "number"],
  amount: ["value", "number"],
};

const TYPE_COMPATIBILITY = {
  string: ["text", "name", "desc", "description"],
  text: ["string"],
  number: ["integer", "float", "double", "numeric", "amount", "value", "score"],
  integer: ["number"],
  float: ["number"],
  double: ["number"],
  boolean: ["bool", "flag"],
  bool: ["boolean"],
  array: ["list", "set", "collection"],
  list: ["array"],
  object: ["struct", "document", "record"],
  struct: ["object"],
  document: ["object"],
  record: ["object"],
};

export const SUGGESTION_THRESHOLD = 0.35;
const englishStem = newStemmer("english");

function readRoleKey(role) {
  return (role?.key ?? role?.name ?? "").toString().trim();
}

function readFieldKey(field) {
  if (!field) return "";
  return (field.key ?? field.name ?? "").toString().trim();
}

function readFieldDisplay(field, fallback) {
  if (!field) return fallback;
  return (field.display ?? field.displayName ?? fallback).toString();
}

function normalizeWord(raw) {
  if (!raw) return "";
  const cleaned = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  if (!cleaned) return "";
  return englishStem.stem(cleaned);
}

function tokenize(raw) {
  if (!raw) return [];
  return String(raw)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => englishStem.stem(t));
}

function jaccard(a, b) {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const t of setA) if (setB.has(t)) intersection++;
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function areSynonyms(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const synA = STRUCTURE_SYNONYMS[a] || [];
  const synB = STRUCTURE_SYNONYMS[b] || [];
  return synA.includes(b) || synB.includes(a);
}

function compareFieldNameScore(manifestKey, structKey) {
  const m = normalizeWord(manifestKey);
  const s = normalizeWord(structKey);
  if (!m || !s) return 0;
  if (m === s) return 1.0;
  if (areSynonyms(m, s)) return 0.85;
  const tokensA = tokenize(manifestKey);
  const tokensB = tokenize(structKey);
  if (tokensA.length > 0 && tokensB.length > 0) {
    const overlap = jaccard(tokensA, tokensB);
    if (overlap >= 0.5) return Math.max(0.4, overlap);
  }
  return 0;
}

function compareFieldTypeScore(manifestType, structType) {
  const m = (manifestType || "").toLowerCase();
  const s = (structType || "").toLowerCase();
  if (!m || !s) return 0;
  if (m === s) return 1.0;
  if ((TYPE_COMPATIBILITY[m] || []).includes(s)) return 0.6;
  if ((TYPE_COMPATIBILITY[s] || []).includes(m)) return 0.6;
  return 0;
}

function scoreFieldShape(role, structure) {
  // sourceDocs/inheritedData are shared provenance conventions, not
  // tool-specific signals – compare only the remaining fields (D11).
  const manifestFields = toolSpecificFields(role.structure);
  if (manifestFields.length === 0) {
    return { nameScore: 0, typeScore: 0, fieldScore: 0, matchedField: false };
  }
  const structFields = Array.isArray(structure.fields) ? structure.fields : [];
  if (structFields.length === 0) {
    return { nameScore: 0, typeScore: 0, fieldScore: 0, matchedField: false };
  }
  let nameSum = 0,
    typeSum = 0;
  let matchedAny = false;
  for (const mf of manifestFields) {
    const mKey = readFieldKey(mf);
    if (!mKey) continue;
    let best = { name: 0, type: 0, matched: false };
    for (const sf of structFields) {
      const n = compareFieldNameScore(mKey, sf.name || "");
      if (n <= best.name) continue;
      const t = compareFieldTypeScore(mf.type, sf.type);
      best = { name: n, type: t, matched: true };
    }
    if (best.matched) {
      matchedAny = true;
      nameSum += best.name;
      typeSum += best.type;
    }
  }
  const denom = manifestFields.length;
  const avgName = matchedAny ? nameSum / denom : 0;
  const avgType = matchedAny ? typeSum / denom : 0;
  const fieldScore = 0.7 * avgName + 0.3 * avgType;
  return {
    nameScore: avgName,
    typeScore: avgType,
    fieldScore,
    matchedField: matchedAny,
  };
}

function referenceBoostFor(role, structure) {
  if (!role.structure) return { boost: 0, matched: undefined };
  const structStem = normalizeWord(structure.name);
  if (!structStem) return { boost: 0, matched: undefined };
  for (const mf of role.structure) {
    const ref = mf.reference;
    if (!ref) continue;
    const refStem = normalizeWord(ref);
    if (refStem && refStem === structStem) return { boost: 0.3, matched: ref };
    if (refStem && areSynonyms(refStem, structStem))
      return { boost: 0.2, matched: ref };
  }
  return { boost: 0, matched: undefined };
}

function nameFallbackScore(role, structure) {
  const roleKey = normalizeWord(readRoleKey(role));
  const structName = normalizeWord(structure.name);
  if (!roleKey || !structName) return 0;
  if (roleKey === structName) return 1.0;
  if (areSynonyms(roleKey, structName)) return 0.85;
  const roleTokens = tokenize(readRoleKey(role));
  const structTokens = tokenize(structure.name);
  if (roleTokens.length > 0 && structTokens.length > 0) {
    const overlap = jaccard(roleTokens, structTokens);
    if (overlap >= 0.5) return Math.max(0.4, overlap);
  }
  return 0;
}

function scoreMatch(role, structure) {
  const hasManifestFields = toolSpecificFields(role.structure).length > 0;
  if (!hasManifestFields) {
    const fb = nameFallbackScore(role, structure);
    return {
      structure,
      score: fb,
      nameScore: fb,
      typeScore: 0,
      fieldScore: 0,
      referenceBoost: 0,
      fallback: true,
    };
  }
  const { nameScore, typeScore, fieldScore } = scoreFieldShape(role, structure);
  const { boost, matched } = referenceBoostFor(role, structure);
  const total = Math.min(1, fieldScore + boost);
  return {
    structure,
    score: total,
    nameScore,
    typeScore,
    fieldScore,
    referenceBoost: boost,
    matchedReference: matched,
    fallback: false,
  };
}

export function findMatchesForRoles(manifest, dataStructures) {
  const out = {};
  for (const role of manifest.roles || []) {
    const roleKey = readRoleKey(role);
    if (!roleKey) continue;
    const candidates = dataStructures
      .map((s) => scoreMatch(role, s))
      .sort((a, b) => b.score - a.score);
    const best = candidates[0];
    out[roleKey] = best && best.score >= SUGGESTION_THRESHOLD ? best : null;
  }
  return out;
}

export function findTopMatchesForRoles(manifest, dataStructures, limit = 5) {
  const out = {};
  for (const role of manifest.roles || []) {
    const roleKey = readRoleKey(role);
    if (!roleKey) continue;
    const ranked = dataStructures
      .map((s) => scoreMatch(role, s))
      .filter((s) => s.score >= SUGGESTION_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    out[roleKey] = ranked;
  }
  return out;
}

export function buildRoleScoring(role, dataStructures) {
  return dataStructures
    .map((s) => ({ structure: s, score: scoreMatch(role, s).score }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const at = a.structure.type ?? 0;
      const bt = b.structure.type ?? 0;
      if (at !== bt) return at - bt;
      const as = a.structure.subType ?? 0;
      const bs = b.structure.subType ?? 0;
      return as !== bs
        ? as - bs
        : (a.structure.name || "").localeCompare(b.structure.name || "");
    });
}

export function manifestFieldTypeToStructureType(type) {
  if (!type) return "string";
  const t = type.toLowerCase();
  if (["string", "number", "boolean", "array", "object"].includes(t)) return t;
  return "string";
}

export function manifestRoleToFields(role) {
  if (!role.structure) return [];
  return role.structure
    .map((f) => {
      const key = readFieldKey(f);
      if (!key) return null;
      const field = {
        name: key,
        displayName: readFieldDisplay(f, key),
        type: manifestFieldTypeToStructureType(f.type),
      };
      if (f.items) field.items = f.items;
      if (f.structure) field.structure = f.structure;
      return field;
    })
    .filter(Boolean);
}

export function referencesOfRole(role) {
  if (!role.structure) return [];
  const refs = new Set();
  for (const f of role.structure) {
    if (f.items) refs.add(f.items);
    if (f.type === "object" && f.structure) refs.add(f.structure);
  }
  return Array.from(refs);
}

export function buildReferenceGraph(roles) {
  const graph = {};
  for (const role of roles) {
    const key = readRoleKey(role);
    if (!key) continue;
    graph[key] = referencesOfRole(role);
  }
  return graph;
}

export function topologicalOrder(graph) {
  const inDegree = {};
  const reverse = {};
  for (const [node, deps] of Object.entries(graph)) {
    if (!(node in inDegree)) inDegree[node] = 0;
    if (!(node in reverse)) reverse[node] = [];
    for (const dep of deps) {
      if (!(dep in inDegree)) inDegree[dep] = 0;
      inDegree[node] = (inDegree[node] || 0) + 1;
      if (!(dep in reverse)) reverse[dep] = [];
      reverse[dep].push(node);
    }
  }
  const queue = Object.entries(inDegree)
    .filter(([, d]) => d === 0)
    .map(([n]) => n)
    .sort();
  const order = [];
  while (queue.length > 0) {
    const node = queue.shift();
    order.push(node);
    for (const next of reverse[node] || []) {
      inDegree[next] = (inDegree[next] || 0) - 1;
      if (inDegree[next] === 0) {
        queue.push(next);
        queue.sort();
      }
    }
  }
  if (order.length !== Object.keys(inDegree).length) {
    const remaining = Object.entries(inDegree)
      .filter(([, d]) => d > 0)
      .map(([n]) => n);
    return { order: [], cycle: remaining };
  }
  return { order, cycle: null };
}

export function nextFreeType(existingTypes) {
  const used = new Set(existingTypes);
  let candidate = 1;
  while (used.has(candidate)) candidate++;
  return candidate;
}

export function normalizeManifestRoles(manifest) {
  const rawRoles = Array.isArray(manifest.roles) ? manifest.roles : [];
  return rawRoles
    .map((role) => {
      const key = readRoleKey(role);
      if (!key) return null;
      const rawStructure = Array.isArray(role.structure) ? role.structure : [];
      const structure = rawStructure
        .map((f) => {
          const fieldKey = readFieldKey(f);
          if (!fieldKey) return null;
          return { ...f, key: fieldKey };
        })
        .filter(Boolean);
      return { ...role, key, structure };
    })
    .filter(Boolean);
}

export function countUnassignedRoles(manifest, assignments) {
  const roles = manifest.roles || [];
  if (!roles.length) return 0;
  const assigns = assignments || {};
  let unassigned = 0;
  for (const role of roles) {
    const roleKey = readRoleKey(role);
    if (!roleKey) continue;
    const a = assigns[roleKey];
    const hasType =
      a && a.type !== undefined && a.type !== null && a.type !== "";
    const hasSubType =
      a && a.subType !== undefined && a.subType !== null && a.subType !== "";
    const hasStructureId =
      a && typeof a.structureId === "string" && a.structureId.length > 0;
    if (!hasType || !hasSubType || !hasStructureId) unassigned++;
  }
  return unassigned;
}

export { readRoleKey, readFieldKey, readFieldDisplay };

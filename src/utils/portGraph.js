// src/utils/portGraph.js
// Port-Graph über Tool-Manifeste.
// Portiert aus toolchain-manifest/scripts/chain.js (CourseWeaver), konsistent
// mit der TTM-Struktur-Match-Logik in structureMatching.js:
// - gestemmte Feldnamen + Synonyme
// - TYPE_COMPATIBILITY (TTM-Tabelle)
// - Reference-/Items-Boost
// - Coverage-Penalty (Erweiterung gegenüber TTM: verhindert 1.00-Kanten, die nur
//   auf einem gemeinsamen `title`-Feld beruhen)
// Kanten-Schwelle = TTM SUGGESTION_THRESHOLD (0.35).
import { newStemmer } from "snowball-stemmers";
import { toolSpecificFields } from "./provenanceFields.js";

const englishStem = newStemmer("english");
const SUGGESTION_THRESHOLD = 0.35;

const ROLE_SYNONYMS = {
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
  goal: ["goals", "objective"],
  goals: ["goal"],
  issue: ["problem"],
  problem: ["issue"],
};

const TYPE_COMPATIBILITY = {
  string: ["string", "text", "name", "desc", "description"],
  text: ["string"],
  number: [
    "number",
    "integer",
    "float",
    "double",
    "numeric",
    "amount",
    "value",
    "score",
  ],
  integer: ["number"],
  float: ["number"],
  double: ["number"],
  boolean: ["boolean", "bool", "flag"],
  bool: ["boolean"],
  array: ["array", "list", "set", "collection"],
  list: ["array"],
  object: ["object", "struct", "document", "record"],
  struct: ["object"],
  document: ["object"],
  record: ["object"],
};

function normalizeWord(raw) {
  if (!raw) return "";
  const cleaned = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  return cleaned ? englishStem.stem(cleaned) : "";
}

function areSynonyms(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return (
    (ROLE_SYNONYMS[a] || []).includes(b) || (ROLE_SYNONYMS[b] || []).includes(a)
  );
}

function jaccard(a, b) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  let inter = 0;
  for (const t of new Set(a)) if (setB.has(t)) inter++;
  return inter / (a.length + b.length - inter);
}

function nameSim(a, b) {
  const ma = normalizeWord(a);
  const mb = normalizeWord(b);
  if (!ma || !mb) return 0;
  if (ma === mb) return 1.0;
  if (areSynonyms(ma, mb)) return 0.85;
  const ta = String(a)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => englishStem.stem(t));
  const tb = String(b)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => englishStem.stem(t));
  const overlap = jaccard(ta, tb);
  if (overlap >= 0.5) return Math.max(0.4, overlap);
  return 0;
}

function typeSim(a, b) {
  const ma = (a || "").toLowerCase();
  const mb = (b || "").toLowerCase();
  if (!ma || !mb) return 0;
  if (ma === mb) return 1;
  return (TYPE_COMPATIBILITY[ma] || []).includes(mb) ||
    (TYPE_COMPATIBILITY[mb] || []).includes(ma)
    ? 1
    : 0;
}

function readKey(obj) {
  return (obj?.key ?? obj?.name ?? "").toString().trim();
}
function readName(obj) {
  return (obj?.name ?? obj?.key ?? "").toString().trim();
}

function roleSim(consumeRole, provideRole) {
  // Ignore shared provenance conventions (sourceDocs/inheritedData) so they do
  // not score 1.0 for every pair and inflate all suggestion scores (D11).
  const mf = toolSpecificFields(consumeRole.structure);
  const sf = toolSpecificFields(provideRole.structure);
  if (mf.length === 0 || sf.length === 0) {
    const s = nameSim(readName(consumeRole), readName(provideRole));
    if (s >= 1.0) return 1.0;
    if (s >= 0.85) return s;
    const ta = String(readName(consumeRole))
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const tb = String(readName(provideRole))
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const overlap = jaccard(ta, tb);
    return overlap >= 0.5 ? Math.max(0.4, overlap) : 0;
  }
  let nameSum = 0,
    typeSum = 0,
    matched = 0;
  for (const f of mf) {
    const fk = readKey(f);
    if (!fk) continue;
    let bestName = 0,
      bestType = 0;
    for (const g of sf) {
      const n = nameSim(fk, readKey(g));
      if (n > bestName) {
        bestName = n;
        bestType = typeSim(f.type, g.type);
      } else if (n === bestName && n > 0)
        bestType = Math.max(bestType, typeSim(f.type, g.type));
    }
    if (bestName > 0) {
      nameSum += bestName;
      typeSum += bestType;
      matched++;
    }
  }
  if (matched === 0) return 0;
  const coverage = matched / Math.max(mf.length, sf.length);
  const fieldScore = 0.7 * (nameSum / matched) + 0.3 * (typeSum / matched);
  let refBoost = 0;
  const provideKey = normalizeWord(readName(provideRole));
  for (const f of mf) {
    const ref = normalizeWord(f.reference ?? f.items ?? "");
    if (!ref || !provideKey) continue;
    if (ref === provideKey) refBoost = Math.max(refBoost, 0.3);
    else if (areSynonyms(ref, provideKey)) refBoost = Math.max(refBoost, 0.2);
  }
  return Math.min(1, fieldScore * coverage + refBoost);
}

function directionOf(role) {
  // PORTS.md §1: undeclared direction means "provides". A consumer must opt in
  // with direction: "consumes" (or "both"), otherwise any two manifests would
  // connect implicitly (D15).
  return role?.direction ?? "provides";
}

function directionAllows(provideRole, consumeRole) {
  const pd = directionOf(provideRole);
  const cd = directionOf(consumeRole);
  return (
    (pd === "provides" || pd === "both") && (cd === "consumes" || cd === "both")
  );
}

/**
 * Baut den Port-Graph aus geladenen Manifesten.
 * @param {Record<string, object>} manifestsByKey  key = stabiler Tool-Key (toolUrl)
 * @returns {{ ports: object, edges: Array }}
 */
export function computePortGraph(manifestsByKey) {
  const ports = {};
  for (const [key, manifest] of Object.entries(manifestsByKey)) {
    if (!manifest || !Array.isArray(manifest.roles)) continue;
    ports[key] = {
      tool: manifest.tool || key,
      version: manifest.version || null,
      manifest,
      provides: manifest.roles.map((r) => readName(r)),
      roles: manifest.roles,
    };
  }
  const keys = Object.keys(ports);
  const edges = [];
  for (const srcKey of keys) {
    const src = ports[srcKey];
    for (const dstKey of keys) {
      if (dstKey === srcKey) continue;
      const dst = ports[dstKey];
      for (const provideRole of src.manifest.roles) {
        for (const consumeRole of dst.manifest.roles) {
          if (!directionAllows(provideRole, consumeRole)) continue;
          const score = roleSim(consumeRole, provideRole);
          if (score >= SUGGESTION_THRESHOLD) {
            edges.push({
              from: srcKey,
              to: dstKey,
              fromRole: readName(provideRole),
              toRole: readName(consumeRole),
              fromRoleKey: readKey(provideRole),
              toRoleKey: readKey(consumeRole),
              score: Number(score.toFixed(2)),
              rule: provideRole.structure?.length
                ? "structure"
                : "name-fallback",
            });
          }
        }
      }
    }
  }
  edges.sort((a, b) => b.score - a.score);
  return { ports, edges };
}

export { SUGGESTION_THRESHOLD };

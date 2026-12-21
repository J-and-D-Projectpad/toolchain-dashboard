// Structured data-flow mappings ("fieldMappings") — the second-class DIT
// mechanism, complementing the legacy `importString` value templates.
//
// Normative precedence (documentation "Tool Runtime Data Access"):
//   If a DIT entry carries a non-empty `fieldMappings` array, it is the
//   authoritative import definition and `importString` is ignored. Entries
//   without `fieldMappings` fall back to `importString` (legacy documents).
//   New materialisations and all AI-agent-driven registrations write
//   `fieldMappings`; legacy documents keep working unchanged.
//
// Path syntax: dot-separated segments, each optionally followed by an
// `[id=<value>]` filter that selects one element of an array field,
// e.g. `opportunities[id=O1].name`. Filters must come after a segment name
// and the id value must not contain `]` or `.`.
//
// Validation ("beim Schreiben"): every mapping is checked before a DIT is
// materialised — path syntax, and the FIRST segment of both source and target
// paths must exist in the respective structure's field list. Deeper segments
// cannot be validated because manifest structures declare fields flatly.

const SEGMENT_RE = /^[A-Za-z_][A-Za-z0-9_]*(\[id=[^\][.]+\])?$/;
const ID_FILTER_RE = /\[id=([^\]]+)\]$/;

/**
 * Parses a mapping path into segments.
 * @param {string} path e.g. `opportunities[id=O1].name`
 * @returns {Array<{name: string, idFilter?: string}>}
 * @throws {Error} when the path syntax is invalid
 */
export function parseMappingPath(path) {
  const raw = String(path ?? "").trim();
  if (!raw) throw new Error("Empty mapping path");
  return raw.split(".").map((part) => {
    const segment = part.trim();
    if (!SEGMENT_RE.test(segment)) {
      throw new Error(
        `Invalid path segment "${segment}" in "${raw}" — expected name or name[id=<value>]`,
      );
    }
    const filterMatch = ID_FILTER_RE.exec(segment);
    return {
      name: segment.replace(ID_FILTER_RE, ""),
      idFilter: filterMatch ? filterMatch[1] : undefined,
    };
  });
}

/**
 * Reads a (possibly dotted) path from a document's content.
 * `segment[id=value]` selects the array element whose `id` matches;
 * arrays without a filter continue the path over every element (map).
 * @returns {*} undefined when the path does not resolve
 */
export function readPath(content, path) {
  let segments;
  try {
    segments = parseMappingPath(path);
  } catch {
    return undefined;
  }
  return segments.reduce((current, { name, idFilter }) => {
    if (current === undefined || current === null) return undefined;
    let value;
    if (Array.isArray(current) && idFilter === undefined) {
      value = current.map((item) => (item == null ? undefined : item[name]));
    } else {
      value = current[name];
      if (idFilter !== undefined) {
        value = Array.isArray(value)
          ? value.find((item) => item?.id === idFilter)
          : undefined;
      }
    }
    return value;
  }, content);
}

/**
 * Applies a DIT entry's field mappings to a source document's content.
 * Structured values are carried over unmodified — that is the point of
 * fieldMappings over the legacy string templates.
 * @returns {Object} target path → value (missing/unresolvable paths are omitted)
 */
export function applyFieldMappings(content, fieldMappings) {
  const result = {};
  for (const { source, target } of fieldMappings || []) {
    const value = readPath(content, source);
    if (value === undefined || value === null) continue;
    result[target] = value;
  }
  return result;
}

/**
 * Validates field mappings against the source and target structures.
 * @param {Array<{source: string, target: string}>} mappings
 * @param {Array<{name?: string, key?: string}>} sourceFields Fields of the
 *        incoming (source) structure.
 * @param {Array<{name?: string, key?: string}>} targetFields Fields of the
 *        importing tool's structures (union).
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateFieldMappings(mappings, sourceFields, targetFields) {
  const errors = [];
  // Accepts both field objects ({name|key}) and plain strings.
  const toKeys = (fields) =>
    new Set(
      (fields || [])
        .map((f) =>
          (typeof f === "string" ? f : (f?.key ?? f?.name ?? "")).toString().trim(),
        )
        .filter(Boolean),
    );
  const sourceKeys = toKeys(sourceFields);
  const targetKeys = toKeys(targetFields);

  if (!Array.isArray(mappings) || mappings.length === 0) {
    errors.push("fieldMappings must be a non-empty array");
    return { valid: false, errors };
  }

  mappings.forEach((mapping, index) => {
    const label = `mapping #${index + 1}`;
    if (!mapping || typeof mapping !== "object") {
      errors.push(`${label}: must be an object`);
      return;
    }
    for (const side of ["source", "target"]) {
      const path = mapping[side];
      if (typeof path !== "string" || !path.trim()) {
        errors.push(`${label}: "${side}" must be a non-empty string`);
        continue;
      }
      let segments;
      try {
        segments = parseMappingPath(path);
      } catch (e) {
        errors.push(`${label}: ${e.message}`);
        continue;
      }
      const keys = side === "source" ? sourceKeys : targetKeys;
      if (!keys.size) {
        errors.push(
          `${label}: no ${side} structure fields available to validate against`,
        );
        continue;
      }
      if (!keys.has(segments[0].name)) {
        errors.push(
          `${label}: ${side} path "${path}" starts with unknown field "${segments[0].name}"`,
        );
      }
    }
  });

  return { valid: errors.length === 0, errors };
}

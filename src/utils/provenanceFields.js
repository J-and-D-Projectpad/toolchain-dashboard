// Shared convention fields from the toolchain manifest spec (M5).
// They describe where data came from, not what a tool produces/consumes, and
// must therefore never influence structure/port matching (D11).
export const PROVENANCE_FIELDS = Object.freeze(["sourceDocs", "inheritedData"]);

const PROVENANCE_SET = new Set(PROVENANCE_FIELDS.map((f) => f.toLowerCase()));

export function fieldKeyOf(field) {
  return (field?.key ?? field?.name ?? "").toString().trim();
}

export function isProvenanceField(fieldOrKey) {
  const key =
    typeof fieldOrKey === "string" ? fieldOrKey : fieldKeyOf(fieldOrKey);
  return !!key && PROVENANCE_SET.has(key.toLowerCase());
}

/**
 * Returns only the tool-specific fields of a manifest role/structure.
 * Provenance convention fields are dropped so both matching algorithms compare
 * the same signal set.
 */
export function toolSpecificFields(fields) {
  if (!Array.isArray(fields)) return [];
  return fields.filter((field) => {
    const key = fieldKeyOf(field);
    return !!key && !isProvenanceField(key);
  });
}

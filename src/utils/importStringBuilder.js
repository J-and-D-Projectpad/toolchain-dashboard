// Builds contract-conformant `importString` documents for Data Import String
// records (type 0 / subType 2) from the Dashboard's field mappings.
//
// Contract (documentation "Tool Runtime Data Access"): an importString is a
// value template whose `[field]` / `[nested.path]` placeholders are replaced
// with the source document's field values; remaining text is kept verbatim.
// A consumer assigns the resolved plain text to the entry's `templateName`
// (reference: swot `parseImportPayload`; systemic-consensing resolves per
// option). The Dashboard's mapping table therefore materialises as **one
// Data Import String per target field**: `templateName` carries the target
// field key, the template lists the mapped source fields — see issue #27.
//
// Resolver-safety: the reference resolver replaces every `[...]` pair it
// finds, so templates must never place placeholders next to literal brackets
// (e.g. `[[a], [b]]` or `["[a]"]` are mis-parsed). A plain
// `[source] [source]` template is always safe — hence one document per
// target field instead of a single JSON-object template.

/**
 * Groups mappings by target field (first-appearance order preserved) and
 * renders one import-string document per target field.
 *
 * @param {Array<{source: string, target: string}>} mappings Field mappings from
 *        the Dashboard's data-flow editor (source field of the incoming
 *        structure → target field of the importing tool).
 * @returns {Array<{templateName: string, importString: string}>}
 *          One entry per target field, or [] if nothing is mapped.
 */
export function buildContractImportDocs(mappings) {
  const groups = [];
  const byTarget = new Map();
  for (const { source, target } of mappings || []) {
    if (!source || !target) continue;
    if (!byTarget.has(target)) {
      const group = { templateName: target, sources: [] };
      byTarget.set(target, group);
      groups.push(group);
    }
    byTarget.get(target).sources.push(source);
  }
  return groups.map((group) => ({
    templateName: group.templateName,
    importString: group.sources.map((source) => `[${source}]`).join(" "),
  }));
}

// =============================================================================
// src/utils/flowDocs.js
// Declared vs actual document flows (D8/D10).
//
//  - Declared flows are authored as `Documents Flow Recommendation` (0/3)
//    documents: content.flows[] = { fromStructureId, toToolId, toStructureId }.
//  - Actual flows are reconstructed recursively from each document's
//    content.sourceDocs[].docId provenance chain.
// =============================================================================

export const FLOW_DOC_TYPE = 0;
export const FLOW_DOC_SUBTYPE = 3;
export const FLOW_DOC_NAME = "Documents Flow Recommendation";

export function parseDocContent(doc) {
  const content = doc?.content;
  if (!content) return {};
  if (typeof content === "string") {
    try {
      return JSON.parse(content) || {};
    } catch {
      return {};
    }
  }
  return typeof content === "object" ? content : {};
}

export async function listFlowRecommendations() {
  // Lazy import keeps this module pure for tests/other consumers.
  const { loadDocuments } = await import("../services/docpouchService.js");
  return loadDocuments(FLOW_DOC_TYPE, FLOW_DOC_SUBTYPE);
}

export function isFlowRecommendation(doc) {
  return (
    Number(doc?.type) === FLOW_DOC_TYPE &&
    Number(doc?.subType) === FLOW_DOC_SUBTYPE
  );
}

function str(value) {
  return value === undefined || value === null ? "" : String(value);
}

function toolNameOf(tool) {
  return str(tool?.name || tool?.tool || tool?.title);
}

/**
 * Normalises `content.flows[]` entries and resolves IDs to human-readable tool
 * and structure names where the supplied catalogues allow it.
 *
 * @param {Array} docs - 0/3 documents (or all documents; others are ignored)
 * @param {{structures?: Array, tools?: Array}} catalogues
 */
export function normalizeDeclaredFlows(
  docs,
  { structures = [], tools = [] } = {},
) {
  const structuresById = new Map(
    (structures || []).filter((s) => s?._id).map((s) => [String(s._id), s]),
  );
  // Tools may be flattened store records (docId/name/assignments at top level)
  // or raw 0/0 documents (content.*).
  const toolRecords = (tools || []).map((tool) => {
    const content = parseDocContent(tool);
    return {
      id: str(tool?.docId ?? tool?._id),
      name: toolNameOf(tool) || str(content.name),
      assignments: tool?.assignments || content.assignments || {},
    };
  });
  const toolsById = new Map(
    toolRecords.filter((t) => t.id).map((t) => [t.id, t]),
  );
  // Structure ID -> tool that provides it (via the tool's assignments).
  const ownerByStructureId = new Map();
  for (const tool of toolRecords) {
    for (const assignment of Object.values(tool.assignments || {})) {
      if (assignment?.structureId) {
        ownerByStructureId.set(String(assignment.structureId), tool.name);
      }
    }
  }

  const out = [];
  for (const doc of Array.isArray(docs) ? docs : []) {
    if (!isFlowRecommendation(doc)) continue;
    const content = parseDocContent(doc);
    const flows = Array.isArray(content.flows) ? content.flows : [];
    flows.forEach((flow, index) => {
      if (!flow || typeof flow !== "object") return;
      const fromStructureId = str(
        flow.fromStructureId ?? flow.fromStructure ?? flow.from,
      );
      const toToolId = str(flow.toToolId ?? flow.toTool ?? flow.to);
      const toStructureId = str(
        flow.toStructureId ?? flow.toStructure ?? flow.targetStructureId,
      );
      const fromStructure = structuresById.get(fromStructureId);
      const toStructure = structuresById.get(toStructureId);
      const toToolRecord = toolsById.get(toToolId);
      const fromTool =
        ownerByStructureId.get(fromStructureId) ||
        str(flow.fromTool || flow.fromToolName) ||
        str(fromStructure?.name) ||
        fromStructureId;
      const toTool =
        toolNameOf(toToolRecord) ||
        str(flow.toToolName || flow.toTool) ||
        toToolId;
      if (!fromTool && !toTool) return;
      out.push({
        source: "0/3",
        docId: doc._id,
        index,
        fromStructureId,
        toToolId,
        toStructureId,
        fromStructure: str(fromStructure?.name),
        toStructure: str(toStructure?.name),
        fromTool,
        toTool,
      });
    });
  }
  return out;
}

function sourceDocIdOf(entry) {
  if (typeof entry === "string") return entry;
  if (!entry || typeof entry !== "object") return "";
  return str(entry.docId ?? entry._id ?? entry.id ?? entry.docID);
}

/**
 * Builds actual tool-to-tool edges by following `content.sourceDocs[].docId`
 * recursively (depth-limited, cycle-safe).
 */
export function collectActualFlows(docs, { maxDepth = 8 } = {}) {
  const list = Array.isArray(docs) ? docs : [];
  const byId = new Map(
    list.filter((d) => d?._id).map((d) => [String(d._id), d]),
  );

  // Map (type/subType) and tool document IDs to the owning tool name.
  const toolByPlacement = new Map();
  const toolByDocId = new Map();
  for (const doc of list) {
    if (Number(doc.type) !== 0 || Number(doc.subType) !== 0) continue;
    const content = parseDocContent(doc);
    const name = str(content.name) || str(doc.title);
    if (!name) continue;
    if (doc._id) toolByDocId.set(String(doc._id), name);
    for (const assignment of Object.values(content.assignments || {})) {
      if (
        assignment &&
        assignment.type !== undefined &&
        assignment.subType !== undefined
      ) {
        toolByPlacement.set(
          `${Number(assignment.type)}:${Number(assignment.subType)}`,
          name,
        );
      }
    }
  }

  function labelFor(doc) {
    const content = parseDocContent(doc);
    const toolId = str(content.toolID ?? content.toolId);
    if (toolId && toolByDocId.has(toolId)) return toolByDocId.get(toolId);
    const placement = toolByPlacement.get(
      `${Number(doc?.type)}:${Number(doc?.subType)}`,
    );
    if (placement) return placement;
    return (
      str(content.tool) ||
      str(content.toolName) ||
      str(content.name) ||
      str(doc?.title) ||
      `${Number(doc?.type)}/${Number(doc?.subType)}`
    );
  }

  const edges = new Map();
  const visitedAt = new Map();

  function addEdge(fromTool, toTool, fromDocId, toDocId, depth) {
    if (!fromTool || !toTool) return;
    if (fromTool.trim().toLowerCase() === toTool.trim().toLowerCase()) return;
    const key = `${fromTool} -> ${toTool}`.toLowerCase();
    const existing = edges.get(key);
    if (existing) {
      existing.depth = Math.min(existing.depth, depth);
      if (fromDocId && !existing.fromDocIds.includes(fromDocId))
        existing.fromDocIds.push(fromDocId);
      if (toDocId && !existing.toDocIds.includes(toDocId))
        existing.toDocIds.push(toDocId);
      return;
    }
    edges.set(key, {
      source: "sourceDocs",
      fromTool,
      toTool,
      fromDocIds: fromDocId ? [fromDocId] : [],
      toDocIds: toDocId ? [toDocId] : [],
      depth,
    });
  }

  function walk(doc, depth) {
    if (!doc || depth > maxDepth) return;
    const docId = str(doc._id);
    if (docId) {
      const seen = visitedAt.get(docId);
      if (seen !== undefined && seen <= depth) return;
      visitedAt.set(docId, depth);
    }
    const content = parseDocContent(doc);
    const sources = Array.isArray(content.sourceDocs) ? content.sourceDocs : [];
    const toTool = labelFor(doc);
    for (const entry of sources) {
      const sourceId = sourceDocIdOf(entry);
      const sourceDoc = sourceId ? byId.get(sourceId) : null;
      const fromTool = sourceDoc
        ? labelFor(sourceDoc)
        : str(entry?.tool || entry?.toolName || entry?.name) || sourceId;
      addEdge(fromTool, toTool, sourceId, docId, depth);
      if (sourceDoc) walk(sourceDoc, depth + 1);
    }
  }

  for (const doc of list) walk(doc, 0);
  return [...edges.values()];
}

/**
 * Unions declared and actual flows by tool pair and marks one-sided edges.
 * @returns {Array<{fromTool,toTool,status,declared,actual}>}
 */
export function buildFlowComparison(declared = [], actual = []) {
  const map = new Map();
  const norm = (value) => str(value).trim().toLowerCase();
  function bucket(flow) {
    const key = `${norm(flow.fromTool)}->${norm(flow.toTool)}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        fromTool: flow.fromTool,
        toTool: flow.toTool,
        declared: [],
        actual: [],
      });
    }
    return map.get(key);
  }
  declared.forEach((flow) => bucket(flow).declared.push(flow));
  actual.forEach((flow) => bucket(flow).actual.push(flow));
  return [...map.values()]
    .map((entry) => ({
      ...entry,
      status:
        entry.declared.length && entry.actual.length
          ? "both"
          : entry.declared.length
            ? "declared-only"
            : "actual-only",
    }))
    .sort(
      (a, b) =>
        a.fromTool.localeCompare(b.fromTool) ||
        a.toTool.localeCompare(b.toTool),
    );
}

/** Converts a Case dataFlow mapping into the declared-flow shape. */
export function mappingToDeclaredFlow(mapping) {
  return {
    source: "mapping",
    mappingId: mapping?.id,
    fromTool: str(mapping?.sourceToolName || mapping?.sourceTool),
    toTool: str(mapping?.targetToolName || mapping?.targetTool),
    fromStructure: str(mapping?.sourceStructure),
    fromStructureId: str(mapping?.sourceStructureId),
    toStructureId: str(mapping?.targetStructureId),
    targetField: str(mapping?.targetField),
  };
}

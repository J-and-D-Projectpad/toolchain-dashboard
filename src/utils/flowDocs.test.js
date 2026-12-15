import { describe, it, expect } from "vitest";
import {
  buildFlowComparison,
  collectActualFlows,
  normalizeDeclaredFlows,
} from "./flowDocs.js";

const toolDoc = (id, name, assignments) => ({
  _id: id,
  type: 0,
  subType: 0,
  title: name,
  content: { name, assignments },
});

describe("flowDocs (D8/D10)", () => {
  const docs = [
    toolDoc("tool-a", "A", {
      roleA: { structureId: "sA", type: 1, subType: 0 },
    }),
    toolDoc("tool-b", "B", {
      roleB: { structureId: "sB", type: 1, subType: 1 },
    }),
    {
      _id: "root",
      type: 9,
      subType: 0,
      title: "Root",
      content: { name: "Root" },
    },
    {
      _id: "doc-a",
      type: 1,
      subType: 0,
      title: "A document",
      content: { name: "A document", sourceDocs: [{ docId: "root" }] },
    },
    {
      _id: "doc-b",
      type: 1,
      subType: 1,
      title: "B document",
      content: { name: "B document", sourceDocs: [{ docId: "doc-a" }] },
    },
    {
      _id: "flow-doc",
      type: 0,
      subType: 3,
      title: "Documents Flow Recommendation",
      content: {
        flows: [
          {
            fromStructureId: "sA",
            toToolId: "tool-b",
            toStructureId: "sB",
          },
        ],
      },
    },
  ];

  it("liest deklarierte 0/3-Flows und löst IDs auf", () => {
    const declared = normalizeDeclaredFlows([docs[5]], {
      structures: [
        { _id: "sA", name: "A structure" },
        { _id: "sB", name: "B structure" },
      ],
      tools: docs.slice(0, 2),
    });
    expect(declared).toHaveLength(1);
    expect(declared[0]).toMatchObject({
      fromTool: "A",
      toTool: "B",
      fromStructure: "A structure",
      toStructure: "B structure",
      source: "0/3",
    });
  });

  it("verfolgt sourceDocs rekursiv (mehrere Ebenen)", () => {
    const actual = collectActualFlows(docs);
    const pairs = actual.map((e) => `${e.fromTool}->${e.toTool}`).sort();
    expect(pairs).toContain("A->B");
    expect(pairs).toContain("Root->A");
    const ab = actual.find((e) => e.fromTool === "A" && e.toTool === "B");
    expect(ab.fromDocIds).toContain("doc-a");
    expect(ab.toDocIds).toContain("doc-b");
  });

  it("markiert einseitige Kanten in der Gegenüberstellung", () => {
    const declared = normalizeDeclaredFlows([docs[5]], {
      structures: [
        { _id: "sA", name: "A structure" },
        { _id: "sB", name: "B structure" },
      ],
      tools: docs.slice(0, 2),
    });
    const actual = collectActualFlows(docs);
    const comparison = buildFlowComparison(declared, actual);
    const ab = comparison.find((c) => c.fromTool === "A" && c.toTool === "B");
    const root = comparison.find(
      (c) => c.fromTool === "Root" && c.toTool === "A",
    );
    expect(ab.status).toBe("both");
    expect(root.status).toBe("actual-only");
  });
});

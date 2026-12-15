import { describe, it, expect } from "vitest";
import {
  findMatchesForRoles,
  findTopMatchesForRoles,
  buildRoleScoring,
  manifestFieldTypeToStructureType,
  manifestRoleToFields,
  referencesOfRole,
  topologicalOrder,
  SUGGESTION_THRESHOLD,
} from "./structureMatching.js";

const struct = (id, name, type, subType, fields = []) => ({
  _id: id,
  name,
  description: "",
  type,
  subType,
  fields: fields.map((f) => ({
    name: f.name,
    displayName: f.name,
    type: f.type,
    items: f.items,
  })),
});

describe("Dashboard structureMatching (Rollen-Matching)", () => {
  it("findMatchesForRoles: exakte Namensübereinstimmung gewinnt", () => {
    const manifest = { roles: [{ key: "scoring", structure: [] }] };
    const structures = [
      struct("s1", "Banana", 1, 0),
      struct("s2", "Scoring", 1, 1),
    ];
    const matches = findMatchesForRoles(manifest, structures);
    expect(matches.scoring.structure._id).toBe("s2");
    expect(matches.scoring.score).toBeGreaterThanOrEqual(SUGGESTION_THRESHOLD);
  });

  it("unterhalb der Schwelle → null", () => {
    const matches = findMatchesForRoles(
      { roles: [{ key: "zqqxk", structure: [] }] },
      [struct("s", "other", 1, 0)],
    );
    expect(matches.zqqxk).toBeNull();
  });

  it("findTopMatchesForRoles: sortiert absteigend, limitiert", () => {
    const manifest = { roles: [{ key: "criterion", structure: [] }] };
    const structures = [
      struct("a", "Criterion", 0, 1),
      struct("b", "criteria", 0, 2),
      struct("c", "Banana", 1, 0),
    ];
    const tops = findTopMatchesForRoles(manifest, structures, 2);
    expect(tops.criterion.length).toBeLessThanOrEqual(2);
    for (let i = 1; i < tops.criterion.length; i++) {
      expect(tops.criterion[i - 1].score).toBeGreaterThanOrEqual(
        tops.criterion[i].score,
      );
    }
  });

  it("buildRoleScoring listet ALLE Strukturen (auch unterhalb der Schwelle)", () => {
    const ranked = buildRoleScoring({ key: "criterion" }, [
      struct("c", "Banana", 1, 0),
    ]);
    expect(ranked).toHaveLength(1);
  });

  it("manifestFieldTypeToStructureType: Basis-Typen + Fallback", () => {
    expect(manifestFieldTypeToStructureType("string")).toBe("string");
    expect(manifestFieldTypeToStructureType("boolean")).toBe("boolean");
    expect(manifestFieldTypeToStructureType("text")).toBe("string");
    expect(manifestFieldTypeToStructureType("")).toBe("string");
  });

  it("manifestRoleToFields: Alias (key/name, display/displayName) normalisiert", () => {
    const fields = manifestRoleToFields({
      key: "r",
      structure: [
        { name: "a", displayName: "A!", type: "string" },
        { key: "b", display: "B!", type: "number" },
      ],
    });
    expect(fields.map((f) => f.name)).toEqual(["a", "b"]);
  });

  it("referencesOfRole + topologicalOrder (Zyklus-Erkennung)", () => {
    const role = {
      key: "x",
      structure: [
        { key: "i", type: "array", items: "y" },
        { key: "s", type: "object", structure: "y" },
      ],
    };
    expect(referencesOfRole(role)).toContain("y");
    const { order, cycle } = topologicalOrder({ a: ["b"], b: ["a"] });
    expect(order).toEqual([]);
    expect(cycle).toEqual(["a", "b"]);
  });

  it("ignoriert sourceDocs/inheritedData beim Feld-Matching (D11)", () => {
    const manifest = {
      roles: [
        {
          key: "r",
          structure: [
            { key: "sourceDocs", type: "array" },
            { key: "inheritedData", type: "object" },
            { key: "alpha", type: "string" },
          ],
        },
      ],
    };
    const structures = [
      struct("s", "r", 0, 0, [
        { name: "sourceDocs", type: "array" },
        { name: "inheritedData", type: "object" },
        { name: "beta", type: "number" },
      ]),
    ];
    const matches = findMatchesForRoles(manifest, structures);
    // Both carry the provenance fields – without the exclusion these alone
    // would score 1.0 and suggest a match.
    expect(matches.r).toBeNull();
  });

  it("matcht weiterhin über echte Tool-Felder trotz Provenienz-Feldern", () => {
    const manifest = {
      roles: [
        {
          key: "topic",
          structure: [
            { key: "sourceDocs", type: "array" },
            { key: "title", type: "string" },
          ],
        },
      ],
    };
    const structures = [
      struct("s", "Different name", 0, 0, [
        { name: "sourceDocs", type: "array" },
        { name: "title", type: "string" },
      ]),
    ];
    const matches = findMatchesForRoles(manifest, structures);
    expect(matches.topic?.structure._id).toBe("s");
    expect(matches.topic.score).toBeGreaterThanOrEqual(SUGGESTION_THRESHOLD);
  });
});

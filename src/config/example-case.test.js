import { describe, expect, it } from "vitest";
import exampleCase from "./example-case.json";
import { applyFieldMappings } from "../utils/fieldMappings.js";

// Minimal documents in the shape the tools really save. A mapping whose source
// path does not exist there imports nothing.
const dims = ["political", "economic", "social", "technological", "environmental", "legal"];
const documents = {
  VisionMissionValues: { mission: { title: "T", text: "Mission" } },
  PESTEL: { factors: Object.fromEntries(dims.map((d) => [d, [{ id: d, label: d, priorityScore: 4 }]])) },
  SWOT: { factorDetails: [{ id: "S1", factorText: "Brand", category: "strength" }] },
  TOWS: { strategies: [{ id: "s1", title: "Strategy" }] },
  DistanceCore: { coreProfile: { customerSegments: "Owners", geographies: "Zurich", products: "Day care" } },
};
const run = (source, target) => {
  const link = exampleCase.links.find((l) => l.source === source && l.target === target);
  return applyFieldMappings(documents[source], link.fieldMappings, "doc");
};

describe("example case: every link delivers data", () => {
  it("finds every source path in the document of the source tool", () => {
    for (const link of exampleCase.links) {
      for (const mapping of link.fieldMappings) {
        const fields = applyFieldMappings(documents[link.source], [mapping], "doc");
        expect(Object.keys(fields), `${link.source} → ${link.target}: ${mapping.source}`).toHaveLength(1);
      }
    }
  });

  it("delivers the fields the target tools read", () => {
    expect(run("VisionMissionValues", "PESTEL")).toEqual({ project: { description: "Mission" } });
    const { poolFactors } = run("PESTEL", "SWOT");
    expect(poolFactors.map((f) => f.factorText)).toEqual(dims);
    expect(run("SWOT", "TOWS").swotFactors).toMatchObject([{ category: "strength" }]);
    expect(run("TOWS", "DistanceCore").opportunities).toMatchObject([{ name: "Strategy" }]);
    expect(run("DistanceCore", "TAMSAMSOM")).toEqual({
      targetText: "Owners",
      filterText: "Zurich",
      marketName: "Day care",
    });
  });
});

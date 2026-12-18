import { describe, it, expect, vi, beforeEach } from "vitest";

const saved = [];
vi.mock("./docpouchService.js", () => ({
  listStructures: vi.fn(async () => [
    { _id: "s-swot", name: "SWOT", type: 3, subType: 0 },
  ]),
  loadDocuments: vi.fn(async () => []),
  saveDocument: vi.fn(async (title, type, subType) => {
    saved.push([title, type, subType]);
    return { _id: "x" };
  }),
}));

import { loadPawcamSamples } from "./sampleDataService.js";

describe("loadPawcamSamples", () => {
  beforeEach(() => (saved.length = 0));

  it("schreibt nur an zugeordnete Rollen, nie an geratene Stellen", async () => {
    const tools = [
      {
        name: "SWOT",
        slug: "SWOT",
        assignments: { swot: { structureId: "s-swot", type: 3, subType: 0 } },
      },
      { name: "PESTEL", slug: "PESTEL" }, // ohne assignments
    ];
    const res = await loadPawcamSamples(tools);
    expect(saved).toEqual([["PawCam – SWOT Analysis", 3, 0]]);
    expect(res.filter((r) => r.reason === "unassigned").length).toBe(
      res.length - 1,
    );
  });
});

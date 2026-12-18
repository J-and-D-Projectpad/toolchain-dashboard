import { describe, it, expect } from "vitest";
import {
  normKey,
  findTool,
  docTypeFor,
  findStructureForTool,
  resolveStructurePlacement,
} from "./toolLookup.js";

const tools = [
  {
    id: 6,
    name: "Vision",
    slug: "VisionMissionValues",
    link: "/vision",
    type: "normative",
  },
  {
    id: 7,
    name: "DistanceCore",
    slug: "DistanceCore",
    link: "/distancecore",
    type: "strategic",
  },
  {
    id: 4,
    name: "Scoring",
    slug: "ScoringModel",
    link: "/scoring",
    type: "operative",
  },
  {
    id: 12,
    name: "NewTool",
    slug: "NewTool",
    type: "strategic",
    docType: { type: 5, subType: 9 },
  },
];

describe("toolLookup", () => {
  it("normalisiert Schlüssel", () => {
    expect(normKey("DISTANCE_CORE")).toBe("distancecore");
    expect(normKey("Distance Core")).toBe("distancecore");
  });

  it("findet Tools über Slug, Name, Link und alte Konstanten-Namen", () => {
    expect(findTool(tools, "VisionMissionValues").id).toBe(6);
    expect(findTool(tools, "vision").id).toBe(6);
    expect(findTool(tools, "DISTANCE_CORE").id).toBe(7);
    expect(findTool(tools, "scoringmodel").id).toBe(4);
    expect(findTool(tools, "gibtsnicht")).toBeNull();
    expect(findTool(tools, "")).toBeNull();
  });

  it("berechnet die Platzierung aus Ebene + ID oder nimmt die explizite", () => {
    expect(docTypeFor(tools[0])).toEqual({ type: 1, subType: 6 });
    expect(docTypeFor(tools[2])).toEqual({ type: 3, subType: 4 });
    expect(docTypeFor(tools[3])).toEqual({ type: 5, subType: 9 });
    expect(docTypeFor({ name: "ohne id" })).toBeNull();
    expect(docTypeFor(null)).toBeNull();
  });

  it("findet die Struktur eines Tools per Name", () => {
    const structures = [{ name: "Vision" }, { title: "Distance Core" }];
    expect(findStructureForTool(structures, tools[0]).name).toBe("Vision");
    expect(findStructureForTool(structures, tools[1]).title).toBe(
      "Distance Core",
    );
    expect(findStructureForTool(structures, tools[2])).toBeNull();
  });

  it("löst Struktur-Platzierungen auf (explizit vor DocPouch)", () => {
    const structures = [
      { name: "SWOT", type: 2, subType: 1 },
      { name: "TOWS Analysis", type: 2, subType: 0 },
      { name: "Doppelt", type: 1, subType: 1 },
      { name: "Doppelt", type: 1, subType: 2 },
    ];
    expect(
      resolveStructurePlacement(structures, "SWOT", { type: 3, subType: 0 }),
    ).toEqual({ type: 3, subType: 0 });
    expect(resolveStructurePlacement(structures, "tows analysis")).toEqual({
      type: 2,
      subType: 0,
    });
    expect(resolveStructurePlacement(structures, "Doppelt")).toBeNull();
    expect(resolveStructurePlacement(structures, "Fehlt")).toBeNull();
  });
});

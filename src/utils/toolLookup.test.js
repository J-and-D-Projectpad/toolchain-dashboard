import { describe, it, expect } from "vitest";
import {
  normKey,
  findTool,
  toolRoles,
  writableRoles,
  pickRole,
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

  const swot = {
    name: "SWOT",
    slug: "SWOT",
    manifest: {
      roles: [
        { key: "swotAnalysis", direction: "provides" },
        { key: "pestelInput", direction: "consumes" },
      ],
    },
    assignments: {
      swotAnalysis: { structureId: "s-swot", type: 3, subType: 0 },
      pestelInput: { structureId: "s-pestel", type: 11, subType: 1 },
      kaputt: { structureId: "", type: "", subType: "" },
    },
  };

  it("liest Rollen nur aus den assignments (keine eigenen Nummern)", () => {
    expect(
      toolRoles(swot).map((r) => [r.key, r.direction, r.type, r.subType]),
    ).toEqual([
      ["swotAnalysis", "provides", 3, 0],
      ["pestelInput", "consumes", 11, 1],
    ]);
    expect(writableRoles(swot).map((r) => r.key)).toEqual(["swotAnalysis"]);
    // Ohne assignments: keine Rollen – auch wenn id/type im Katalog stehen
    expect(toolRoles(tools[0])).toEqual([]);
  });

  it("wählt die passende Rolle", () => {
    expect(pickRole(swot).key).toBe("swotAnalysis");
    expect(pickRole(swot, { roleKey: "pestelInput" }).key).toBe("pestelInput");
    expect(pickRole(swot, { structureId: "s-pestel" }).key).toBe("pestelInput");
    expect(
      pickRole(swot, {
        structureName: "PESTLE Stakeholder Input",
        structures: [{ _id: "s-pestel", name: "PESTLE Stakeholder Input" }],
      }).key,
    ).toBe("pestelInput");
    expect(pickRole(tools[0])).toBeNull();
    const zwei = {
      assignments: {
        a: { structureId: "1", type: 1, subType: 0 },
        b: { structureId: "2", type: 1, subType: 1 },
      },
    };
    expect(pickRole(zwei)).toBeNull(); // mehrdeutig → nicht raten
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

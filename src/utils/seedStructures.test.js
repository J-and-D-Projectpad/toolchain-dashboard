import { describe, it, expect } from "vitest";
import { SEED_STRUCTURES } from "./seedStructures.js";

describe("SEED_STRUCTURES (D8)", () => {
  it("enthält die drei Dashboard-eigenen Strukturen 0/1, 0/2 und 0/3", () => {
    const placements = SEED_STRUCTURES.map((s) => `${s.type}/${s.subType}`);
    expect(placements).toContain("0/1");
    expect(placements).toContain("0/2");
    expect(placements).toContain("0/3");
  });

  it("die Flow-Recommendation-Struktur deklariert ein flows-Array", () => {
    const flow = SEED_STRUCTURES.find(
      (s) => s.name === "Documents Flow Recommendation",
    );
    expect(flow).toBeTruthy();
    expect(flow.fields).toEqual([
      expect.objectContaining({ name: "flows", type: "array" }),
    ]);
  });
});

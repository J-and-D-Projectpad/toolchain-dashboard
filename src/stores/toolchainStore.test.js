import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

// DocPouch wird im Test nicht gebraucht.
vi.mock("../services/docpouchService.js", () => ({
  loadDocuments: vi.fn(async () => []),
  saveDocument: vi.fn(async () => ({ _id: "x" })),
  updateDocument: vi.fn(async () => ({})),
  removeDocument: vi.fn(async () => ({})),
}));

import { useToolchainStore } from "./toolchainStore.js";
import catalogue from "../data/management-tools.json";
import exampleCase from "../config/example-case.json";

describe("toolchainStore – Beispielkette aus example-case.json", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it("baut Kette, Datenfluss und DITs nur aus der Konfiguration", () => {
    const store = useToolchainStore();
    expect(store.buildExampleToolchain(catalogue.tools)).toBe(true);
    expect(store.placedTools.map((t) => t.slug)).toEqual(exampleCase.chain);
    expect(store.connections).toHaveLength(exampleCase.chain.length - 1);
    expect(store.dataFlow).toHaveLength(exampleCase.links.length);
    expect(store.dits).toHaveLength(exampleCase.links.length);
    // Explizite Nummern aus der Konfig bleiben erhalten
    const swot = store.dataFlow.find((m) => m.sourceStructure === "SWOT");
    expect([swot.sourceType, swot.sourceSubType]).toEqual([3, 0]);
    expect(store.dits[0].name).toBe("PESTEL ← Vision (mission)");
  });

  it("überspringt fehlende Tools statt abzubrechen", () => {
    const store = useToolchainStore();
    const without = catalogue.tools.filter((t) => t.name !== "TAMSAMSOM");
    expect(store.buildExampleToolchain(without)).toBe(true);
    expect(store.placedTools).toHaveLength(exampleCase.chain.length - 1);
    expect(store.dataFlow).toHaveLength(exampleCase.links.length - 1);
  });

  it("schlägt Strukturen ohne Nummern in DocPouch nach", () => {
    const store = useToolchainStore();
    const link = exampleCase.links[0];
    const saved = { ...link };
    delete link.sourceType;
    delete link.sourceSubType;
    try {
      store.setStructureIndex([
        { name: link.sourceStructure, type: 7, subType: 3 },
      ]);
      store.buildExampleToolchain(catalogue.tools);
      const m = store.dataFlow.find(
        (x) => x.sourceStructure === link.sourceStructure,
      );
      expect([m.sourceType, m.sourceSubType]).toEqual([7, 3]);
    } finally {
      Object.assign(link, saved);
    }
  });

  it("nimmt den Ablageort aus den assignments des Quell-Tools", () => {
    const store = useToolchainStore();
    const tools = catalogue.tools.map((t) =>
      t.name === "SWOT"
        ? {
            ...t,
            assignments: {
              swotAnalysis: { structureId: "s1", type: 3, subType: 1 },
            },
          }
        : t,
    );
    store.setStructureIndex([
      { _id: "s1", name: "SWOT Live", type: 3, subType: 1 },
    ]);
    store.buildExampleToolchain(tools);
    const m = store.dataFlow.find((x) => x.sourceToolName === "SWOT");
    expect([m.sourceType, m.sourceSubType, m.sourceStructure]).toEqual([
      3,
      1,
      "SWOT Live",
    ]);
    const dit = store.dits.find((d) => d.sourceTool === "SWOT");
    expect([dit.sourceType, dit.sourceSubType]).toEqual([3, 1]);
  });

  it("gibt false zurück, wenn kaum Tools da sind", () => {
    const store = useToolchainStore();
    expect(store.buildExampleToolchain([catalogue.tools[0]])).toBe(false);
  });
});

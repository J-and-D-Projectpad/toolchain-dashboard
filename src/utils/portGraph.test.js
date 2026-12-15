import { describe, it, expect } from "vitest";
import { computePortGraph } from "./portGraph.js";

const manifest = (tool, roles) => ({
  tool,
  version: "1.0.0",
  description: `${tool} manifest`,
  roles,
});

const role = (key, structure, direction) => ({
  key,
  name: key,
  ...(direction ? { direction } : {}),
  structure,
});

describe("computePortGraph (D11/D15)", () => {
  it("direction defaultet auf provides – zwei implizite Rollen verbinden nicht (D15)", () => {
    const graph = computePortGraph({
      a: manifest("a", [role("out", [{ key: "title", type: "string" }])]),
      b: manifest("b", [role("in", [{ key: "title", type: "string" }])]),
    });
    expect(graph.edges).toHaveLength(0);
  });

  it("explizites consumes stellt die Kante wieder her", () => {
    const graph = computePortGraph({
      a: manifest("a", [role("out", [{ key: "title", type: "string" }])]),
      b: manifest("b", [
        role("in", [{ key: "title", type: "string" }], "consumes"),
      ]),
    });
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]).toMatchObject({ from: "a", to: "b" });
  });

  it("ignoriert sourceDocs/inheritedData in der Rollen-Ähnlichkeit (D11)", () => {
    const provenance = [
      { key: "sourceDocs", type: "array" },
      { key: "inheritedData", type: "object" },
    ];
    const graph = computePortGraph({
      a: manifest("a", [
        role("out", [...provenance, { key: "alpha", type: "string" }]),
      ]),
      b: manifest("b", [
        role(
          "in",
          [...provenance, { key: "beta", type: "number" }],
          "consumes",
        ),
      ]),
    });
    // Only the provenance fields would match; the tool-specific fields differ.
    expect(graph.edges).toHaveLength(0);
  });

  it("matcht echte Felder trotz vorhandener Provenienz-Felder", () => {
    const structure = [
      { key: "sourceDocs", type: "array" },
      { key: "inheritedData", type: "object" },
      { key: "title", type: "string" },
    ];
    const graph = computePortGraph({
      a: manifest("a", [role("out", structure)]),
      b: manifest("b", [role("in", structure, "consumes")]),
    });
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0].score).toBeGreaterThanOrEqual(0.35);
  });
});

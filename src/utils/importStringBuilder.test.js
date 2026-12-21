import { describe, it, expect } from "vitest";
import { buildContractImportDocs } from "./importStringBuilder.js";

// Mini resolver mirroring the contract consumer (swot ditImport.js
// resolveImportString + parseImportPayload): every `[field]` is replaced
// against the source content; the resolved plain text is assigned to the
// entry's templateName (array targets are normalised by the consumer).
const resolve = (template, content) =>
  String(template).replace(/\[([^\]]+)\]/g, (_, path) => {
    const value = path
      .split(".")
      .reduce((cur, key) => (cur == null ? undefined : cur[key]), content);
    if (value == null) return "";
    return typeof value === "string" ? value : JSON.stringify(value);
  });

const payloadOf = (doc, content) => ({
  [doc.templateName]: resolve(doc.importString, content).trim(),
});

// The toolchain's real shapes (toolchain-manifest examples):
const pestelContent = {
  title: "PESTEL — Mosterei Hügli",
  political: "Regulatory risk",
  economic: "Rising willingness to pay",
  social: "Regional brand awareness",
  legal: "Data protection requirements",
};

describe("buildContractImportDocs", () => {
  it("is empty without mappings", () => {
    expect(buildContractImportDocs([])).toEqual([]);
    expect(buildContractImportDocs(undefined)).toEqual([]);
  });

  it("materialises one import-string doc per target field (issue #27 case: PESTEL → SWOT)", () => {
    const docs = buildContractImportDocs([
      { source: "political", target: "opportunities" },
      { source: "economic", target: "opportunities" },
      { source: "social", target: "opportunities" },
      { source: "legal", target: "threats" },
    ]);
    expect(docs).toEqual([
      {
        templateName: "opportunities",
        importString: "[political] [economic] [social]",
      },
      { templateName: "threats", importString: "[legal]" },
    ]);
  });

  it("resolves to plain text under the target field name (swot parseImportPayload contract)", () => {
    const docs = buildContractImportDocs([
      { source: "political", target: "opportunities" },
      { source: "legal", target: "threats" },
    ]);
    expect(payloadOf(docs[0], pestelContent)).toEqual({
      opportunities: "Regulatory risk",
    });
    expect(payloadOf(docs[1], pestelContent)).toEqual({
      threats: "Data protection requirements",
    });
  });

  it("keeps every mapped source field as its own placeholder in the template", () => {
    const docs = buildContractImportDocs([
      { source: "economic", target: "opportunities" },
      { source: "social", target: "opportunities" },
    ]);
    const resolved = resolve(docs[0].importString, pestelContent);
    // A plain template — no adjacent literal brackets — stays resolver-safe
    // and yields each source value separated by spaces.
    expect(resolved).toBe(
      "Rising willingness to pay Regional brand awareness",
    );
  });

  it("preserves first-appearance order of targets and source order within groups", () => {
    const docs = buildContractImportDocs([
      { source: "legal", target: "threats" },
      { source: "political", target: "opportunities" },
      { source: "economic", target: "opportunities" },
    ]);
    expect(docs.map((d) => d.templateName)).toEqual(["threats", "opportunities"]);
    expect(docs[1].importString).toBe("[political] [economic]");
  });

  it("also resolves dotted source paths (nested fields)", () => {
    const docs = buildContractImportDocs([
      { source: "meta.owner", target: "responsible" },
    ]);
    const resolved = resolve(docs[0].importString, {
      meta: { owner: "Ada" },
    });
    expect(resolved).toBe("Ada");
  });

  it("resolves missing source fields to empty strings instead of breaking", () => {
    const docs = buildContractImportDocs([
      { source: "political", target: "opportunities" },
    ]);
    expect(resolve(docs[0].importString, {})).toBe("");
  });
});

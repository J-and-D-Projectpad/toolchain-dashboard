import { describe, it, expect } from "vitest";
import {
  parseMappingPath,
  readPath,
  applyFieldMappings,
  validateFieldMappings,
} from "./fieldMappings.js";

describe("parseMappingPath", () => {
  it("parses plain and dotted paths", () => {
    expect(parseMappingPath("title")).toEqual([
      { name: "title", idFilter: undefined },
    ]);
    expect(parseMappingPath("market.name")).toEqual([
      { name: "market", idFilter: undefined },
      { name: "name", idFilter: undefined },
    ]);
  });

  it("parses id filters on segments", () => {
    expect(parseMappingPath("opportunities[id=O1].name")).toEqual([
      { name: "opportunities", idFilter: "O1" },
      { name: "name", idFilter: undefined },
    ]);
  });

  it("rejects invalid syntax", () => {
    expect(() => parseMappingPath("")).toThrow();
    expect(() => parseMappingPath("9invalid")).toThrow();
    expect(() => parseMappingPath("a..b")).toThrow();
    expect(() => parseMappingPath("a[x]")).toThrow();
    expect(() => parseMappingPath("a[id=]).b")).toThrow();
  });
});

describe("readPath", () => {
  const content = {
    title: "Case A",
    meta: { owner: "Ada" },
    opportunities: [
      { id: "O1", name: "Regulatory risk", weight: 3 },
      { id: "O2", name: "Willingness to pay", weight: 5 },
    ],
  };

  it("reads plain, dotted and array-mapped paths", () => {
    expect(readPath(content, "title")).toBe("Case A");
    expect(readPath(content, "meta.owner")).toBe("Ada");
    expect(readPath(content, "opportunities.name")).toEqual([
      "Regulatory risk",
      "Willingness to pay",
    ]);
  });

  it("selects a single array element via [id=…]", () => {
    expect(readPath(content, "opportunities[id=O2].name")).toBe(
      "Willingness to pay",
    );
    expect(readPath(content, "opportunities[id=missing].name")).toBeUndefined();
  });

  it("returns undefined for unresolvable or syntactically broken paths", () => {
    expect(readPath(content, "missing")).toBeUndefined();
    expect(readPath(content, "title.deeper")).toBeUndefined();
    expect(readPath(content, "a[x]")).toBeUndefined();
    expect(readPath(content, "")).toBeUndefined();
  });
});

describe("applyFieldMappings", () => {
  it("carries structured values over unmodified", () => {
    const content = {
      factors: ["A", "B"],
      score: { value: 42, unit: "pts" },
    };
    expect(
      applyFieldMappings(content, [
        { source: "factors", target: "strengths" },
        { source: "score", target: "kpi" },
      ]),
    ).toEqual({
      strengths: ["A", "B"],
      kpi: { value: 42, unit: "pts" },
    });
  });

  it("omits unresolvable sources and keeps last-write for duplicate targets", () => {
    expect(
      applyFieldMappings(
        { a: 1 },
        [
          { source: "missing", target: "x" },
          { source: "a", target: "x" },
          { source: "a", target: "y" },
        ],
      ),
    ).toEqual({ x: 1, y: 1 });
  });

  it("tolerates an empty mapping list", () => {
    expect(applyFieldMappings({ a: 1 }, [])).toEqual({});
    expect(applyFieldMappings({ a: 1 }, undefined)).toEqual({});
  });
});

describe("validateFieldMappings", () => {
  const sourceFields = [
    { name: "title", type: "string" },
    { name: "political", type: "string" },
    { name: "economic", type: "string" },
  ];
  const targetFields = [
    { name: "opportunities", type: "array" },
    { name: "threats", type: "array" },
    { name: "title", type: "string" },
  ];

  it("accepts mappings whose first segments exist on both sides", () => {
    const { valid, errors } = validateFieldMappings(
      [
        { source: "political", target: "opportunities" },
        { source: "economic", target: "opportunities" },
        { source: "title", target: "title" },
      ],
      sourceFields,
      targetFields,
    );
    expect(valid).toBe(true);
    expect(errors).toEqual([]);
  });

  it("accepts dotted paths and id filters when the first segment exists", () => {
    const { valid, errors } = validateFieldMappings(
      [
        { source: "political[id=P1].text", target: "opportunities" },
        { source: "economic", target: "opportunities.items" },
      ],
      sourceFields,
      targetFields,
    );
    expect(valid).toBe(true);
    expect(errors).toEqual([]);
  });

  it("rejects empty mapping lists and malformed shapes", () => {
    const { valid, errors } = validateFieldMappings(
      [],
      sourceFields,
      targetFields,
    );
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/non-empty array/);
    expect(
      validateFieldMappings([{ source: "", target: "x" }], sourceFields, targetFields).valid,
    ).toBe(false);
    expect(
      validateFieldMappings([{ source: "a", target: 42 }], sourceFields, targetFields).valid,
    ).toBe(false);
  });

  it("rejects unknown first segments on either side", () => {
    const badSource = validateFieldMappings(
      [{ source: "politics", target: "opportunities" }],
      sourceFields,
      targetFields,
    );
    expect(badSource.valid).toBe(false);
    expect(badSource.errors[0]).toMatch(/unknown field "politics"/);

    const badTarget = validateFieldMappings(
      [{ source: "political", target: "opportunity" }],
      sourceFields,
      targetFields,
    );
    expect(badTarget.valid).toBe(false);
    expect(badTarget.errors[0]).toMatch(/unknown field "opportunity"/);
  });

  it("rejects invalid path syntax with a helpful message", () => {
    const { valid, errors } = validateFieldMappings(
      [{ source: "a[x]", target: "opportunities" }],
      sourceFields,
      targetFields,
    );
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/Invalid path segment/);
  });

  it("accepts plain-string field lists (dashboard ditTargetFields shape)", () => {
    const { valid, errors } = validateFieldMappings(
      [{ source: "political", target: "opportunities" }],
      ["political", "economic"],
      ["opportunities", "threats"],
    );
    expect(valid).toBe(true);
    expect(errors).toEqual([]);
  });

  it("flags missing structure fields instead of passing silently", () => {
    const { valid, errors } = validateFieldMappings(
      [{ source: "political", target: "opportunities" }],
      [],
      targetFields,
    );
    expect(valid).toBe(false);
    expect(errors[0]).toMatch(/no source structure fields/);
  });
});

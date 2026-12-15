import { describe, it, expect, vi, afterEach } from "vitest";
import {
  validateManifest,
  fetchManifest,
  MAX_MANIFEST_ICON_BYTES,
} from "./manifestService.js";

const validManifest = () => ({
  tool: "demo",
  version: "1.2.3",
  description: "Demo tool",
  icon: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB",
  roles: [{ key: "items", name: "Items", structure: [] }],
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateManifest (D3)", () => {
  it("akzeptiert ein vollständiges Manifest", () => {
    const result = validateManifest(validManifest());
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("lehnt fehlende Pflichtfelder ab", () => {
    const result = validateManifest({ tool: "x", roles: [] });
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toMatch(/description/);
    expect(result.errors.join(" ")).toMatch(/version/);
    expect(result.errors.join(" ")).toMatch(/roles/);
  });

  it("lehnt ungültige Version und Rollen ohne Key ab", () => {
    const result = validateManifest({
      ...validManifest(),
      version: "v1",
      roles: [{}],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toMatch(/version/);
    expect(result.errors.join(" ")).toMatch(/roles\[0\]/);
  });

  it("meldet zu große Icons als Warnung, blockiert aber nicht (D7)", () => {
    const manifest = {
      ...validManifest(),
      icon: "A".repeat(MAX_MANIFEST_ICON_BYTES * 2),
    };
    const result = validateManifest(manifest);
    expect(result.valid).toBe(true);
    expect(result.warnings.join(" ")).toMatch(/40 KB/);
  });
});

describe("fetchManifest (D3)", () => {
  it("verwirft Manifeste mit fehlenden Pflichtfeldern", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ tool: "x" }),
      }),
    );
    await expect(fetchManifest("https://demo.example")).rejects.toThrow(
      /Invalid manifest/,
    );
  });

  it("liefert ein valides Manifest zurück", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => validManifest(),
      }),
    );
    const manifest = await fetchManifest("https://demo.example");
    expect(manifest.tool).toBe("demo");
  });
});

// =============================================================================
// src/services/manifestService.js
// Lädt manifest.json von der URL eines externen Tools (Toolchain-Spec).
// =============================================================================

export const MAX_MANIFEST_ICON_BYTES = 40 * 1024;
export const MANIFEST_VERSION_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+/;

// Reihenfolge der Kandidaten-URLs für ein Tool:
// 1. registrierte URL wie gespeichert
// 2. Deploy-Pfad-Migration /Tools/ -> /tc/ (Familien-Konvention)
function manifestCandidates(toolUrl) {
  const base = toolUrl.replace(/\/+$/, "");
  const candidates = [`${base}/manifest.json`];
  if (base.includes("/Tools/")) {
    candidates.push(`${base.replace("/Tools/", "/tc/")}/manifest.json`);
  }
  return candidates;
}

export function base64ByteSize(base64) {
  if (!base64) return 0;
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export function iconBody(icon) {
  if (typeof icon !== "string") return "";
  const comma = icon.indexOf(",");
  return icon.startsWith("data:") && comma !== -1
    ? icon.slice(comma + 1)
    : icon;
}

/**
 * Validates a fetched manifest before it is used to pre-fill the tool form.
 * Missing tool/version/description/roles are hard errors (D3); icon problems
 * are warnings so they never block onboarding (D7).
 *
 * @returns {{valid: boolean, errors: string[], warnings: string[]}}
 */
export function validateManifest(manifest) {
  const errors = [];
  const warnings = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return {
      valid: false,
      errors: ["Invalid manifest: response is not a JSON object"],
      warnings,
    };
  }

  if (typeof manifest.tool !== "string" || !manifest.tool.trim()) {
    errors.push('required field "tool" is missing or empty');
  }
  if (
    typeof manifest.description !== "string" ||
    !manifest.description.trim()
  ) {
    errors.push('required field "description" is missing or empty');
  }
  if (typeof manifest.version !== "string") {
    errors.push('required field "version" is missing');
  } else if (!MANIFEST_VERSION_PATTERN.test(manifest.version)) {
    errors.push(
      `"version" does not match the required pattern (got "${manifest.version}")`,
    );
  }

  if (!Array.isArray(manifest.roles)) {
    errors.push('required field "roles" must be an array');
  } else if (manifest.roles.length === 0) {
    errors.push('"roles" must contain at least one role');
  } else {
    manifest.roles.forEach((role, index) => {
      const key = role?.key ?? role?.name;
      if (typeof key !== "string" || !key.trim()) {
        errors.push(`roles[${index}] has neither a string "key" nor "name"`);
      }
      if (role?.structure !== undefined && !Array.isArray(role.structure)) {
        errors.push(`roles[${index}].structure must be an array`);
      } else if (!Array.isArray(role?.structure)) {
        warnings.push(
          `roles[${index}] has no "structure" – matching falls back to the role name`,
        );
      }
    });
  }

  if (manifest.icon === undefined || manifest.icon === null) {
    warnings.push("Manifest has no icon — none was pre-filled.");
  } else if (typeof manifest.icon !== "string" || !manifest.icon.trim()) {
    warnings.push("Manifest icon is not a non-empty string — it was ignored.");
  } else {
    const body = iconBody(manifest.icon);
    const looksBase64 = /^[A-Za-z0-9+/=\s]+$/.test(body);
    const looksDataUrl = /^data:image\/[a-z0-9.+-]+;base64,/i.test(
      manifest.icon,
    );
    if (!body || (!looksBase64 && !looksDataUrl)) {
      warnings.push(
        "Manifest icon is neither a base64 data URL nor valid base64 — it was ignored.",
      );
    } else if (base64ByteSize(body) > MAX_MANIFEST_ICON_BYTES) {
      warnings.push("Manifest icon exceeds 40 KB — it was not taken over.");
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export async function fetchManifest(toolUrl) {
  let lastError = null;
  for (const url of manifestCandidates(toolUrl)) {
    let res;
    try {
      res = await fetch(url);
    } catch (e) {
      throw new Error(`Manifest not reachable at ${url}: ${e.message}`);
    }
    if (!res.ok) {
      lastError = new Error(`Manifest fetch failed (${res.status}) – ${url}`);
      continue;
    }
    let manifest;
    try {
      manifest = await res.json();
    } catch (e) {
      lastError = new Error("Response is not valid JSON: " + e.message);
      continue;
    }
    const validation = validateManifest(manifest);
    if (!validation.valid) {
      lastError = new Error(
        `Invalid manifest (${url}): ${validation.errors.join("; ")}`,
      );
      continue;
    }
    return manifest;
  }
  throw lastError || new Error(`Manifest not found for ${toolUrl}`);
}

// Lädt Manifeste für eine Liste von Tools (parallel, fehlertolerant).
// Gibt eine Map normalizedUrl -> manifest zurück; Tools ohne Manifest fehlen
// einfach in der Map (Fehler werden als string in `errors` gesammelt).
export async function fetchManifestsForTools(tools) {
  const map = new Map();
  const errors = {};
  await Promise.all(
    tools.map(async (tool) => {
      const url = (tool.toolUrl || tool.url || "").trim();
      if (!url) return;
      try {
        map.set(url.replace(/\/+$/, ""), await fetchManifest(url));
      } catch (e) {
        errors[url] = e.message;
      }
    }),
  );
  return { manifests: map, errors };
}

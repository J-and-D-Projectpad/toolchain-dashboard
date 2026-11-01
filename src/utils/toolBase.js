// =============================================================================
// src/utils/toolBase.js
// Ableitung der Tool-Basis-URL aus dem eigenen Deploy-Ort – bewusst OHNE
// hartkodierte Domain. Das Dashboard wird z.B. unter /tc/Dashboard/ ausgeliefert,
// die Tools liegen auf derselben Origin unter /tc/<slug>/. Verschiebt man das
// ganze Toolchain-Deploy (Domain oder Prefix), folgt alles automatisch.
// =============================================================================

function stripTrailingSlash(s) {
  return s.replace(/\/+$/, "");
}

// Liefert den Mount-Teil der Toolchain, z.B. "/tc/" aus BASE_URL "/tc/Dashboard/".
export function toolchainMount() {
  const base = import.meta.env.BASE_URL || "/";
  // "Dashboard/" (case-insensitiv) entfernen → "/tc/"
  return stripTrailingSlash(base.replace(/dashboard\/?$/i, "")) + "/";
}

// Vollständige Toolchain-Basis inkl. Origin, z.B. "https://host/tc/"
export function toolchainToolBase() {
  return window.location.origin + toolchainMount();
}

// Tool-URL aus einem Slug (Deploy-Pfad-Segment), z.B. "Kano" → "https://host/tc/Kano/"
export function toolUrlFromSlug(slug) {
  if (!slug) return "";
  return toolchainToolBase() + slug + "/";
}

// Extrahiert den Slug aus einer vollständigen Tool-URL.
export function slugFromUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "";
  } catch {
    return "";
  }
}

// Migration: Tools wurden von /Tools/<slug>/ nach /tc/<slug>/ verschoben.
// Alte, in Daten hinterlegte URLs (content.url / content.link) zeigen sonst auf
// 404. Wir normalisieren jeden Tool-Pfad nach /tc/, damit auch veraltete Daten
// nicht ins Leere laufen. Relative Pfade (/distancecore, /swot, ...) bleiben.
export function canonicalToolUrl(url) {
  if (!url) return url;
  return url.replace(/(^https?:\/\/[^/]+)?\/Tools\//i, (m, origin) =>
    origin ? origin + "/tc/" : "/tc/",
  );
}

# AUDIT.md — ToolChain Dashboard

> AUDIT-01 · 2026-10-30 · Prüfung: src/ (8592 Z, 6 Views), Historie (7f86b9ab entfernte früher
> bereits hart codierte Zugangsdaten; .env NIE committet), build, npm audit, Lighthouse, Playwright.

## Zweck
Dashboard der Toolchain: Werkzeug-Bibliothek, Tool-Dokumente aus DocPouch abrufen/verwalten,
Verkettungen (Chains) visualisieren (DataFlow mit VueFlow/Echarts), Ränge/Provenienz, Export
(CSV/XLSX/PDF/DOCX), ToolManager-Integration, Rollen-Matching (Struktur-Vorschläge).

## Befunde → behoben
- Hoch | SEC-05/DEP-01 | package.json | Familien-Stack (vue 3.5.35, vite 8.3.5, plugin-vue 6, pinia 2.3, router 4.5); Eslint8→9-Flat-Config
- Hoch | SEC-05 | jspdf 2.x CRITICAL direct → **jspdf 4.2.1 + jspdf-autotable 5** (API autoTable(doc,…)); dompurify-Kette damit gepatcht ✓
- Hoch | SEC-05 | puppeteer-core 24 high (24.43.1 in Vulnerable-Range) → 25.16.0 (sicher) ✓
- Hoch | SEC-05 | xlsx high — **kein Fix verfügbar** (SheetJS classic eingefroren): Risiko dokumentiert (nur eigene Daten + Upload-Parser), Migration auf SheetJS-CDN-Version als R2-Empfehlung
- Hoch | ARCH-03 | exportService: PDF-Export unverändert funktional (lastAutoTable-API kompatibel)
- Hoch | CODE-01/03 | ESLint 9 Flat (ohne TS-Plugin — reines JS), Prettier 0/0; tote Funktionen (fetchDocById, toolIntro), toter Runtime-Template-Prototyp ToolChainBuilder.vue, TraceGraph-/import-Reste entfernt ✓
- Hoch | TEST-01..03 | Vitest 7 Tests: Matching (Threshold/Top-N/Aliase/Zyklus/Builder-Normalisierung/Schwelle null) ✓
- Hoch | A11Y | 92→**100**: Kontraste (grün/emerald-700, indigo-600→#4f46e5, amber-900, gray-500), h2 in Tool-Karten ✓
- Hoch | PERF | 90 (Lighthouse mobil; Dashboard ist die schwerste App der Familie)
- R2 | SEC-05 | package.json | **xlsx 0.18.5 (high, npm eingefroren) → SheetJS-CDN 0.20.3** (gepflegte Version; .npmrc `allow-remote` für npm≥12); Export-API unverändert ✓
- R2 | SEC-05 | (Lint-Dev-Kette) | 2 **moderate** Reste nur in eslint-Tool (minimatch@glob-Kette aus eslint-Internals) — kein Runtime-Risiko, Fix folgt mit eslint-Updates
- R2 | PERF | Ranking-Tool siehe dort: MDI-Font auf woff2 verdichtet (gleiche Muster-Familie)
- Ops | .env-Handling war bereits korrekt (nie committet, 7f86b9ab entfernte die früheren Zugangsdaten)

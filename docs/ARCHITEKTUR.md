# Architektur (ToolChain Dashboard)

- Router: HomeView (Werkzeug-Übersicht), ToolchainView (Workspace-Drag&Drop),
  DataFlowView (Chains/Provenienz/Report 1454 Z), ToolManagerView (TTM-Integration),
  LogbookView, HomeView; Layout: AppLayout + ToolShell.
- stores (Pinia): toolchainStore (Tools/Links/DataFlow/Chains), toolsStore,
  caseStore, auth (JWT/OIDC), logbookStore, mappingTemplateStore.
- services: docpouchService (client-Singleton), exportService (CSV/XLSX via xlsx,
  PDF via jspdf4+autoTable5 – autoTable(doc,…)-Funktionsform, DOCX via docx),
  manifestService (manifest.json fetch+CORS), sampleDataService (PawCam-Beispiel).
- utils/structureMatching.js (identische Matching-Logik wie TTM — rein, getestet).
- Skripte (node, KEINE App-Abhängigkeit): import-tools.js, register.mjs, check.cjs
  (puppeteer-core 25 Smoke-Test), migrate-toolurls.mjs — Zugangsdaten via ENV.
- Familien-Stack: vite 8/rolldown (advancedChunks offen — Vendor-Kette hier bewusst
  ungesplittet wegen chart-libs), sourcemap standard: vite-8-Default (off).

# ToolChain Dashboard

Vue.js-basiertes Dashboard zur Verwaltung und Verknüpfung digitaler Management-Tools für Business Schools. Die Anwendung kommuniziert mit [DocPouch](https://docpouch.ch) als zentralem Backend für Dokumente, Strukturen und Authentifizierung via OIDC.

## Features

- **Tool Library** – Übersicht über verfügbare Management-Tools (SWOT, PESTEL, TOWS, Scoring, SysConsens, Vision, DistanceCore)
- **ToolChain Builder** – Drag-&-Drop-Canvas zum Erstellen von Tool-Workflows (Startseite)
- **Tool-Formulare** – Strukturgetriebene Eingabeformulare für jedes Tool
- **Struktur-Verwaltung** – Admin-Bereich zum Anlegen/Bearbeiten von Datenstrukturen und Dokumenten
- **Tool-Verwaltung** – Tools registrieren, mit Manifest verknüpfen, Icons hochladen
- **Data Import Templates (DIT)** – Definieren, welche Datenstrukturen ein Tool importieren kann
- **DocPouch-Integration** – Authentifizierung, CRUD für Dokumente und Strukturen

## Quick Start

```bash
npm install
npm run dev
```

## Projektstruktur

```
src/
├── components/          # Vue-Komponenten (AppLayout, StructureManager, …)
├── composables/         # Composable-Funktionen (useToolForm, …)
├── data/                # Statische JSON-Daten (management-tools.json)
├── services/            # API-Services (DocPouch, Manifest, Setup)
├── stores/              # Pinia-Stores (auth, tools, toolchain, case, …)
├── utils/               # Hilfsfunktionen und Client (docpouch.js)
├── views/               # Seiten-Views
│   ├── tools/           # Tool-spezifische Views (Swot, Pestel, …)
│   └── toolchain/       # Builder-Komponenten
├── router.js            # Vue-Router-Definition
└── main.js              # App-Einstieg
```

## Technologien

- **Frontend**: Vue.js 3 (Composition API), Vite, TailwindCSS, Pinia, Vue Router
- **Backend**: [DocPouch](https://docpouch.ch) (Cloud-basiert, kein lokales Backend nötig)
- **Auth**: OIDC (OpenID Connect)

## Lizenz

MIT License

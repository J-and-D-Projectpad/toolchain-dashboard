# toolchain-dashboard

Vue.js dashboard for managing and linking digital management tools in a business school context. Communicates with [DocPouch](https://docpouch.ch) as its central backend for documents, structures, and OIDC-based authentication.

## Features

- **Tool Library** — browse available management tools (SWOT, PESTEL, TOWS, Scoring, SysConsens, Vision, DistanceCore)
- **ToolChain Builder** — drag & drop canvas to compose tool workflows (homepage)
- **Tool forms** — structure-driven input forms for each tool
- **Structure management** — admin panel for creating / editing data structures and their documents
- **Tool management** — register tools, link manifests, upload icons
- **Data Import Templates (DIT)** — define which data structures a tool can import and how
- **DocPouch integration** — authentication, document & structure CRUD

## Quick Start

```bash
npm install
npm run dev
```

## Project structure

```
src/
├── components/          # Vue components (AppLayout, StructureManager, …)
├── composables/         # Composable functions (useToolForm, …)
├── data/                # Static JSON data (management-tools.json)
├── services/            # API services (DocPouch, Manifest, Setup)
├── stores/              # Pinia stores (auth, tools, toolchain, case, …)
├── utils/               # Helpers and client (docpouch.js)
├── views/               # Route views
│   ├── tools/           # Tool-specific views (Swot, Pestel, …)
│   └── toolchain/       # Builder components
├── router.js            # Vue Router config
└── main.js              # App entry point
```

## Configuration (nothing tool-specific in code)

| What                                             | Where                                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Tool catalogue (fallback + seed)                 | `src/data/management-tools.json` (also served at `<base>/data/management-tools.json`) |
| Registered tools (live)                          | DocPouch, type 0 / subType 0                                                          |
| Input fields of a tool                           | DocPouch data structure with the tool's name                                          |
| Example case (chain, data flow, DITs, case link) | `src/config/example-case.json`                                                        |
| Deploy path, DocPouch URL, OIDC client IDs       | `.env` (see `.env.example`)                                                           |

### Adding a tool

1. Register it in the Tool Manager (or add it to `management-tools.json`).
2. Create a data structure with the same name.
3. Done: it opens at `#/tool/<slug>` (or its `link`, e.g. `#/swot`), appears in
   Documents and can be used in chains. No route or view needed.

## Tech stack

- **Frontend**: Vue.js 3 (Composition API), Vite, TailwindCSS, Pinia, Vue Router
- **Backend**: [DocPouch](https://docpouch.ch) (cloud-based, no local backend required)
- **Auth**: OIDC (OpenID Connect)

## License

MIT License

## Harmonization (2026)

Part of the Toolchain family of harmonized tools:

- Unified 3-line header (icon/title, tagline, live metrics) styled like SWOT
- Standard menu bar: Save / Load / Clear / Demo, user pill with logout, Toolchain Dashboard (new tab)
- Dark footer with tool name + "Toolchain"
- Shared favicon, hash routing, version auto-refresh (version.json), title/logo returns to start view
- Unified SignInModal (sign in / continue without signing in)
- Toolchain Dashboard URL configurable via `VITE_TOOLCHAIN_URL` (default: https://tapassio.pantek.ch/Dashboard/)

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

| What                                                | Where                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Tool catalogue (offline fallback, UI metadata only) | `src/data/management-tools.json` (also served at `<base>/data/management-tools.json`) |
| Registered tools (live)                             | DocPouch, type 0 / subType 0                                                          |
| Where a tool's documents live                       | `assignments` in the tool definition (set in the Tool Manager)                        |
| Example case (chain, data flow, DITs, case link)    | `src/config/example-case.json`                                                        |
| Example documents                                   | `src/services/pawcamSampleData.js` (tool + structure name, no numbers)                |
| Deploy path, DocPouch URL, OIDC client IDs          | `.env` (see `.env.example`)                                                           |

The dashboard computes **no type/subType numbers of its own**. First-run setup
only creates the reserved structures `0/0`–`0/3`.

### Adding a tool

1. Register it in the Tool Manager: load its manifest, review the roles,
   assign each role to a data structure, save.
2. Done: it opens at `#/tool/<slug>` (or its `link`, e.g. `#/swot`), appears in
   Documents and can be used in chains. No route, view or numbers needed.

## Tech stack

- **Frontend**: Vue.js 3 (Composition API), Vite, TailwindCSS, Pinia, Vue Router
- **Backend**: [DocPouch](https://docpouch.ch) (cloud-based, no local backend required)
- **Auth**: OIDC (OpenID Connect)

## Maintenance scripts

Scripts for operating a docPouch instance that hosts the toolchain (all read-only
unless stated otherwise, all with `--url <docPouch base url>`):

- `scripts/audit-toolchain-instance.mjs` — read-only audit: reserved structures,
  TDD duplicates, DITs/import strings, case documents, provenance graph and
  dangling `sourceDocs` references. Optional `--export backup.zip` writes a full
  database export. Run this **before** any write.
- `scripts/migrate-legacy-dit-import-strings.mjs` — converts legacy
  mapping-syntax import strings (`[a] => [b]`) into contract value-template
  grammar (`[a] [b]`). Dry-run by default, `--apply` to write (or `--token` for
  an API key). See issue #27.
- `scripts/migrate-toolchain-family.mjs` — phased production migration for the
  Toolchain-Family instance (phase `seed` | `dedup` | `provenance` | `dits` |
  `verify` | `purge9977`): seeds reserved structures, removes legacy
  X-Configuration TDDs, rewrites dangling provenance, materialises case dits as
  B-format documents, verifies. Idempotent, writes JSON backups. Production
  changes are logged in [MIGRATIONS.md](MIGRATIONS.md).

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

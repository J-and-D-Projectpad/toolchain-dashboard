# The Toolchain — A Complete User Manual

**Strategic Analysis Tools + DocPouch + Tool Manager + Toolchain Dashboard**

_For Master-level students in Business Administration, Strategy, and Innovation._

> Everything in this manual uses **PawCam** as the running example: a start-up that combines
> AI dog recognition, a hardware collar, a mobile app, and a dog-sitting service under one brand.

---

## 1. What is the Toolchain?

The **Toolchain** is an integrated set of strategic management tools that share:

- A common **backend database (DocPouch)** storing all documents, structures, and users.
- A **Tool Manager** to register tools and define their document structures.
- A **Toolchain Dashboard** to assemble tools into a **chain** and define how data flows from
  one tool to the next.

The tools cover the strategy process from the **normative level** (vision, mission, values) down to
**strategic** (external/internal analysis, strategy derivation) and **operative** analysis
(prioritization, consensus, market sizing).

### The tools

| #   | Tool                                 | Focus                                         | Strategy level |
| --- | ------------------------------------ | --------------------------------------------- | -------------- |
| 1   | **Vision-Mission-Values (VMCV)**     | Vision, mission, corporate values tree        | Normative      |
| 2   | **PESTEL**                           | External environment analysis                 | Strategic      |
| 3   | **SWOT**                             | Strengths, Weaknesses, Opportunities, Threats | Strategic      |
| 4   | **TOWS**                             | Strategies derived from SWOT                  | Strategic      |
| 5   | **Distance-from-Core-Mapper**        | Core-distance / adjacency analysis            | Strategic      |
| 6   | **TAM-SAM-SOM**                      | Market size estimation                        | Strategic      |
| 7   | **Scoring (Utility Value Analysis)** | Multi-criteria scoring                        | Operative      |
| 8   | **Systemic Consensing**              | Decision-making with minimal resistance       | Operative      |
| 9   | **Kano**                             | Feature satisfaction model                    | Operative      |
| 10  | **Ranker**                           | Multi-criteria ranking                        | Operative      |
| 11  | **Tool Manager**                     | Administration (register tools + structures)  | Admin          |

---

## 2. DocPouch — the shared backend

**DocPouch** is a lightweight, document-based database. It stores:

- **Documents** — the actual data (e.g., a SWOT analysis, a PESTEL input, a consensus session).
- **Document structures** — the schema/fields a document type should follow.
- **Users & authentication** — JWT or OIDC single sign-on.

### 2.1 Documents

Every tool saves its work as a **document**. A document has:

```json
{
  "_id": "Jw5iL4LJ2xDkgKZT",
  "title": "PawCam SWOT Analysis",
  "type": 3,
  "subType": 0,
  "content": {
    "title": "PawCam SWOT Analysis",
    "strengths": [ { "id": "S1", "factorText": "First-mover technology combo", "description": "..." } ],
    "weaknesses": [ ... ],
    "opportunities": [ ... ],
    "threats": [ ... ],
    "sourceDocs": [],
    "inheritedData": {}
  },
  "public": true
}
```

Each tool uses a **structure** (a `type`/`subType` pair) that describes the expected fields.

### 2.2 Structures

Structures are the **schemas**. For example, the **SWOT** structure (`type 3, subType 0`) declares the fields
`title`, `strengths`, `weaknesses`, `opportunities`, `threats`. Structures are managed in the **Tool Manager**.

For data flow, structures additionally declare two special fields:

- `sourceDocs` — records which inputs a document received (content + reference to the source document).
- `inheritedData` — data that flows _through_ a tool without being modified (with origin document IDs).

### 2.3 Authentication

- **JWT**: direct login with username/password (used in local development).
- **OIDC**: standard single sign-on (used in production). Tools register a client with DocPouch using a
  registration token.

### 2.4 Rate limits

DocPouch throttles per-IP traffic (writes are most limited, e.g. **30 writes / 15 min**). When working with
many documents in a short time, spread your work or wait for the window to reset.

---

## 3. Tool Manager — register tools & define structures

The **Tool Manager** is the administration app. Its job is:

1. **Register a tool** — give it a name, description, URL, icon.
2. **Define its document structures** — which `type`/`subType` and which fields each document type uses.
3. **Assign structures to tools** — the tool's _assignments_ map logical roles to concrete DocPouch
   structures (e.g., SWOT's role `analysis` → structure `3/0`).

Once registered, the tool appears automatically in the **Toolchain Dashboard** (registered tools count).

> **PawCam example:** The Tool Manager lists 10 registered tools. The SWOT tool's assignment is
> `analysis → { type: 3, subType: 0 }`. The PESTEL tool has five structures (Analysis Metadata,
> Stakeholder Input, Summary & Questions, Feedback, Final Report).

---

## 4. Toolchain Dashboard — assemble & connect

The Dashboard is the **composition layer**. It shows:

- **Header:** `10 Tools registered | 6 Tools linked`
- **Library:** all registered tools.
- **Workspace:** the place where you build your **chain**.
- **Data Flow:** defines which data flows between linked tools.

### 4.1 Workspace

In the Workspace you drag tools onto a canvas and **link** them to form a chain.

- Each placed tool is an **instance** with a unique `instanceId`.
- You can place the **same tool more than once** (e.g., two Scoring instances in different parts of the chain);
  each instance uses its own document scope.
- Click **Open** on a placed tool to open the real tool **in the case context**
  (`?case=<caseDocId>&instance=<instanceId>`) — this is what enables data flow.

The title shows which case you are working on and the **creation date** (editable via ✎):

```
ToolChain Workspace · PawCam · 2026-08-16 ✎
```

> **PawCam example chain:**
> Vision → PESTEL → SWOT → TOWS → Distance-from-Core-Mapper → TAM-SAM-SOM

### 4.2 Cases & persistence

Everything you build is part of a **case** (e.g., "PawCam"). The toolchain — tools, links, data-flow
mappings, and document provenance — is saved:

- in **localStorage** (auto-save), and
- in a **DocPouch case document** (`type 98 / subType 0`) when you click **Save**.

### 4.3 Data Flow — connect the documents

The **Data Flow** view lets you define, for each link, **which fields of the source document flow into
the target tool**:

1. For each connection, the view lists the **source structures** and their **fields as checkboxes**
   (concrete names, e.g. `political`, `economic`, `social`, … for PESTEL).
2. You tick the fields you want to import and choose the **target field**.
3. Optionally mark the mapping as **forwarded** so the data keeps flowing further down the chain.
4. **"🐾 Load Example"** builds the complete PawCam example chain and resets the links.

> **Which documents a tool imports.** When a tool (e.g. DistanceCore) is opened from the Dashboard
> workspace, it reads the **active case's toolchain** and shows:
>
> - an **"⬇ Import from …"** button per upstream link, and
> - a **chain pill** (`⬆ Vision → PESTEL → SWOT → TOWS`) listing every tool **transitively
>   upstream** in chain order.
>
> On import, the tool picks the **case-matching source document** (title containing the case name,
> e.g. "PawCam …"), falling back to the first document of that type — so the import stays within
> the active toolchain even when several cases/documents exist.

> **PawCam example (PESTEL → SWOT):** Tick PESTEL's `political`, `economic`, `social`,
> `technological`, `environmental`, `legal` and map them to SWOT's **opportunities**.
> The external factors become input for the SWOT analysis.

A **mapping** looks like this:

```json
{
  "sourceInstanceId": 2,
  "targetInstanceId": 3,
  "sourceToolName": "PESTEL",
  "targetToolName": "SWOT",
  "sourceStructure": "PESTLE Stakeholder Input",
  "sourceType": 11, "sourceSubType": 1,
  "targetField": "opportunities",
  "forwarded": false,
  "fieldMappings": [ { "source": "political", "target": "opportunities" }, ... ]
}
```

### 4.3.1 Data Import Templates (DIT)

A **Data Import Template (DIT)** defines _which data structures a tool can import and how_:
the **source** tool &amp; structure that provides the data, the **target** tool that imports it,
and the **field mapping** (source field → target field). Instead of ticking the same boxes on every
connection again, you define the template once and apply it as a ready-made mapping:

1. Open **🔀 Data Flow** → section **📥 Data Import Templates (DIT)** → **+ New DIT**.
2. Choose the **source tool** (provides the data) and the **target tool** (imports the data).
3. Pick the **source structure**, then map each source field to a **target field** of the importing tool.
4. **💾 Save DIT**. It appears in the list below.
5. In a **matching connection** (same source and target tool), use the **⚡ Apply DIT** dropdown —
   the field mappings are created directly in that connection.

A DIT is stored with the toolchain (persisted in the case document) and looks like this:

```json
{
  "id": "dit-1-1723…",
  "name": "SWOT factors from PESTEL",
  "sourceTool": "PESTEL",
  "sourceStructure": "PESTLE Stakeholder Input",
  "sourceType": 11,
  "sourceSubType": 1,
  "targetTool": "SWOT",
  "mappings": [
    { "source": "political", "target": "opportunities" },
    { "source": "economic", "target": "opportunities" },
    { "source": "social", "target": "opportunities" },
    { "source": "technological", "target": "opportunities" },
    { "source": "environmental", "target": "opportunities" },
    { "source": "legal", "target": "opportunities" }
  ]
}
```

### 4.4 Reference documents & traceability

The Dashboard shows the **reference documents** for each mapping (the latest document of the source
structure). Tools record `sourceDocs` in their own documents when they import — so you can always see
**which content came from which document**.

### 4.5 Overview export

Buttons **📄 Overview MD** and **🖨 Overview PDF** generate an overview of the **whole toolchain**:
for every tool, the table lists **Tool | Document | Field | Content** — perfect for reports and
presentations.

---

## 5. The tools in detail (with PawCam examples)

### 5.1 Vision-Mission-Values (VMCV)

Define the company's **vision, mission, and corporate values tree** (values → issues → goals →
activities → norms).

**PawCam example:**

| Element | Content                                                                                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vision  | _"Happy dogs, perfect care."_                                                                                                                                                |
| Mission | _"We combine professional dog care with smart, privacy-compliant technology so owners can experience their dogs live, anytime — transparent, safe, and lovingly cared for."_ |
| Values  | Trust & Transparency, Animal Welfare & Safety, Data Privacy & Tech Ethics, Service Quality & Sitter Excellence                                                               |

These values flow **forward** into SWOT, TOWS, and Distance-from-Core-Mapper.

### 5.2 PESTEL

Analyse the **external environment** across Political, Economic, Social, Technological,
Environmental, and Legal factors. Multiple stakeholders can contribute inputs.

**PawCam example:** Regulatory risk (future AI-surveillance rules) under _Political_; rising
willingness to pay for premium pet care under _Social_.

### 5.3 SWOT

Four quadrants — **Strengths, Weaknesses, Opportunities, Threats** — plus a reusable factor pool.

**PawCam example:**

| Quadrant      | Factor                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Strengths     | First-mover technology combo, Emotional value proposition, Vertical integration, Privacy by design |
| Weaknesses    | High hardware cost, Physical location dependency, Technical complexity, Unproven brand             |
| Opportunities | Pet humanization trend, Technology licensing, Adjacent service expansion, Data-driven products     |
| Threats       | Regulatory risk, Low switching costs, Data breach, Economic downturn                               |

Via data flow, the **opportunities** can be pre-filled from PESTEL's external factors.

### 5.4 TOWS

Derive **strategies** from the SWOT factors: SO (strengths×opportunities), ST, WO, WT.

**PawCam example (SO):** _"Trust-led premium marketing"_ combines the strength _Privacy by design_
with the opportunity _Pet humanization trend_. TOWS imports the SWOT factors as `swotFactors`.

### 5.5 Distance-from-Core-Mapper

Assess how far each opportunity is from the company's **core** (core profile, opportunities,
needs, channels).

**PawCam example:** Licensing the AI stack is **near the core** (reuses core technology);
expanding into cat-sitting is **further from the core**.

### 5.6 TAM-SAM-SOM

Estimate market size: **TAM** (total addressable), **SAM** (serviceable), **SOM** (serviceable &
obtainable).

**PawCam example:** TAM = all premium dog owners in Switzerland; SAM = those using AI monitoring;
SOM = the share PawCam can realistically capture in 3 years.

### 5.7 Scoring (Utility Value Analysis)

Compare **alternatives** against weighted **criteria** and compute a utility score.

### 5.8 Systemic Consensing

Group decision-making: participants rate their **resistance** to options; the option with least
resistance wins.

**PawCam example:** Which expansion first — licensing, cat-sitting, or data products?

### 5.9 Kano

Classify features into **Basic, Performance, Delighter** categories from a questionnaire.

### 5.10 Ranker

Rank alternatives by weighted criteria (pairwise/analytic hierarchy style).

---

## 6. End-to-end workflow (PawCam)

1. **VMCV:** Define vision, mission, values.
2. **PESTEL:** Analyse the environment (external factors).
3. **SWOT:** Import PESTEL's opportunities; complete the four quadrants.
4. **TOWS:** Import the SWOT factors; derive SO/ST/WO/WT strategies.
5. **Distance-from-Core-Mapper:** Import the strategies as opportunities; assess distance from core.
6. **TAM-SAM-SOM:** Import market context; size the market.

The **values** from VMCV are forwarded through the whole chain — every downstream tool knows the
normative foundation it builds on.

---

## 7. Tool development — Header/Footer template

All tools share the same **header/footer look**. Use the ready-made layout component
[`src/components/ToolShell.vue`](../src/components/ToolShell.vue) to get a uniform shell:

```vue
<template>
  <ToolShell
    tool-name="SWOT Analysis"
    subtitle="Strategic Analysis for Business Decision Making"
    logo="🧭"
    :metrics="`📊 ${factors.length} Total Factors`"
    :connected="isAuthenticated"
    :config-loaded="isConfigLoaded"
    :config-doc-id="configDocId"
    :config-load-error="configLoadError"
  >
    <template #header-actions>
      <button @click="toggleHelp">Help</button>
    </template>
    <template #controls>
      <!-- optional control bar (filters, export/import) -->
    </template>
    <!-- main content -->
    <SwotMatrix :factors="factors" />
  </ToolShell>
</template>

<script setup>
import ToolShell from "../components/ToolShell.vue";
</script>
```

What the template provides:

- **Header** — gradient bar with logo, title (links back to `/`), subtitle and optional metrics line.
- **Controls slot** — optional bar between header and content (filters, export/import buttons).
- **Main slot** — the actual tool content.
- **Footer** — dark bar with `© 2026 <Tool> · Toolchain` plus optional **DocPouch status**
  (`connected`) and **configuration status** (`configLoaded`, `configDocId`, `configLoadError`).

Props:

| Prop              | Type         | Default      | Purpose                                    |
| ----------------- | ------------ | ------------ | ------------------------------------------ |
| `toolName`        | String       | — (required) | Tool title in header + footer              |
| `subtitle`        | String       | `''`         | Subtitle under the title                   |
| `logo`            | String       | `'🛠️'`       | Emoji/logo shown next to the title         |
| `metrics`         | String       | `''`         | Optional metrics line (e.g. factor counts) |
| `homePath`        | String       | `'/'`        | Link target of the title (`''` = no link)  |
| `connected`       | Boolean/null | `null`       | DocPouch connection status (null = hidden) |
| `configLoaded`    | Boolean/null | `null`       | Configuration loaded? (null = hidden)      |
| `configDocId`     | String       | `''`         | Shown next to the config status            |
| `configLoadError` | String       | `''`         | Error message if config failed             |

Slots: `header-actions`, `controls`, default (main content).

The CSS classes used by the older tools (`.app-header`, `.app-footer`) follow the same visual
language, so a retrofit is straightforward.

---

## 8. Dynamic, tool-agnostic traceability

The Dashboard's **report and trace views are fully dynamic** — nothing about the tool _set_ or the
_chain_ is hardcoded. Everything is derived from the current Toolchain configuration:

- **Which tools exist** — from the tools registered in DocPouch (`+ Add Tool`, structure assignments).
- **Which documents each tool reads** — its **structure** (`type`/`subType`) is resolved from
  (1) the data-flow mappings where the tool is the source, (2) its structure assignments,
  (3) a structure with the same name, (4) a document whose title matches the tool name.
- **Chain order** — computed **topologically** from the connections (source → target), so any
  graph of linked tools is ordered correctly.
- **Factors** — extracted generically from each document: every **array field** yields one factor
  per entry (code from the factor's `code` or `field-index`); every **scalar field** yields an
  attribute factor. Meta fields (`sourceDocs`, `inheritedData`, `title`, …) are skipped.
- **Provenance (where a factor comes from)** — resolved from, in priority order:
  1. explicit `_from` links on the factor (precise, factor-level),
  2. `linkedFactors` / `linkedStrategies` on the factor (IDs/codes resolved in upstream tools),
  3. the **data-flow field mappings** (`source field → target field`) — factors in the mapped
     source fields are the coarse sources.

Because of this, a **newly added tool** (e.g. "Beachhead Market" or "Causal-Looper") shows up
automatically in the **Trace Sunburst** (one ring per tool in chain order), the **Lineage Graph**
(factor → sources), the **Trace Path** (call-stack from the chain start) and the
**Strategy Markdown/PDF export** — no code changes required.

---

## 9. Developing & integrating a new tool

The Dashboard is **tool-agnostic**: a new tool appears in the report, traces and exports **without
changing Dashboard code**. To integrate a tool properly, follow these conventions — most are
optional, but each one improves how the Dashboard displays and reasons about your data.

### 9.1 Register the tool & its structures

1. Use **➕ Add Tool** in the Dashboard (in-app Tool Manager) to register the tool (name, URL,
   icon, responsible) in DocPouch.
2. Define its **data structures** (`type`/`subType` + fields) so the Dashboard can resolve the
   tool's documents (see § 8 — structure resolution).
3. Assign the structures to the tool (input = what it receives, output = what it produces).

### 9.2 Field naming & display

Field names are read generically from the document. The Dashboard converts `camelCase` field names
into readable headings automatically (`political` → _Political_). The **display name is resolved
dynamically**, in this priority order:

1. **`FIELD_LABELS`** — curated overrides in the Dashboard for the reference tools (see table below).
2. **Structure `displayName`** — the `displayName` of each field in the tool's DocPouch structure.
   **This is how a new tool defines its headings without changing Dashboard code**: set
   `displayName` on the field in the structure, and the Dashboard uses it automatically.
3. **Auto-conversion** — `camelCase` → title case.

| Field name            | `FIELD_LABELS` override |
| --------------------- | ----------------------- |
| `coreElements`        | Core Elements           |
| `customerSegments`    | Customer Segments       |
| `verticalIntegration` | Vertical Integration    |
| `marketName`          | Market Name             |
| `marketSector`        | Market Sector           |
| `marketPopulation`    | Market Population       |
| `pricePerUnit`        | Price Per Unit          |
| `samPercentage`       | SAM Percentage          |
| `filterText`          | Filter                  |
| `targetText`          | Target Customers        |

For new tools, **set `displayName` on each field of the structure** in DocPouch — the Dashboard
picks it up automatically, with no code change required.

### 9.3 Factor shape & prioritisation

Each factor is an object in an **array field**. To let the Dashboard narrate and prioritise it:

```js
{
  "text": "…",            // or "factorText"/"title" — the factor content
  "description": "…",     // optional
  "code": "F1",           // optional stable id used in traces
  "priority": 3,          // or "score"/"magnitude"/"relevance"/"rating" (number)
  "category": "…",        // or "bucket" — optional grouping label
  "_from": { "docId": "…", "id": "…", "code": "…" },  // optional provenance
  "linkedFactors": ["…"], // optional: IDs/codes of upstream factors this derives from
  "linkedStrategies": ["…"]
}
```

The Dashboard uses `priority` (falling back to `score`/`magnitude`/`relevance`/`rating`) to
**sort factors** and narrate only the top ones. Fields with empty/`{}` values are skipped.

### 9.4 Provenance — the key to "why"

To make decisions traceable back to upstream factors, link a factor to its source:

- **`_from`** — precise, factor-level: points to a specific factor in another document
  (`docId` + `id`/`code`). E.g. a SWOT opportunity derived from a PESTEL factor.
- **`linkedFactors` / `linkedStrategies`** — the IDs/codes of the upstream factors this decision
  is built on. E.g. a TOWS strategy lists its SWOT factors.
- Otherwise the Dashboard falls back to the **data-flow field mappings** (`source → target`) as a
  coarse source.

Provenance is shown in the **Trace Path**, **Lineage Graph**, **Sunburst** detail and the
**Traceability appendix** of the strategy report.

### 9.5 Data Import Templates (DIT)

Define reusable **Data Import Templates** (source tool & structure → target tool → field mapping)
so downstream tools can apply your tool's data in one click. The Dashboard builds the chain and
report from these mappings automatically.

### 9.6 Header / Footer

Reuse the shared `ToolHeader` / `ToolFooter` components (see § 7) so the tool matches the Toolchain
look and shows the DocPouch / configuration status in the footer.

---

## 10. Tips for Master-level coursework

- **Always work inside a case** (e.g., PawCam) so the toolchain document is persisted to DocPouch.
- **Define data-flow mappings explicitly** in the Data Flow view — they make the chain reproducible
  and auditable.
- **Use the overview export** (Markdown/PDF) for your report; it documents which content each tool
  used and from where.
- **Respect DocPouch rate limits** when creating many documents in a session.
- **Multiple instances** of the same tool are allowed (e.g., Scoring for two different decisions) —
  each instance keeps its own document scope.
- **Document provenance** (`sourceDocs`) is the key to a traceable, defensible strategic analysis —
  essential for academic work.

---

_Documentation for the Toolchain suite (DocPouch, Tool Manager, Toolchain Dashboard, and the 10 analysis tools)._

# Migrations-Log (Toolchain-Family)

Betriebliche Änderungen an docPouch-Instanzen der Toolchain-Family, chronologisch.
Jeder Eintrag verweist auf Backups und die ausführenden Skripte/PRs.

## 2026-12-23 — docPouch-Korrekturen: DIT-Mappings gefixt, PawCam-Testfall angelegt

Zwei Korrektur-Skripte des Nutzers (Materials/OneDrive, Kopien in
`Temp/opencode/docpouch-corrections/`) gegen Produktion ausgeführt:

1. **fix-dit-mappings** (5/5 korrigiert, Backup
   `dit-mappings-backup-1798020530756.json`): die alten DIT-Mappings nannten
   Quell-/Zielfelder, die die Tools nicht haben — die Importe lieferten
   nichts. Korrigiert: Vision→PESTEL (`mission.text→project.description`),
   PESTEL→SWOT (`factors.<dim>→poolFactors` mit Renames), SWOT→TOWS
   (`factorDetails→swotFactors`), TOWS→DistanceCore (`strategies→opportunities`,
   `title→name`), DistanceCore→TAMSAMSOM (`coreProfile.*`-Pfade). Die
   Scoring-Vorlage (strategies→alternatives) war korrekt und blieb unangetastet.
   Zusätzlich akzeptieren die Tools alte Vorlagen (Fix der Parallel-Session) —
   jetzt sind auch die Daten korrekt.
2. **import-pawcam-inputs**: legt 36 Testdokumente für alle 10 Tools an
   (Vision-Kette 25, PESTEL meta+input, SWOT, TOWS, DistanceCore,
   TAMSAMSOM, Kano, Scoring, Ranker-Sets, SysConsens-Session), stempelt sie
   selbst mit `caseId` (kennt den Isolationsvertrag). **Modus --new-case**:
   eigener Fall „PawCam Inputs" (`pW5hGAlC629yt98p`, Toolchain von PawCam
   kopiert, 7 placedTools) — Seeding in den PawCam-Fall selbst würde
   Typ-Dubletten erzeugen und Importe brechen (Ambiguität wirft seit der
   Isolation). Skript-Korrektur nötig: 4 Rollennamen stammten aus der alten
   Registrierungs-Ära (`pestel→stakeholderInput`,
   `swot`/`mapper`/`kanoAnalysis`→`analysis` — die `locate()`-Logik löst die
   vier `analysis`-Rollen per URL-Slug auf). OneDrive-Originale unangetastet.
   **Verifiziert:** Fall + 36 Dokumente gestempelt (4 je Vision-Ebene + 11
   Tool-Dokumente), alle 6 0/2-Mappings mit den korrigierten Pfaden.
   **Lektion docPouch-Rate-Limiter:** Logins UND Writes sind limitiert
   (~25–30 Writes pro Fenster) — Burst-Importe brauchen 8 s Abstand zwischen
   Writes; die 36 Docs entstanden daher in 3 Etappen (25 + 4 + 7, mit Undo
   der ersten Teilimporte und einem gezielten Completion-Lauf:
   `complete-pawcam-inputs.mjs`). Tools öffnen mit `?case=pW5hGAlC629yt98p`.

3. **fill-swot-tows** (23.12., Backup `swot-tows-backup-1798030604019.json`):
   füllt SWOT und TOWS des Testfalls mit kuratiertem Inhalt — die 18
   PESTEL-Faktoren zugeordnet/gemergt/gestrichen (3 weggelassen: PO2, EN1,
   EN2; PO1+LE1+EN3 → T3 „Permits, inspections and neighbours"), 17
   Faktoren (4/4/4/5) und 3 TOWS-Strategien (SO 6 Faktor-Links, ST 8, WO 5)
   decken alle Faktoren ab. Provenienz sauber: SWOT → PESTEL-Dokument,
   TOWS → SWOT-Dokument, beides mit caseId gestempelt. Verifiziert: 17
   factorDetails / 17 swotFactors / 3 Strategien mit Rationale.
   Skript-Korrektur wie bei import-pawcam-inputs: `swot`/`pestel` →
   `analysis` (mit URL-Slug-Disambiguierung, die locate() hier fehlte) /
   `stakeholderInput`; Patch-Skript im Korrekturen-Verzeichnis,
   OneDrive-Original unangetastet.

## 2026-12-23 — Parallel-Session integriert: Paket v2.3.0 getaggt, ganze Familie umgezogen

Eine zweite Claude-Session hat gestern Abend/heute Morgen parallel an der
Familie gearbeitet (PRs #6–#8 je Repo): meine Fall-Isolation als PR gemergt,
einen **interaktiven Quell-Dokument-Chooser** gebaut (`pickSourceDocs` im
Paket — Auswahl-Dialog statt stiller Erstwahl oder Fehler), Import-Fixes
(TOWS: SWOT-Faktoren; PESTEL: Vision-Mission → Projektbeschreibung), je Repo
eigene Vitest-Suiten + CI. PESTEL/TOWS pinnten ihre Funktion per
Commit-Referenz „bis v2.3.0 getaggt".

**Integration:** master enthält alles (59/59 Tests) → **v2.3.0 getaggt**.
PESTEL vom Commit-Pin auf das Tag umgezogen, dann alle 8 übrigen Repos
(Rebase auf ihre PRs, Konflikte = package.json-Pins zugunsten des Tags).
Tests/Builds aller 9 grün mit dem integrierten Stand (TOWS 24, TAMSAMSOM 32,
Scoring 37, SWOT 63, DistanceCore 14, Kano 28, SysConsens 15, Ranking 16,
PESTEL 23). Kollegen-Punkte LICENSE erledigt: Ranking-Tool + PESTEL +
Toolchain-Helpers tragen jetzt MIT (Familien-Norm „Vision Canvas Framework"),
PESTEL hat zusätzlich erste eigene Unit-Tests (utils/factors) — die
Voll-Suite der Parallel-Session übernimmt den Rest.

**Achtung:** die Chooser-/Import-Fixes der Parallel-Session sind NOCH NICHT
deployed (der 17:05-Deploy predatet sie) — **noch ein Redeploy nötig**.
→ **Erledigt 23.12., 10:11+10:35 Uhr (2 Läufe, je „ALLE 9 TOOLS DEPLOYED",
196 Transfers).** Verifiziert: 9/9 Manifeste OK, 9/9 index.html byte-identisch
mit den Post-Rebase-Builds, version.json frisch und übereinstimmend — die
content-gehashten Asset-Referenzen belegen, dass der kombinierte Stand
(Fall-Isolation + Chooser + Import-Fixes + v2.3.0-Pins) produktiv ist.

## 2026-12-22/23 — Drittes Redeploy: Fall-Isolation produktiv (verifiziert)

17:05 Ortszeit, 98 Transfers, „ALLE 9 TOOLS DEPLOYED" (die 2 error/failed-Zeilen
im Log sind interaktive Passwort-Retrys bzw. LS-Warnungen — benign). Verifiziert
gegen tapassio: 9/9 Manifeste OK (Provenienz in der Hauptrolle), 9/9
index.html **byte-identisch** mit den Builds, version.json frisch, und der
Isolationscode ist in den served Bundles nachweisbar (String-Marker:
SysConsens „No source document belongs to this case", DistanceCore „belongs
to this case", SWOT Warn-Pfad, ScoringModel caseId-Referenzen). Die
Fall-Isolation ist damit produktiv: Write-Stamps + Fall-Pool-Selektion in
allen 9 Tools, Produktion aufgestempelt (11 PawCam-Dokumente, 6 DITs mit
updatedAt). **Offen:** die „Vorlage aktiv"-Anzeige ist dokumentierte
Empfehlung, aber noch in keiner UI gebaut; docPouch-ACL (getrennte Logins
je Gruppe) bleibt die härtere Isolationsschicht (docPouch-Thema).

## 2026-12-22 — Fall-isolierte Quelldaten: mehrere Gruppen teilen sich ein Tool (Paket v2.2.3)

Umsetzung des Review-Blockers („Daten mehrerer Gruppen könnten sich
mischen"). **Kontrakt:** ausgehende Dokumente tragen `content.caseId`
(Fall-Dokument-`_id`, geschrieben bei aktivem `?case=`); die Auswahl der
Quelldokumente läuft über `selectSourceDocs(docs, caseName, multiple,
activeCaseId)` — **Fremd-Fall-Dokumente sind niemals Kandidaten** (mit oder
ohne aktivem Fall), eigene gestempelte Dokumente matchen exakt
(titelunabhängig), ungestempelte Legacy-Dokumente bleiben über das
Fall-Namen-Matching erreichbar; ohne aktiven Fall sind nur ungestempelte
(globale) Dokumente sichtbar. `visibleCaseDocs` filtert Picker/Listings,
`getActiveCaseId()` liest `?case=` SSR-safe.

**Verkabelt in allen 9 Tools** (Write-Stamps an ~15 createDocument-Stellen;
Demo-Seeding von PESTEL bleibt bewusst ungestempelt — globale Beispiele):
Trio (Leseseite: 4. Argument), Scoring (pickSourceDocs → Selektor), SWOT
(Pick: sichtbarer Pool statt docs[0]), Kano (Selektor statt stiller
docs[0]-Fallback — Ambiguität wirft jetzt), DistanceCore (neuestes Dokument
innerhalb des Fall-Pools), SysConsens (importFromDit: Fall-Pool statt aller
Dokumente des Typs; Options-Flow ist inherent multi-dokumentig),
Ranking (3 Write-Stamps, Import-/Load-Listen gefiltert, Auto-Load bevorzugt
exakte caseId vor dem PawCam-Legacy-Match). Tests/Builds aller 9 grün.

**Produktionsmigration** (mit Backup, Skripte im Dashboard-Repo): 6 DITs →
`content.updatedAt` (newest-wins Voraussetzung), 11 PawCam-Dokumente →
`content.caseId=twsndmaOHG4h2ekO` (Titel-Konvention; 0/x und 98/0
ausgenommen). Type-1-Dokumente ohne PawCam-Titel bleiben ungestempelt
(keine Fall-Zuordnung belegt).

**Bekannte Reste:** der Fall-Name im Titel bleibt die Legacy-Ausweichschicht
— Überschneidende Fall-Namen („PawCam" vs. „PawCam 2") leaken nur noch über
ungestempelte Alt-Dokumente; nach Rückständen-Restampelung ist die Isolation
exakt. docPouch-ACL (getrennte Logins je Gruppe) bleibt die härtere
Isolationsschicht und ist ein docPouch-Thema, kein Tool-Thema.

## 2026-12-22 — Externer Review: caseId-Umsetzungslücken geschlossen (4 Fixes)

Ein externer Review des caseId-Entscheidungspapiers fand drei Abweichungen
Code-vs-Papier; alle bestätigt und geschlossen — plus eine vierte aus derselben
Fehlerklasse, die der Review nicht geprüft hatte:

1. **SysConsens** (`useDit.js`): die handgerollte Case-Präzedenz baute den
   covered-Set aus den ROHEN structures-Einträgen — in der Dashboard-Form
   (`structures: [id]`) trägt ein Eintrag kein `incomingStructureId`, also
   verdrängte ein Case-DIT die Vorlage NICHT und beide erschienen.
   newest-saved-wins fehlte ganz. Fix: Patch des Reviewers angewendet
   (`sysconsens-dit-praezedenz.patch`) — Lade-Logik jetzt via
   `selectDitEntries` aus dem Paket; 4 Kontrakt-Tests (inline-Shadowing,
   ID-Referenz-Shadowing, newest-wins, Fallback). 12/12 ✓.
2. **Dashboard** (`DataFlowView.vue saveDit`): materialisierte DITs ohne
   `content.updatedAt` — newest-wins damit Zufall. Fix: updatedAt beim
   Materialisieren schreiben (61/61 ✓). **Backfill für bestehende DITs**:
   `scripts/backfill-dit-updatedat.mjs` (Backup + PATCH) — lokal noch nicht
   gelaufen (Instanzen gestoppt), Produktion beim letzten Versuch noch im
   Login-Rate-Limit; NACHHOLEN.
3. **SWOT + DistanceCore**: filterten DITs nur nach toolID — fremde
   Case-DITs wären als Vorlagen geladen worden. Fix: reines Prädikat
   `ditFilter.js` (`&& !caseId`) + Tests (54/54, 7/7 ✓). Das ist zugleich die
   erste normative Pflicht des neuen Vertrags: Tools ohne Fall-Modell
   überspringen DITs mit caseId.
4. **Scoring** (Review hatte die fünf anderen fall-bewussten Tools nicht
   geprüft): eigene selectDitEntries löste ID-Referenzen korrekt auf, hatte
   aber die newest-wins-Lücke. Fix: Delegation ans Paket (Options-Objekt-
   Signatur bleibt), Test ergänzt (34/34 ✓). Ranking geprüft: sauber
   (sortiert selbst, newest-wins ✓).

**Vertrag (Option 1) jetzt dokumentiert** (documentation, Tool-Runtime-Data-Access):
caseId = Fall-Dokument-_id exakt; Shadowing pro Struktur; newest-saved-wins;
stiller Fallback mit Sichtbarkeits-Empfehlung; Skip-Pflicht für Tools ohne
Fall-Modell; Produzent vorerst Skript/API (Dashboard-Case-Auswahl mit
Option 2). **Blocker für Studierenden-Einsatz dokumentiert:** importFromDit
von SysConsens liest alle zugreifbaren Dokumente des Quelltyps ohne
Fall-Filter — Gruppen-Daten könnten sich mischen; Fall-Scoping der
Quelldokumente ist vor dem Mehrgruppen-Einsatz zu lösen (Design-Entscheid:
Fall-Name-Matching wie das Trio oder fallgebundene Struktur-Instanzen).

**Option 2 fest eingeplant:** Mappings pro Fall UND pro Studierendengruppe —
Auslöser ist die erste Gruppe mit eigener Verkabelung (Kriterium Abschnitt 7
des Papiers).

## 2026-12-22 — Gen-2-Rollout abgeschlossen: Shared-Package v2.1.0 als einzige Import-Logik

**Paket** (`@j-and-d/toolchain-helpers` **v2.1.0**, Tags v2.0.0+v2.1.0): die
Gen-2-Referenz des Trios (PESTEL/TOWS/TAMSAMSOM) ist jetzt der Paket-Kern —
Pfade mit Segment-Filtern (`factorDetails[category=strength]`) und Wildcards
(`factors.*`), verschachtelte Ziel-Pfade, `rename`/`single`, `_from`-Provenienz,
`selectSourceDocs`/`mergeFields` (case-aware, Mehrfach-Dokumente) und das
komplette **ditLoading** (normalizeToolUrl, findOwnTool, structureIndex,
selectDitEntries mit newest-saved-wins, ditEntriesToImports, loadDitImports
inkl. Direct-TDD-Fetch-Fallback, labelImports). Vertrags-Delta zu v1
(dokumentiert im README): gefilterte Reads liefern Listen, Segment-Shape
`{key, filter}` statt `{name, idFilter}`, `resolveImportString` akzeptiert
Dokument **oder** Content. 40 Tests (dit-contract + portierte Trio-Tests +
dit-loading).

**Migrationen** (je Repo Tests/Build grün, alle gepusht):
- Trio: `mappingPath.js`/`ditImport.js` → Re-Export-Shims (TOWS 18/18,
  TAMSAMSOM 27/27 — `__fromDit`-Marker kam als v2.1.0 ins Paket zurück,
  PESTEL hat keine Tests, Build ✓).
- Scoring: **normative Präzedenz** (vorher additiv!) + Paket-applyFieldMappings;
  lokaler Option-A-Adapter bleibt (trim, getestet). Präzedenz-Test ergänzt.
- Kano: fetchSource jetzt über das Paket (Gen-2-Pfade/Provenienz gratis);
  Verhalten für flache Mappings identisch.
- SysConsens: Pin v2.1.0; der lokale Options-Text-Adapter bleibt bewusst
  (Optionen brauchen label/name-Text, kein JSON).
- SWOT/DistanceCore/Ranker/Dashboard: Pin-Hebungen; SWOT- und
  Dashboard-Tests auf die v2-Verträge aktualisiert.

**Bewusst nicht konsolidiert:** die Options-Text-Adapter von SysConsens und
Scoring (trim/label-Text-Semantik) — Werkzeug-spezifische Option-A-Adapter,
nicht die Gen-2-Maschinerie.

## 2026-12-22 — SysConsens: Gen-2-Adaption (Präzedenz + Shared-Package)

`importFromDit` wendet jetzt die **normative Präzedenz** an (fieldMappings
authoritativ, importString nur als Legacy-Fallback — vorher: additive
Anwendung beider Mechanismen) und löst Mapping-Pfade über das Shared-Package
(`@j-and-d/toolchain-helpers` v1.1.1 — Filter/Wildcards-fähig). Die
Options-Generierung bleibt Options-basiert: strukturierte Werte werden je
Wert zu Optionstexten stringifiziert. Test: fieldMappings verdrängen
importString ✓. Offen für SysConsens: die caseId-Präzedenz im Laden (das
Tool hat kein Case-Modell — die ?case=-Verkabelung folgt mit der
caseId-Entscheidung).

## 2026-12-22 — Zentralisierung: DIT-Entry-Auflösung ins Shared-Package (v1.1.1)

Punkt 3 des Tool-Audits: das Lesen der Vorlagen in **beiden Formen** (inline
UND ID-Referenz auf materialisierte 0/2-Dokumente — Doku „Tool Runtime Data
Access") ist jetzt zentral in `@j-and-d/toolchain-helpers` v1.1.1
(`resolveDitEntry`/`resolveDitEntries`, TS-Deklarationen inklusive, 26 Tests).
Migriert: **scoring-model, tows, tamsamsom, pestle, ranker** (jeweils
DIT-Sammlung async auf den Paket-Resolver umgestellt, Tests angepasst, Builds
grün). Damit lesen jetzt **alle 10 Tools** Dashboard-materialisierte DITs und
wenden die fieldMappings-Präzedenz an. Offen: die Redeployments (s. o.) müssen
diese Builds einschließen; SysConsens folgt mit der Präzedenz-Entscheidung.

## 2026-12-22 — Ranker: Gen-2-Integration (PR #5 gemerged)

Der Okt-Branch `feat/provenance-fields` (PR #5, @tapassio) wurde per semantischer
Merge-Auflösung mit main integriert (`850929b`): **caseId-bewusste DIT-Sammlung**
(Case-DITs verdrängen Vorlagen, `updatedAt`-Dedup je Quell-Struktur),
**Import-Quellen-Tracking** (`critImportSources`/`altImportSources` — beim Laden
restauriert, mit gespeicherten Sets persistiert) und
**commitImportAsCriteria** (VMV-Werte → Kriterien) — kombiniert mit der
Option-B-fieldMappings-Unterstützung (normative Präzedenz) aus dem Shared-Package.
Manifest-Provenienz jetzt auch in `criteriaSet`/`alternativesSet` ✓. Verifikation:
Build + 16/16 Tests + Lint 0 Errors.

## 2026-12-22 — Okt-PRs #4 gemergt (kano, scoring-model, tows, tam-sam-som-calculator)

Die vier Okt-20-Provenienz-PRs (@tapassio, wie ranker#5) integriert:
- **kano**: DIT-Maschinerie (useDataFlow.js) + provenance-safe serializeState
  (sourceDocs aus recordedSources) + Import-UI; toote CASE_DOC_*-Konstanten
  entfernt. 25/25 Tests ✓.
- **scoring-model**: Merge ✓ — und dabei ein **vor dem Merge bestehender Defekt**
  behoben: `public/manifest.json` war malformed (fehlende Rollen-/Struktur-
  Schließklammern nach `inheritedData` — vor dem Merge auf main, von der
  Merge-Auflösung geerbt). JSON repariert und validiert; 32/32 Tests ✓.
  Hinweis: das served Manifest auf tapassio ist von dem Defekt NICHT betroffen
  (der Deploy lief mit dem älteren gültigen Build).
- **tows**: Merge mit Auflösung auf main (Provenienz-Felder waren seit den
  15.12-Fixes vorhanden — PR superseded, Merge dokumentiert).
- **tam-sam-som-calculator**: Clean-Merge (identische Additionen) ✓.

## 2026-12-22 — Repo-Konsolidierung: toolchain-manifest → documentation

`J-and-D-Projectpad/toolchain-manifest` (Schema + 10 Beispiele + Validierung +
PORTS.md) ist in **`J-and-D-Projectpad/documentation` → `spec/`** aufgegangen
(Commit `486e736`): Schema-`$id` auf den neuen Pfad, `spec-validate.yml`-Workflow,
Topic-Links intern, Repo-README neu. `toolchain-manifest` ist **archiviert**
(README zeigt auf den neuen Ort). Referenz-Update lokal in toolmanager
`TESTPLAN.md` (Repo seit 16.12. archiviert — Commit unpushed).

## 2026-12-21 — Produktions-Migration `docpouch.pantek.app` (docPouch v1.28.2)

Ausgangslage: Audit-Befunde (Toolchain-Family-Untersuchung, Kollege) — dangling
provenance, TDD-Dubletten, unmateralisierte Case-DITs, fehlende reservierte
Strukturen, Leftover-Struktur 99/77. Voll-Export **vor** allen Writes:
`docpouch-prod-full-export-2026-12-21.zip` (199 461 Bytes, lokal).

### Strukturen geseedet (phase `seed`)

| type/subType | Name | Struktur-ID |
|---|---|---|
| 0/2 | Data Import String | `yDYSXFDtLW7odLGr` |
| 0/1 | Data Import Template | `uVz4sNFdGq9Cso2b` (items → 0/2-Struktur) |
| 0/3 | Documents Flow Recommendation | `WfVCblHZeBbjyxFv` |
| 98/0 | Toolchain Case | `ubnH8JP1nBtprNBo` |

(0/0 „Tool-Manager Document" war vorhanden: `CmjMkPL9DfzVmTIQ`.)

### Legacy-TDDs gelöscht (phase `dedup`, Backup `prod-deletion-backup-1797883924049.json`)

9 namenlose „X Configuration"-TDDs (Legacy-Format `tool`/`toolUrl`, Assignments
waren vollständig in die 12 echten TDDs migriert):

`6REjDihM7nwG3zKM` (kano), `90YIw285dfbby4kK` (toolmanager), `OaJgVj5k1F7Clq64`
(scoring), `TEYS9qBc6pLg11mk` (tamsamsom), `g0bTkAykPHE6iMOD` (tows),
`jh0OcSdPIYNytKJU` (pestel), `lSGLqOWArQG9ZuoS` (swot),
`oP6TAIH9833M4XeD` (distancecore), `tQNFkaMdjqgLtRUd` (sysconsens)

### Dangling provenance korrigiert (phase `provenance`, Backup `prod-provenance-backup-*.json`)

Gelöschter Input `1Nq5BFbGZcSFsRok` („PawCam PESTEL Analysis", 11/1) → ersetzt
durch den aktuellen Input `UdzZaG4SMvJ5tVpA` („Stakeholder Input – Demo") in den
`sourceDocs` von:

- `4LR2Q3eht6jAWur0` (PawCam TOWS Analysis, 2/0)
- `5y89k7oftTFvceE6` (PawCam Core-Distance Analysis, 4/0)
- `ARbdDGqWEKS0iSuS` (PawCam TAM-SAM-SOM, 5/0)
- `Jw5iL4LJ2xDkgKZT` (PawCam SWOT Analysis, 3/0)

Entscheidung 3a (Nutzer): `sourceDocs`-Korrektur statt Neurechnung.

### Case-DITs materialisiert (phase `dits`, B-Format je Dashboard-PR #30)

Aus `toolchain.dits` des Case-Dokuments `twsndmaOHG4h2ekO` („PawCam") — je DIT
ein 0/2 (fieldMappings) + ein 0/1 (toolID = Ziel-TDD):

| DIT | Quelle → Ziel | 0/2 | 0/1 |
|---|---|---|---|
| PESTEL ← Vision (mission) | 1/0 „VMCV-normativeCore" | (siehe Instanz) | toolID = PESTEL Analysis |
| SWOT ← PESTEL (external factors) | 11/1 „PESTLE Stakeholder Input", 6 mappings | | toolID = SWOT Analysis |
| TOWS ← SWOT (all factors) | 3/0 „SWOT Analysis", 4 mappings | | toolID = TOWS Strategy Mapping |
| DistanceCore ← TOWS (strategies) | 2/0 „TOWS Analysis", 1 mapping | | toolID = Distance from Core Mapper |
| TAMSAMSOM ← DistanceCore (market) | 4/0 „DistanceCore Analysis", 3 mappings | | toolID = TAM-SAM-SOM Calculator |
| Scoring ← TOWS (strategies as candidates) | 2/0 „TOWS Analysis", 1 mapping | | toolID = Utility Value Analysis |

Alle Docs mit `public: true`, `shareWithGroup/Department: true` (Registry-Konvention).

### Verifikation (phase `verify`)

Strukturen 0/0–98/0 vollständig · 0/0 = 12 · 0/1 = 6 · 0/2 = 6 · 98/0 = 1 ·
dangling provenance = 0 · Legacy-TDDs = 0. ✔

### Offen nach der Migration

- [x] **99/77 „publish-staging" gelöscht** (2026-12-21, 20:37 UTC): Struktur
  `Zwtw0LrnEJCrePLQ` + alle 29 Relay-Dokumente „pubrel …" per
  `migrate-toolchain-family.mjs purge9977` entfernt (Backup
  `prod-9977-backup-*.json`, vorab im Voll-Export gesichert); Verifikation danach grün
- [x] **Redeployment der 9 Tools auf tapassio.pantek.ch** (2026-12-22, ~10:00 UTC,
  per WinSCP-Skript `Toolchain-Deploy/deploy-tools.bat`): alle 9 served
  Manifeste verifiziert — valides JSON, Provenienz-Felder in der
  Haupt-Output-Rolle (pestel/swot/tows/mapper/analysis/kanoAnalysis/
  consensusSession/scoringSet), index.html byte-identisch mit den Builds.
  ⚠️ Lektion: `put -resume` bei existierenden Remote-Dateien erzeugt
  angehängte Hybrid-Dateien (alt + neuer Tail) statt Overwrites — die erste
  Runde korruptierte alle Root-Dateien; der zweite Lauf ohne `-resume`
  über schrieb sauber. Die Repo-Manifeste waren durchgehend konform
  (Compliance-Audit-Fixes 15.12.); das Problem war ausschließlich das
  Deployment. Deploy-Paket: `Apps/Toolchain-Deploy/` (Passwort bleibt
  außerhalb der Dateien — interaktive Eingabe).
- [x] **Zweiter Deploy 22.12. 13:44 UTC** mit den neuesten Builds (Ranker-Gen-2-Merge,
  Scoring-Reparaturen, DistanceCore-fieldMappings, Kano-Lineage-Restore); alle 9
  served Manifeste erneut verifiziert — valides JSON, Provenienz in der
  Hauptrolle, index.html byte-identisch, version.json = heutiger Build-Timestamp
  (98 Transfers). Migrations-Backups liegen außerhalb des Repos:
  `AppData/Local/Temp/opencode/harmonize/backups/`.
- [ ] **9 vendored Schema-Kopien** (`.github/toolchain-manifest.schema.json` je
  Tool-Repo) — Stand aktuell in Sync (J-and-D-Projectpad-$id ✓); optional:
  CI fetched das kanonische Schema statt Vendor-Kopien, oder Freshness-Check.
- [ ] docPouch-Produktion auf **≥ 2.0.3** anheben (403-Korrekturen, MCP-Features)
- [ ] B-Reader-Adoption der übrigen Tools: SysConsens-Präzedenz-Entscheidung;
  Gen-2-Konsolidierung (PESTEL/TOWS/TAMSAMSOM-mappingPath-Logik) ins
  Shared-Package als nächste Evolutionsstufe
- [ ] `caseId` für case-gebundene DITs — Design-Entscheidung offen
- [x] Writerside-Rebuild: CI (`.github/workflows/build-docs.yml`) baut die
  Artefakte bei jedem WriterSide-Push und committet sie zurück — erstes grünes
  Commit-back `1419f92` mit den Topics aus PRs #3/#4 (docs #2 abgedeckt)

## 2026-12-21 — Testinstanz 3035 (TTM-Test, docPouch v2.0.0)

Legacy-Simulationsdokument `Y4tOPBftnt0PJUeb` per
`migrate-legacy-dit-import-strings.mjs` in `fieldMappings` migriert
(Backup `migration-backup-localhost-3035-*.json`) — End-to-End-Nachweis des
Skripts, idempotent verifiziert.

## 2026-12-21 — Audits (read-only, nichts geändert)

- `localhost:3031` SysConsens (1.24.1): 56 Docs, **0 Alt-Dokumente** — sauber
- `localhost:3033` docpouch-dev (1.27.4): 1 Doc (Peer Grading TDD) — sauber
- `localhost:3034` Gartenplaner (1.27.4): 225 Docs (10/x), **0 Alt-Dokumente** — sauber
- `localhost:3030` timeweaver + `localhost:3032` uniweaver: Login blocked
  (Credentials nur bei Projekt-Owner) — Audit ausstehend

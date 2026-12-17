# Contributing to MLIP Hub

Thanks for your interest in contributing to **[MLIP Hub](https://www.mliphub.com)**! The most valuable contributions are **new model entries, corrected links, better descriptions, and new conceptual edges** — all driven by the data in `src/data/landscape.ts`.

This guide walks through the local workflow, the data schema, the coordinate system, and the review bar.

---

## Local development

1. Fork this repo and clone your fork.
2. Install dependencies:

       npm install

3. Run the dev server:

       npm run dev

4. Open `http://localhost:3000` and make your changes.

Before opening a PR, all three of these must pass:

    npm run lint
    npm run check:landscape
    npm run build

The same checks run in CI.

---

## The data schema (`src/data/landscape.ts`)

Everything on the canvas is defined in this one file. There are three shapes:

### `ModelNode` — a card on the canvas

```ts
{
  id: string;                       // unique, lowercase, no spaces (e.g. "mace", "orb_v3")
  type: "node";
  category: "Equivariant" | "Invariant" | "Transformer" | "Descriptor" | "Undisclosed";
  label: string;                    // display name (e.g. "MACE", "Orb-v3")
  year: number;                     // publication year
  author: string;                   // lab / org (e.g. "Cambridge (Csányi group)")
  x: number;                        // canvas x coordinate (top-left of card)
  y: number;                        // canvas y coordinate
  desc: string;                     // 1-2 sentence technical description
  githubUrl?: string;               // canonical code or weights
  hostedUrl?: string;               // official page for hosted-only access
  paperUrl?: string;                // strongly preferred (arXiv > journal > preprint)
  isNew?: boolean;                  // optional: animates the card briefly
  dimmed?: boolean;                 // computed at render-time; don't set manually
}
```

### `GroupNode` — a zone (background band)

```ts
{
  id: string;
  type: "group";
  label: string;                    // zone title
  x: number;                        // top-left
  y: number;
  width: number;
  height: number;
}
```

The layered view has two architecture bands and a separate band for models
whose architecture has not been disclosed.

### Documenting a connection

Keep an edge only when a primary source documents a direct relationship.
For example, the downstream model may use the upstream model's architecture,
checkpoint or predictions. Label the precise dependency. A comparison, shared
training set or shared lab alone is insufficient. Leave a node unconnected if
its lineage is unclear.

```ts
{
  from: "orbmol",
  to: "orbmol_v2",
  label: "Learned electrostatics",
  description: "OrbMol-v2 adds learned atomic charges and long-range electrostatics to OrbMol.",
  edgeConfidence: "verified",
  edgeSource: "https://github.com/orbital-materials/orb-models/blob/main/MODELS.md",
}
```

---

## Adding a model — step by step

1. **Pick a category** (`Equivariant`, `Invariant`, `Transformer`, or `Descriptor`). Use `Undisclosed` when the release does not specify its architecture.
2. **Find an empty slot** on the canvas. See the **Coordinate system** section below.
3. **Add the node object** in the appropriate lane section of `INITIAL_NODES`.
4. **Add documented connections** if the primary sources establish them.
5. **Run the checks:**

       npm run check:landscape
       npm run dev

6. Visit `http://localhost:3000`, verify the card appears, click it, confirm the sidebar links work, and toggle filters.
7. Commit and open a PR.

---

## Coordinate system

The canvas uses absolute positioning. Key constants:

- **Card size:** `CARD_WIDTH = 176`, `CARD_HEIGHT = 72`
- **Zones:**
  - `zone_eq`: `x=50, y=50, width=3070, height=400` (top band)
  - `zone_inv`: `x=50, y=480, width=1620, height=500`
  - `zone_undisclosed`: `x=50, y=1030, width=1200, height=230`

### Current lane layout

| Lane | Purpose | y | Typical x's (column grid) |
|------|---------|---|----------------------------|
| Lane 1a | Equivariant + foundation models (top row of `zone_eq`) | 150 | 100, 380, 660, 950, 1230, 1510 |
| Lane 1b | Equivariant + foundation models (second row) | 320 | same as 1a |
| Lane 2 | Descriptors & industrial workhorses | 550 | 100, 380, 660, 950 |
| Lane 2b | Descriptor mid-row | 650 | 100, 380, 660, 950 |
| Lane 3 | Invariant GNNs | 750 | 100, 380, 660, 950 |
| Lane 3b | Speed-optimized / derived | 900 | 100, 380, 660, 950, 1230 |
| Lane 4 | Undisclosed architecture | 1090 | 110, 390, 670, 950 |

Horizontal spacing is **~280 units** between column centres. Keep it consistent so the layout stays readable.

### Rules

- Cards must not overlap each other. `npm run check:landscape` will fail if they do.
- If all existing slots are full, either:
  - widen `zone_eq`/`zone_inv` (update `width` and add a new column), **or**
  - open an issue first to discuss whether a layout redesign is warranted.
- Don't re-position existing nodes without explaining why — the current placement encodes intentional historical/architectural ordering.

---

## URL & description conventions

- **`githubUrl`** should point at the canonical implementation or weights. For a hosted-only model, supply **`hostedUrl`** instead and include the official release URL in `verifiedSources`. Check the access terms. A missing repository alone does not establish that weights are private.
- **`paperUrl`** is **strongly preferred**, in this order: arXiv > published journal > preprint server > blog post. Avoid marketing pages.
- **Descriptions** must be:
  - 1–2 sentences, ≤ ~280 characters
  - Technical, not promotional ("achieves SOTA on X" ✅; "revolutionary new model" ❌)
  - Specific to what the architecture does, not generic MLIP language
- **`label`** should be the canonical name users will search for. Don't embed version numbers in the label unless the version is the commonly-used identifier (e.g., `"Orb-v3"` ✅, `"MACE v0.3.8"` ❌).

---

## Review bar

MLIP Hub is **open and curator-reviewed**. Published MLIPs with public implementations or documented hosted releases are eligible for review. A curator (currently the Lule Laboratory team) makes the final call based on:

- **Relevance** — does this add a genuinely distinct architecture, training dataset, or use case?
- **Maintained status** — is the code repo archived, or actively maintained?
- **Distinctiveness** — does this belong as its own node, or is it a minor variant better folded into an existing entry's description?

We don't require a citation threshold, but we reserve the right to decline models that aren't yet distinct enough to justify a node on the map. If in doubt, open an **Add a model** issue first to discuss placement before spending time on a PR.

---

## Pull request checklist

When you open a PR the template will ask you to confirm:

- [ ] `npm run lint` passes
- [ ] `npm run check:landscape` passes
- [ ] `npm run build` passes
- [ ] For UI changes: screenshots or a short video (mobile + desktop where relevant)
- [ ] For new models: rationale — why this model deserves its own node, what its lineage is, why this placement

One feature or bugfix per PR when possible. Keep PR descriptions short and specific.

---

## Optional model metadata (ModelMeta)

`ModelNode` also accepts a set of **optional** fields used by the compare
view, permalinks, and the editorial-policy coverage report. New entries are
not required to fill *all* of them, but filling them makes the entry much
more useful.

| Field             | Type                                       | Example                              |
| ----------------- | ------------------------------------------ | ------------------------------------ |
| `coverage`        | `string[]`                                 | `["oxides","organic molecules"]`     |
| `useCases`        | `string[]`                                 | `["MD at scale","reaction sampling"]`|
| `properties`      | `PropertyTag[]`                            | `["energy","forces","stress"]`       |
| `frameworks`      | `FrameworkTag[]`                           | `["ASE","LAMMPS"]`                   |
| `license`         | SPDX id                                    | `"MIT"`, `"Apache-2.0"`              |
| `maintenance`     | `"active"`/`"maintained"`/`"archived"`/`"experimental"` | `"active"` |
| `lastReviewed`    | ISO date (`YYYY-MM-DD`) or `"unknown"`     | `"2026-04-19"`                       |
| `lastUpdated`     | ISO date                                   | `"2026-03-01"`                       |
| `trainingData`    | `string[]`                                 | `["MPTrj","OC20"]`                   |
| `tags`            | `string[]`                                 | `["foundation model","transformer"]` |
| `supportsCharges` | `boolean \| null`                          | `true` (charge-conditioned) / `false` / `null` (unknown) |
| `supportsSpins`   | `boolean \| null`                          | `true` (spin-conditioned) / `false` / `null` (unknown)   |
| `elementsCovered` | `string \| null`                           | `"H, C, N, O, S, F, Cl"`, `"all elements up to Z=94"`, `"—"` |

`npm run check:landscape` enum-validates `maintenance`, `frameworks`,
`properties`; validates date formats; warns on unknown SPDX licenses; warns
when `supportsCharges` / `supportsSpins` / `elementsCovered` are missing
on a model; and prints a per-field metadata coverage report.

### Verification & identity fields (trust metadata)

The catalogue must never present uncertain metadata as ground truth, so every
entry also accepts optional verification/identity fields. **An absent
`verificationStatus` is treated as `needs_review`** — nothing is shown as
verified unless a curator actually checked sources.

| Field | Type | Notes |
| ----- | ---- | ----- |
| `verificationStatus` | `"verified"` / `"partially_verified"` / `"unverified"` / `"needs_review"` | `verified`/`partially_verified` **require** `verifiedSources` (validator-enforced) |
| `verifiedSources` | `string[]` | URLs/DOIs actually checked |
| `lastVerifiedDate` | ISO date or `null` | |
| `verifiedBy` | `"human"` / `"script"` / `"llm_assisted"` / `"unknown"` | `llm_assisted` still needs human sign-off |
| `evidenceNotes` | `string` | What was checked / what's pending |
| `speedEvidence`, `accuracyEvidence`, `datasetEvidence`, `foundationModelEvidence`, `chargeSpinEvidence`, `licenseEvidence` | `string` | Claim-level citations |
| `entityType` | `"architecture"` / `"trained_model"` / `"model_family"` / `"dataset"` / `"benchmark"` | Don't conflate an architecture (MACE) with its pretrained variant (MACE-MP-0) |
| `architectureFamily` | `string` | e.g. `"MACE"`, `"SevenNet"` |
| `trainingScope` | `"single_system"` / `"domain_specific"` / `"multi_domain"` / `"universal_foundation"` / `"unknown"` | Leave unset on architecture entries |
| `isFoundationModel` | `boolean \| "unknown"` | `true` **requires** `foundationModelEvidence` |
| `hasFoundationVariant` | `boolean \| "unknown"` | `true` for foundation entries themselves too |
| `inferenceCost` | `"very_low"`…`"very_high"` / `"unknown"` | Non-`unknown` requires `speedEvidence` or `evidenceNotes` |
| `speedTier` | `"very_fast"`…`"very_slow"` / `"unknown"` | Non-`unknown` requires `speedEvidence` |
| `accuracyTier` | `"low"`…`"state_of_the_art"` / `"unknown"` | Non-`unknown` requires `accuracyEvidence` |
| `benchmarkContext` | `string` | What setting the tiers refer to |

Ground rules: **prefer `"unknown"` over a guess**; never combine cost/speed/
accuracy into one label; `"unknown"` and *absent* are different (`"unknown"` =
reviewed but undetermined, absent = not yet reviewed) and neither ever counts
as `false`.

### Datasets (`src/data/datasets.ts`)

Datasets are normalized in a registry so the same dataset isn't double-counted
under different spellings (`MPTrj` / `MPtrj` / `MPTraj`). Each entry has a stable
`datasetId`, a canonical `name`, the `aliases` seen in the wild, `domain[]`, and
optional `sourceUrl` / `paperUrl` / `license` / `notes` / `verificationStatus`.
Only source-checked datasets carry a `paperUrl` / `license`; the rest are
`needs_review` with **no guessed links**.

- Connect a model to datasets with `trainedDatasets: string[]` on the model,
  using **`datasetId`s** (e.g. `["omol25", "omat24"]`). `check:landscape` fails
  if an id isn't in the registry. Keep this separate from the free-form
  `trainingData` provenance text — do not infer one from the other.
- The explorer lists datasets linked to at least one model. Only list actual
  training uses, including documented research fits. Do not infer links from
  benchmark names. Indicate relabelling, distillation and subsets in the notes.
- Add `levelsOfTheory` for sourced training targets. Each record has a
  `theory`, a primary `source` URL and `datasets` drawn from that model's
  `trainedDatasets`. Use `[]` for a target without a named dataset. Include
  `variant` for the checkpoint or head and `details` for the basis set or
  other qualifications. The combined filters require a matching record.
  For example, `{ theory: "ωB97M-V", datasets: ["omol25"], details: "def2-TZVPD", source: "https://github.com/orbital-materials/orb-models/blob/main/MODELS.md" }`.
- Dataset and theory filters accept comma-separated values in the URL,
  such as `?dataset=omat24,mptrj&theory=PBE%2BU`. Coverage is partial.
- `fineTuningDatasets` / `evaluationDatasets` / `benchmarkDatasets` relationship
  types are **not implemented yet** (Phase 4 did `trainedDatasets` first); add
  them the same way when needed.

### Required-for-new-entries fields

The three capability fields above are **required for new entries** so that
users searching by capability can rely on the result. Pick one of:

- `true` / `false` for booleans when the capability is documented in the
  model's paper or repo
- `null` if the data is genuinely unknown
- For `elementsCovered`, prefer an explicit list (`"H, C, N, O"`) or a
  shorthand (`"89 elements"`, `"all elements up to Z=94"`); use `"—"` only
  if no information is available. Never leave the field as `""`.

---

## Schema stability (data snapshots)

`npm run export:landscape` writes versioned snapshots to
`public/data/landscape-v<version>.json` (and a `-latest.json` + CSV). Once a
snapshot is published, external citers may rely on the field names. Therefore:

- **Additive changes only** (new optional fields): safe.
- **Renames or removals**: bump `SCHEMA_VERSION` in
  [`scripts/export-landscape.ts`](./scripts/export-landscape.ts) and coordinate
  with a major version bump.

---

## Citation metadata: `CITATION.cff` vs `.zenodo.json`

The repo ships both, on purpose:

- **`CITATION.cff`** — read by GitHub's "Cite this repository" widget.
- **`.zenodo.json`** — read by Zenodo. If both are present, Zenodo prioritizes
  `.zenodo.json`.

Treat `.zenodo.json` as the authoritative source for Zenodo metadata and keep
`authors` / `version` / `date-released` in sync across both files for each
tagged release. Add this to the pre-release checklist:

- [ ] `CITATION.cff`: bump `version` + `date-released`; update `authors` if
      the citation author list changed.
- [ ] `.zenodo.json`: mirror `creators` / keywords / related_identifiers.
- [ ] `package.json`: bump `version`.
- [ ] `npm run check:landscape && npm run export:landscape` — confirms
      `public/data/landscape-v<new>.json` is emitted.

---

## Code of conduct

Participation in this project is subject to our [Code of Conduct](./CODE_OF_CONDUCT.md). Contact `support@mliphub.com` to report concerns.

---

Thanks — every contribution makes the MLIP landscape a little easier to navigate for the next person.

import {
  INITIAL_NODES,
  INITIAL_EDGES,
  MAINTENANCE_STATUSES,
  FRAMEWORK_TAGS,
  PROPERTY_TAGS,
  MODEL_META_FIELDS,
  VERIFICATION_STATUS_VALUES,
  VERIFIED_BY_VALUES,
  ENTITY_TYPE_VALUES,
  TRAINING_SCOPE_VALUES,
  INFERENCE_COST_VALUES,
  ACCURACY_TIER_VALUES,
  SPEED_TIER_VALUES,
  EDGE_CONFIDENCE_VALUES,
  effectiveEdgeConfidence,
  type AnyNode,
  type ModelNode,
  type GroupNode,
  type Edge,
  type ModelMeta,
} from "../src/data/landscape";
import { DATASETS, DATASET_BY_ID } from "../src/data/datasets";

const CARD_WIDTH = 176;
const CARD_HEIGHT = 72;
const VALID_CATEGORIES = new Set([
  "Equivariant",
  "Invariant",
  "Transformer",
  "Descriptor",
  "Undisclosed",
]);
const VALID_MAINTENANCE = new Set<string>(MAINTENANCE_STATUSES);
const VALID_FRAMEWORKS = new Set<string>(FRAMEWORK_TAGS);
const VALID_PROPERTIES = new Set<string>(PROPERTY_TAGS);
const VALID_VERIFICATION_STATUS = new Set<string>(VERIFICATION_STATUS_VALUES);
const VALID_VERIFIED_BY = new Set<string>(VERIFIED_BY_VALUES);
const VALID_ENTITY_TYPE = new Set<string>(ENTITY_TYPE_VALUES);
const VALID_TRAINING_SCOPE = new Set<string>(TRAINING_SCOPE_VALUES);
const VALID_INFERENCE_COST = new Set<string>(INFERENCE_COST_VALUES);
const VALID_ACCURACY_TIER = new Set<string>(ACCURACY_TIER_VALUES);
const VALID_SPEED_TIER = new Set<string>(SPEED_TIER_VALUES);
const SPDX_ALLOWLIST = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "GPL-3.0",
  "GPL-3.0-only",
  "GPL-3.0-or-later",
  "LGPL-3.0",
  "MPL-2.0",
  "CC-BY-4.0",
  "CC-BY-SA-4.0",
  "Unlicense",
  "proprietary",
]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MIN_YEAR = 1990;
const MAX_YEAR = new Date().getFullYear() + 1;

type Issue = { kind: string; detail: string };
const issues: Issue[] = [];
const warnings: Issue[] = [];

const push = (kind: string, detail: string) => issues.push({ kind, detail });
const warn = (kind: string, detail: string) => warnings.push({ kind, detail });

// --- 1. Required fields ---
const modelNodes: ModelNode[] = [];
const groupNodes: GroupNode[] = [];

type LooseNode = Partial<ModelNode> & Partial<GroupNode> & { id?: string; type?: string };

for (const rawNode of INITIAL_NODES as AnyNode[]) {
  const node = rawNode as LooseNode;
  if (!node.id || typeof node.id !== "string") {
    push("missing-id", `Node has no id: ${JSON.stringify(rawNode)}`);
    continue;
  }
  if (node.type === "node") {
    const n = rawNode as ModelNode;
    const required: Array<keyof ModelNode> = [
      "id",
      "type",
      "category",
      "label",
      "year",
      "author",
      "x",
      "y",
      "desc",
    ];
    for (const key of required) {
      const v = n[key];
      if (v === undefined || v === null || v === "") {
        push("missing-field", `Model ${n.id} missing required field: ${String(key)}`);
      }
    }
    modelNodes.push(n);
  } else if (node.type === "group") {
    const g = rawNode as GroupNode;
    const required: Array<keyof GroupNode> = [
      "id",
      "type",
      "label",
      "x",
      "y",
      "width",
      "height",
    ];
    for (const key of required) {
      const v = g[key];
      if (v === undefined || v === null || v === "") {
        push("missing-field", `Group ${g.id} missing required field: ${String(key)}`);
      }
    }
    groupNodes.push(g);
  } else {
    push("unknown-type", `Node ${node.id} has unknown type: ${String(node.type)}`);
  }
}

// --- 2. Unique IDs ---
const idCounts = new Map<string, number>();
for (const node of INITIAL_NODES as AnyNode[]) {
  idCounts.set(node.id, (idCounts.get(node.id) ?? 0) + 1);
}
for (const [id, count] of idCounts) {
  if (count > 1) push("duplicate-id", `ID "${id}" used ${count} times`);
}

// --- 3. Category enum ---
for (const n of modelNodes) {
  if (!VALID_CATEGORIES.has(n.category)) {
    push(
      "invalid-category",
      `Model ${n.id} has category "${n.category}" (valid: ${[...VALID_CATEGORIES].join(", ")})`,
    );
  }
}

// --- 4. Edge endpoint resolution + trust metadata ---
const modelIds = new Set(modelNodes.map((n) => n.id));
const seenEdges = new Set<string>();
for (const edge of INITIAL_EDGES as Edge[]) {
  if (!edge.from) push("edge-missing-from", `Edge missing 'from': ${JSON.stringify(edge)}`);
  if (!edge.to) push("edge-missing-to", `Edge missing 'to': ${JSON.stringify(edge)}`);
  if (edge.from && !modelIds.has(edge.from)) {
    push("edge-dangling", `Edge ${edge.from} -> ${edge.to}: 'from' does not resolve to a ModelNode`);
  }
  if (edge.to && !modelIds.has(edge.to)) {
    push("edge-dangling", `Edge ${edge.from} -> ${edge.to}: 'to' does not resolve to a ModelNode`);
  }
  const key = `${edge.from} -> ${edge.to}`;
  if (edge.from === edge.to || seenEdges.has(key)) {
    push("invalid-edge", `Self-link or duplicate edge: ${key}`);
  }
  seenEdges.add(key);
  if (edge.edgeConfidence !== "verified" || !edge.edgeSource || !validHttpsUrl(edge.edgeSource)
      || !edge.description?.trim() || edge.dashed) {
    push("unsupported-edge", `Edge ${key} requires a verified, cited explanation and solid line`);
  }
}

// --- 5. Card non-overlap ---
const rectsOverlap = (
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
) => {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
};

for (let i = 0; i < modelNodes.length; i++) {
  for (let j = i + 1; j < modelNodes.length; j++) {
    const a = modelNodes[i];
    const b = modelNodes[j];
    if (
      rectsOverlap(
        { x: a.x, y: a.y, w: CARD_WIDTH, h: CARD_HEIGHT },
        { x: b.x, y: b.y, w: CARD_WIDTH, h: CARD_HEIGHT },
      )
    ) {
      push(
        "overlap",
        `Cards overlap: ${a.id} (${a.x},${a.y}) vs ${b.id} (${b.x},${b.y})`,
      );
    }
  }
}

// --- 6. URL syntax ---
function validHttpsUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

for (const n of modelNodes) {
  if (n.hostedUrl !== undefined && (!validHttpsUrl(n.hostedUrl) ||
      !n.verifiedSources?.includes(n.hostedUrl) || n.githubUrl)) {
    push("invalid-hosted", `Model ${n.id} must cite its hosted-only release and omit a public repository`);
  }
  if (new Set(n.trainedDatasets).size !== (n.trainedDatasets?.length ?? 0)) {
    push("duplicate-dataset", `Duplicate training dataset for ${n.id}`);
  }
  for (const level of n.levelsOfTheory ?? []) {
    if (!level.theory?.trim() || level.theory.includes(",") || !validHttpsUrl(level.source) ||
        !Array.isArray(level.datasets) || level.datasets.some((id) => !n.trainedDatasets?.includes(id))) {
      push("invalid-theory", `Model ${n.id} has an invalid theory, source, or training dataset link`);
    }
  }
  if (n.githubUrl && !validHttpsUrl(n.githubUrl)) {
    push("bad-url", `Model ${n.id} githubUrl is not a valid URL: ${n.githubUrl}`);
  }
  if (n.paperUrl && !validHttpsUrl(n.paperUrl)) {
    push("bad-url", `Model ${n.id} paperUrl is not a valid URL: ${n.paperUrl}`);
  }
}

// --- 7. Year sanity ---
for (const n of modelNodes) {
  if (typeof n.year !== "number" || n.year < MIN_YEAR || n.year > MAX_YEAR) {
    push(
      "bad-year",
      `Model ${n.id} has year ${n.year} (expected ${MIN_YEAR}-${MAX_YEAR})`,
    );
  }
}

// --- 8. Optional ModelMeta enums, dates, license ---
for (const n of modelNodes) {
  if (n.maintenance !== undefined && !VALID_MAINTENANCE.has(n.maintenance)) {
    push(
      "invalid-maintenance",
      `Model ${n.id} has maintenance "${n.maintenance}" (valid: ${[...VALID_MAINTENANCE].join(", ")})`,
    );
  }
  // Verification metadata is optional; only validate when present so existing
  // (un-curated) entries are never flagged just for lacking a status.
  if (
    n.verificationStatus !== undefined &&
    !VALID_VERIFICATION_STATUS.has(n.verificationStatus)
  ) {
    push(
      "invalid-verificationStatus",
      `Model ${n.id} has verificationStatus "${n.verificationStatus}" (valid: ${[...VALID_VERIFICATION_STATUS].join(", ")})`,
    );
  }
  if (n.verifiedBy !== undefined && !VALID_VERIFIED_BY.has(n.verifiedBy)) {
    push(
      "invalid-verifiedBy",
      `Model ${n.id} has verifiedBy "${n.verifiedBy}" (valid: ${[...VALID_VERIFIED_BY].join(", ")})`,
    );
  }
  if (
    n.lastVerifiedDate !== undefined &&
    n.lastVerifiedDate !== null &&
    !ISO_DATE_RE.test(n.lastVerifiedDate)
  ) {
    push(
      "bad-date",
      `Model ${n.id} lastVerifiedDate "${n.lastVerifiedDate}" is not YYYY-MM-DD (or null)`,
    );
  }
  // A model marked verified/partially_verified must cite at least one source —
  // this enforces the core rule that nothing is "verified" without evidence.
  if (
    (n.verificationStatus === "verified" ||
      n.verificationStatus === "partially_verified") &&
    (!n.verifiedSources || n.verifiedSources.length === 0)
  ) {
    push(
      "verified-without-source",
      `Model ${n.id} is "${n.verificationStatus}" but has no verifiedSources`,
    );
  }

  // --- Identity & capability axes (Phase 2) ---
  if (n.entityType !== undefined && !VALID_ENTITY_TYPE.has(n.entityType)) {
    push(
      "invalid-entityType",
      `Model ${n.id} has entityType "${n.entityType}" (valid: ${[...VALID_ENTITY_TYPE].join(", ")})`,
    );
  }
  if (
    n.trainingScope !== undefined &&
    !VALID_TRAINING_SCOPE.has(n.trainingScope)
  ) {
    push(
      "invalid-trainingScope",
      `Model ${n.id} has trainingScope "${n.trainingScope}" (valid: ${[...VALID_TRAINING_SCOPE].join(", ")})`,
    );
  }
  if (
    n.inferenceCost !== undefined &&
    !VALID_INFERENCE_COST.has(n.inferenceCost)
  ) {
    push(
      "invalid-inferenceCost",
      `Model ${n.id} has inferenceCost "${n.inferenceCost}" (valid: ${[...VALID_INFERENCE_COST].join(", ")})`,
    );
  }
  if (n.speedTier !== undefined && !VALID_SPEED_TIER.has(n.speedTier)) {
    push(
      "invalid-speedTier",
      `Model ${n.id} has speedTier "${n.speedTier}" (valid: ${[...VALID_SPEED_TIER].join(", ")})`,
    );
  }
  if (
    n.accuracyTier !== undefined &&
    !VALID_ACCURACY_TIER.has(n.accuracyTier)
  ) {
    push(
      "invalid-accuracyTier",
      `Model ${n.id} has accuracyTier "${n.accuracyTier}" (valid: ${[...VALID_ACCURACY_TIER].join(", ")})`,
    );
  }
  for (const field of [
    "isFoundationModel",
    "hasFoundationVariant",
    "hasDenoisingPretraining",
    "hasMultipleHeads",
    "hasMultipleExperts",
    "hasUncertaintyEstimates",
  ] as const) {
    const v = n[field];
    if (v !== undefined && typeof v !== "boolean" && v !== "unknown") {
      push(
        `invalid-${field}`,
        `Model ${n.id} ${field} must be boolean or "unknown" (got: ${JSON.stringify(v)})`,
      );
    }
  }
  if (n.trainedDatasets !== undefined) {
    if (
      !Array.isArray(n.trainedDatasets) ||
      n.trainedDatasets.some((d) => typeof d !== "string" || d.trim() === "")
    ) {
      push(
        "invalid-trainedDatasets",
        `Model ${n.id} trainedDatasets must be an array of non-empty strings`,
      );
    } else {
      for (const id of n.trainedDatasets) {
        if (!DATASET_BY_ID.has(id)) {
          push(
            "unknown-dataset-id",
            `Model ${n.id} trainedDatasets references "${id}" which is not a datasetId in the registry (src/data/datasets.ts)`,
          );
        }
      }
    }
  }

  // --- No-silent-claims rules: a non-"unknown" tier needs evidence ---
  if (n.speedTier !== undefined && n.speedTier !== "unknown" && !n.speedEvidence) {
    push(
      "tier-without-evidence",
      `Model ${n.id} sets speedTier "${n.speedTier}" without speedEvidence`,
    );
  }
  if (
    n.accuracyTier !== undefined &&
    n.accuracyTier !== "unknown" &&
    !n.accuracyEvidence
  ) {
    push(
      "tier-without-evidence",
      `Model ${n.id} sets accuracyTier "${n.accuracyTier}" without accuracyEvidence`,
    );
  }
  if (
    n.inferenceCost !== undefined &&
    n.inferenceCost !== "unknown" &&
    !n.speedEvidence &&
    !n.evidenceNotes
  ) {
    push(
      "tier-without-evidence",
      `Model ${n.id} sets inferenceCost "${n.inferenceCost}" without speedEvidence or evidenceNotes`,
    );
  }
  if (n.isFoundationModel === true && !n.foundationModelEvidence) {
    push(
      "foundation-without-evidence",
      `Model ${n.id} sets isFoundationModel: true without foundationModelEvidence`,
    );
  }
  // An architecture entry cannot itself be a foundation model — that is the
  // exact architecture/trained-model conflation this schema exists to prevent.
  if (n.entityType === "architecture" && n.isFoundationModel === true) {
    push(
      "architecture-foundation-conflation",
      `Model ${n.id} is entityType "architecture" but isFoundationModel: true — foundation status belongs on the trained-model entry`,
    );
  }
  if (n.entityType === "architecture" && n.trainingData && n.trainingData.length > 0) {
    warn(
      "architecture-with-trainingData",
      `Model ${n.id} is entityType "architecture" but lists trainingData — training sets normally belong on trained-model entries`,
    );
  }
  if (
    n.hasFoundationVariant === true &&
    !n.foundationModelEvidence &&
    !n.evidenceNotes
  ) {
    warn(
      "foundation-variant-without-evidence",
      `Model ${n.id} sets hasFoundationVariant: true without foundationModelEvidence or evidenceNotes`,
    );
  }
  if (
    n.trainingScope === "universal_foundation" &&
    !n.foundationModelEvidence &&
    !n.datasetEvidence &&
    !n.evidenceNotes
  ) {
    warn(
      "scope-without-evidence",
      `Model ${n.id} sets trainingScope "universal_foundation" without any evidence field`,
    );
  }
  if (n.frameworks) {
    for (const f of n.frameworks) {
      if (!VALID_FRAMEWORKS.has(f)) {
        push(
          "invalid-framework",
          `Model ${n.id} has framework "${f}" (valid: ${[...VALID_FRAMEWORKS].join(", ")})`,
        );
      }
    }
  }
  if (n.properties) {
    for (const p of n.properties) {
      if (!VALID_PROPERTIES.has(p)) {
        push(
          "invalid-property",
          `Model ${n.id} has property "${p}" (valid: ${[...VALID_PROPERTIES].join(", ")})`,
        );
      }
    }
  }
  if (n.lastReviewed !== undefined) {
    if (n.lastReviewed !== "unknown" && !ISO_DATE_RE.test(n.lastReviewed)) {
      push(
        "bad-date",
        `Model ${n.id} lastReviewed "${n.lastReviewed}" is not YYYY-MM-DD (or "unknown")`,
      );
    }
  }
  if (n.lastUpdated !== undefined && !ISO_DATE_RE.test(n.lastUpdated)) {
    push(
      "bad-date",
      `Model ${n.id} lastUpdated "${n.lastUpdated}" is not YYYY-MM-DD`,
    );
  }
  if (n.license !== undefined && !SPDX_ALLOWLIST.has(n.license)) {
    warn(
      "unknown-license",
      `Model ${n.id} license "${n.license}" is not in the SPDX allowlist (still accepted)`,
    );
  }
  if (
    n.supportsCharges !== undefined &&
    n.supportsCharges !== null &&
    typeof n.supportsCharges !== "boolean"
  ) {
    push(
      "invalid-supportsCharges",
      `Model ${n.id} supportsCharges must be boolean or null (got: ${typeof n.supportsCharges})`,
    );
  }
  if (
    n.supportsSpins !== undefined &&
    n.supportsSpins !== null &&
    typeof n.supportsSpins !== "boolean"
  ) {
    push(
      "invalid-supportsSpins",
      `Model ${n.id} supportsSpins must be boolean or null (got: ${typeof n.supportsSpins})`,
    );
  }
  if (
    n.elementsCovered !== undefined &&
    n.elementsCovered !== null &&
    typeof n.elementsCovered !== "string"
  ) {
    push(
      "invalid-elementsCovered",
      `Model ${n.id} elementsCovered must be a string, null, or "—" (got: ${typeof n.elementsCovered})`,
    );
  }
  if (typeof n.elementsCovered === "string" && n.elementsCovered.trim() === "") {
    push(
      "invalid-elementsCovered",
      `Model ${n.id} elementsCovered is empty — use "—" to mark unknown explicitly`,
    );
  }
  const missingChargeSpin = (
    ["supportsCharges", "supportsSpins", "elementsCovered"] as const
  ).filter((field) => n[field] === undefined);
  if (missingChargeSpin.length > 0) {
    warn(
      "missing-charge-spin-elements",
      `Model ${n.id} is missing ${missingChargeSpin.join(", ")}; new entries should set this (use null or "—" if unknown)`,
    );
  }
}

// --- 8b. Dataset registry integrity ---
const datasetIdCounts = new Map<string, number>();
for (const d of DATASETS) {
  datasetIdCounts.set(d.datasetId, (datasetIdCounts.get(d.datasetId) ?? 0) + 1);
  if (!d.datasetId || !/^[a-z0-9_]+$/.test(d.datasetId)) {
    push(
      "dataset-bad-id",
      `Dataset id "${d.datasetId}" must be lowercase alphanumeric/underscore`,
    );
  }
  if (!d.name || !Array.isArray(d.aliases) || d.aliases.length === 0) {
    push(
      "dataset-missing-field",
      `Dataset ${d.datasetId} must have a name and at least one alias`,
    );
  }
  if (
    d.verificationStatus !== undefined &&
    !VALID_VERIFICATION_STATUS.has(d.verificationStatus)
  ) {
    push(
      "dataset-bad-status",
      `Dataset ${d.datasetId} has invalid verificationStatus "${d.verificationStatus}"`,
    );
  }
  // A dataset can only be "verified"/"partially_verified" with a real source.
  if (
    (d.verificationStatus === "verified" ||
      d.verificationStatus === "partially_verified") &&
    !d.paperUrl &&
    !d.sourceUrl
  ) {
    push(
      "dataset-verified-without-source",
      `Dataset ${d.datasetId} is "${d.verificationStatus}" but has no paperUrl/sourceUrl`,
    );
  }
}
for (const [id, count] of datasetIdCounts) {
  if (count > 1)
    push("dataset-duplicate-id", `Dataset id "${id}" used ${count} times`);
}

// --- 9. Metadata coverage report (non-blocking) ---
const coverage: Record<string, number> = {};
for (const field of MODEL_META_FIELDS) coverage[field] = 0;
for (const n of modelNodes) {
  for (const field of MODEL_META_FIELDS) {
    const v = (n as ModelMeta)[field];
    const present = Array.isArray(v) ? v.length > 0 : v !== undefined && v !== "";
    if (present) coverage[field] += 1;
  }
}

// --- Report ---
const modelCount = modelNodes.length;
const groupCount = groupNodes.length;
const edgeCount = (INITIAL_EDGES as Edge[]).length;
const edgeConfidenceCounts = new Map<string, number>();
for (const edge of INITIAL_EDGES as Edge[]) {
  const c = effectiveEdgeConfidence(edge);
  edgeConfidenceCounts.set(c, (edgeConfidenceCounts.get(c) ?? 0) + 1);
}
const edgeConfidenceSummary = EDGE_CONFIDENCE_VALUES.map(
  (c) => `${edgeConfidenceCounts.get(c) ?? 0} ${c}`,
).join(", ");

const coverageLines = MODEL_META_FIELDS.map((field) => {
  const n = coverage[field];
  const pct = modelCount === 0 ? 0 : Math.round((n / modelCount) * 100);
  return `    ${field.padEnd(24)} ${String(n).padStart(3)}/${modelCount}  ${String(pct).padStart(3)}%`;
}).join("\n");

const printSummary = () => {
  console.log(
    `landscape check: ${modelCount} models, ${groupCount} zones, ${edgeCount} edges (${edgeConfidenceSummary})`,
  );
  console.log(`\n  metadata coverage (optional ModelMeta fields):`);
  console.log(coverageLines);
  if (warnings.length > 0) {
    console.log(`\n  warnings (${warnings.length}):`);
    for (const w of warnings) console.log(`    - [${w.kind}] ${w.detail}`);
  }
};

if (issues.length === 0) {
  printSummary();
  console.log(`\nlandscape check: OK`);
  process.exit(0);
}
printSummary();

const grouped = new Map<string, string[]>();
for (const { kind, detail } of issues) {
  const arr = grouped.get(kind) ?? [];
  arr.push(detail);
  grouped.set(kind, arr);
}

console.error(
  `landscape check: FAILED — ${issues.length} issue(s) across ${grouped.size} categor${grouped.size === 1 ? "y" : "ies"}`,
);
for (const [kind, details] of grouped) {
  console.error(`\n  [${kind}] (${details.length})`);
  for (const d of details) console.error(`    - ${d}`);
}
process.exit(1);

import assert from "node:assert/strict";
import { INITIAL_NODES, type ModelNode } from "../src/data/landscape";
import { getDataset } from "../src/data/datasets";
import { matchesTraining, trainingOptions, trainingSearch } from "../src/data/training";

const models = INITIAL_NODES.filter((n): n is ModelNode => n.type === "node");
const model = (id: string) => {
  const entry = models.find((n) => n.id === id);
  if (!entry) throw new Error(`No model named ${id}`);
  return entry;
};
const matches = (id: string, datasets: string[], theories: string[]) =>
  matchesTraining(model(id), new Set(datasets), new Set(theories));

// UMA routes tasks through experts with one shared prediction head.
assert.equal(model("uma").hasMultipleHeads, false);
assert.equal(model("uma").hasMultipleExperts, true);
assert.ok(matches("uma", ["omol25"], ["ωB97M-V"]));
assert.ok(matches("uma", ["omat24"], ["PBE"]));
assert.ok(!matches("uma", ["omol25"], ["PBE"]));

// Family-level matches must be attributable to the same training record.
assert.ok(matches("hyff", ["omol25"], ["ωB97M-V"]));
assert.ok(matches("hyff", ["omat24"], ["PBE"]));
assert.ok(!matches("hyff", ["omol25"], ["PBE"]));
assert.ok(!matches("hyff", ["omat24"], ["ωB97M-V"]));
assert.ok(matches("hyff", ["qm9", "mptrj"], ["PBE+U", "CCSD(T)"]));
assert.ok(matches("orbmol_v4", ["omol25"], []));
assert.ok(matches("orbmol_v4", [], ["CCSD(T)"]));
assert.ok(!matches("orbmol_v4", ["omol25"], ["CCSD(T)"]));
const unknown = { ...model("hyff"), trainedDatasets: undefined, levelsOfTheory: undefined };
assert.ok(matchesTraining(unknown, new Set(), new Set()));
assert.ok(!matchesTraining(unknown, new Set(), new Set(["CCSD(T)"])));
assert.ok(model("orb_v4").hostedUrl);
assert.ok(!model("hyff").hostedUrl);
assert.ok(trainingSearch(model("orb_v4")).some((s) => s.includes("r2SCAN")));
const options = trainingOptions(models);
for (const id of options.datasets) {
  assert.ok(getDataset(id), id);
  assert.ok(models.some((m) => matches(m.id, [id], [])), id);
}
for (const theory of options.theories) {
  assert.ok(models.some((m) => matches(m.id, [], [theory])), theory);
}
console.log(`Training filters OK (${options.datasets.length} datasets, ${options.theories.length} theories)`);

import { getDataset } from "./datasets";
import type { ModelNode, TrainingLevel } from "./landscape";

export function datasetLabel(id: string): string {
  return getDataset(id)?.name.split(" (")[0] ?? id;
}

export function datasetList(model: ModelNode): string {
  return model.trainedDatasets?.map(datasetLabel).join(", ") || model.trainingData?.join(", ") || "—";
}

export function levelLabel(level: TrainingLevel): string {
  return [
    level.theory,
    level.details,
    level.variant,
    level.datasets.map(datasetLabel).join(", "),
  ].filter(Boolean).join(" · ");
}

export function theoryList(model: ModelNode): string {
  return model.levelsOfTheory?.map(levelLabel).join("; ") || "—";
}

// Same-axis selections are alternatives. A dataset and a theory must belong
// to the same training record, even when a family spans multiple checkpoints.
export function matchesTraining(
  model: ModelNode,
  datasets: ReadonlySet<string>,
  theories: ReadonlySet<string>,
): boolean {
  const matchesDataset = (ids: string[] = []) =>
    !datasets.size || ids.some((id) => datasets.has(id));
  if (!theories.size) return matchesDataset(model.trainedDatasets);
  return model.levelsOfTheory?.some(
    (level) => theories.has(level.theory) && matchesDataset(level.datasets),
  ) ?? false;
}

export function trainingOptions(models: ModelNode[]) {
  // Show frequently linked options first and keep ties deterministic.
  const byUsage = (ids: string[]) => {
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    return Array.from(counts.keys()).sort((a, b) =>
      counts.get(b)! - counts.get(a)! || (a < b ? -1 : a > b ? 1 : 0),
    );
  };
  return {
    datasets: byUsage(models.flatMap((m) => m.trainedDatasets ?? [])),
    theories: byUsage(models.flatMap((m) => [...new Set(m.levelsOfTheory?.map((l) => l.theory))])),
  };
}

export function trainingSearch(model: ModelNode): string[] {
  const terms = [
    ...(model.trainedDatasets ?? []).flatMap((id) => {
      const d = getDataset(id);
      return d ? [id, d.name, ...d.aliases] : [id];
    }),
    ...(model.trainingData ?? []),
    ...(model.levelsOfTheory ?? []).map(levelLabel),
    ...(model.hostedUrl ? ["hosted"] : []),
  ];
  return terms.concat(terms.map((t) => t.replace(/ω/g, "w").replace(/²/g, "2")));
}

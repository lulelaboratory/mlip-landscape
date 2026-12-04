import type { Metadata } from "next";
import { INITIAL_NODES, type ModelNode } from "@/data/landscape";
import { CITATIONS, CITATIONS_SNAPSHOT_DATE } from "@/data/citations";
import StatsView, { type StatsModel } from "./StatsView";

export const metadata: Metadata = {
  title: "Statistics",
  description:
    "Statistics on the machine-learning interatomic potentials catalogued in MLIP Hub: models per year, breakdown by model type, and the most-cited MLIP papers.",
  alternates: { canonical: "/stats" },
};

export default function StatsPage() {
  // Pass the client only the fields the charts need, not the full catalogue.
  const models: StatsModel[] = INITIAL_NODES.filter(
    (n): n is ModelNode => n.type === "node",
  ).map((m) => ({
    id: m.id,
    label: m.label,
    year: m.year,
    category: m.category,
    paperUrl: m.paperUrl ?? null,
    equivariance: m.equivariance ?? null,
    entityType: m.entityType ?? null,
    trainingScope: m.trainingScope ?? null,
    citations: CITATIONS[m.id]
      ? { count: CITATIONS[m.id].count, openAlexId: CITATIONS[m.id].openAlexId }
      : null,
  }));

  return (
    <section
      className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-12 overflow-y-auto"
      aria-labelledby="stats-heading"
    >
      <header className="mb-6">
        <h1
          id="stats-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100"
        >
          Statistics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          A quantitative view of the {models.length} machine-learning
          interatomic potentials in the catalogue. Figures describe what MLIP
          Hub covers, not the whole field.
        </p>
      </header>
      <StatsView models={models} citationsDate={CITATIONS_SNAPSHOT_DATE} />
    </section>
  );
}

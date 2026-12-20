import type { Metadata } from "next";
import Link from "next/link";
import { INITIAL_NODES, type ModelNode } from "@/data/landscape";
import ModelsTable from "./ModelsTable";

const title = "MLIP directory – Machine learning interatomic potentials";
const description =
  "Find machine learning interatomic potentials by element, training dataset or architecture. Explore model profiles, papers, code and alternatives for your simulation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/models", types: { "text/markdown": "/models.md" } },
  openGraph: { type: "website", url: "/models", siteName: "MLIP Hub", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function ModelsPage() {
  const models = INITIAL_NODES.filter(
    (n): n is ModelNode => n.type === "node",
  );
  return (
    <section
      className="mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:py-12 overflow-y-auto"
      aria-labelledby="models-table-heading"
    >
      <header className="mb-4 md:mb-6">
        <h1
          id="models-table-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100"
        >
          MLIP directory
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Browse {models.length} machine learning interatomic potentials and related architectures.
          Open a profile for papers, code and related models, or select up to four to compare.{" "}
          <Link href="/learn#compare" className="font-medium text-blue-700 hover:underline dark:text-blue-300">
            How to choose an MLIP
          </Link>{" · "}
          <Link href="/alternatives" className="font-medium text-blue-700 hover:underline dark:text-blue-300">
            Find alternatives by task
          </Link>
        </p>
      </header>
      <ModelsTable models={models} />
    </section>
  );
}

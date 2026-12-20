import type { Metadata } from "next";
import Link from "next/link";
import { INITIAL_NODES, type ModelNode } from "@/data/landscape";
import CompareView from "./CompareView";

const title = "Compare MLIPs and machine learning force fields";
const description =
  "Compare up to four interatomic potentials side by side. Check training data, element coverage, predicted properties and licensing, then export a CSV.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/compare" },
  openGraph: { type: "website", url: "/compare", siteName: "MLIP Hub", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function ComparePage() {
  const models = INITIAL_NODES.filter(
    (n): n is ModelNode => n.type === "node",
  );
  return (
    <section
      className="mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 pt-4 pb-20 md:py-12 overflow-y-auto"
      aria-labelledby="compare-heading"
    >
      <header className="mb-4 md:mb-6">
        <h1
          id="compare-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100"
        >
          Compare machine learning interatomic potentials
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Check training data, element coverage and licenses for up to four MLIPs.
          Copy the page link to share your comparison or download it as a CSV.{" "}
          <Link href="/alternatives" className="font-medium text-blue-700 hover:underline dark:text-blue-300">
            Which MLIP alternatives fit my system?
          </Link>
        </p>
      </header>
      <CompareView allModels={models} />
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, GitCompareArrows } from "lucide-react";
import { comparisons, guideIntro, guideTitle } from "@/data/alternatives";

const title = "MLIP alternatives to MACE, CHGNet and ANI models";
const description =
  "Compare nine machine learning interatomic potentials and architectures for training a force field, relaxing a crystal or ranking molecular conformers.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/alternatives", types: { "text/markdown": "/alternatives.md" } },
  openGraph: { type: "article", title, description, siteName: "MLIP Hub", url: "/alternatives" },
  twitter: { card: "summary_large_image", title, description },
};

const link = "text-blue-700 dark:text-blue-300 font-medium underline-offset-4 hover:underline";
const muted = "text-slate-600 dark:text-slate-300";

export default function AlternativesPage() {
  return (
    <article className="min-h-0 overflow-y-auto [overflow-wrap:anywhere]">
      <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pt-12">
        <header>
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
            MLIP Hub · Model selection
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight leading-tight md:text-4xl">
            {guideTitle}
          </h1>
          <p className={`mt-4 max-w-3xl leading-relaxed ${muted}`}>{guideIntro}</p>
          <nav aria-label="Find alternatives by task" className="mt-6 flex flex-wrap gap-2">
            {comparisons.map(({ task, anchor }) => (
              <a
                key={anchor}
                href={`#${anchor}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium hover:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
              >
                {task} <ArrowDown size={15} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </header>

        {comparisons.map(({ anchor, task, question, answer, options, check, compareHref }) => (
          <section key={anchor} id={anchor} aria-labelledby={`${anchor}-heading`}
            className="mt-10 scroll-mt-5 border-t border-slate-200 pt-7 dark:border-slate-800">
            <h2 id={`${anchor}-heading`} className="text-xl font-bold tracking-tight sm:text-2xl">
              {question}
            </h2>
            <p className={`mt-3 max-w-3xl leading-relaxed ${muted}`}>{answer}</p>
            <dl className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {options.map(({ id, label, href, distinction, source }) => (
                <div key={id} className="grid items-baseline gap-1 px-4 py-4 sm:grid-cols-[8rem_1fr] sm:gap-3 sm:px-5">
                  <dt>
                    <Link className={`${link} font-semibold`} href={href} prefetch={false}>{label}</Link>
                  </dt>
                  <dd className="grid gap-2 text-sm leading-relaxed sm:grid-cols-[1fr_auto] sm:gap-5">
                    <p>{distinction}</p>
                    <a className={`${link} inline-flex items-center gap-1 self-start`} href={source}
                      aria-label={`Primary source for ${label}`}>
                      Source <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div className="max-w-2xl border-l-2 border-blue-400 pl-4 text-sm leading-relaxed">
                <h3 className="font-semibold">What to test</h3>
                <p className={muted}>{check}</p>
              </div>
              <Link href={compareHref} prefetch={false} aria-label={`${task} — compare ${options.map((o) => o.label).join(", ")}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800">
                <GitCompareArrows size={16} aria-hidden="true" /> Compare all three
              </Link>
            </div>
          </section>
        ))}

        <footer className={`mt-10 border-t border-slate-200 pt-6 text-sm leading-relaxed dark:border-slate-800 ${muted}`}>
          <p>
            These examples illustrate selection criteria. For other systems, browse the{" "}
            <Link href="/models" className={link}>MLIP directory</Link> and use the{" "}
            <Link href="/learn#compare" className={link}>selection checklist</Link>.
          </p>
          <p className="mt-2">
            <Link href="/policy" className={link}>Editorial policy</Link> ·{" "}
            <Link href="/cite" className={link}>How to cite MLIP Hub</Link> ·{" "}
            <a href="/alternatives.md" className={link}>Markdown version</a>
          </p>
        </footer>
      </div>
    </article>
  );
}

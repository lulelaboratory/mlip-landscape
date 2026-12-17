"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import type { Category } from "@/data/landscape";

export type StatsModel = {
  id: string;
  label: string;
  year: number;
  category: Category;
  paperUrl: string | null;
  equivariance: string | null;
  entityType: string | null;
  trainingScope: string | null;
  citations: { count: number; openAlexId: string } | null;
};

// Same hues as the category badges on the map, stepped so that adjacent
// stacked segments stay distinguishable under colour-vision deficiency
// (checked with the dataviz palette validator in light and dark mode).
// Order = stacking order, bottom to top.
const CATEGORIES: readonly Category[] = [
  "Equivariant",
  "Invariant",
  "Transformer",
  "Descriptor",
  "Undisclosed",
];
const CAT_BG: Record<Category, string> = {
  Equivariant: "bg-red-400 dark:bg-red-500",
  Invariant: "bg-blue-500",
  Transformer: "bg-green-700 dark:bg-green-600",
  Descriptor: "bg-orange-400 dark:bg-orange-600",
  Undisclosed: "bg-zinc-500 dark:bg-zinc-400",
};

const fmt = (n: number) => n.toLocaleString("en-US");

// Round an axis maximum up to 1/2/5 x 10^k and return evenly spaced ticks.
function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / target;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? pow * 10;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  return ticks;
}

function Card({
  title,
  subtitle,
  controls,
  children,
  id,
}: {
  title: string;
  subtitle?: ReactNode;
  controls?: ReactNode;
  children: ReactNode;
  id: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-5">
        <div>
          <h2 id={id} className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {controls}
      </div>
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex shrink-0 flex-wrap rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs font-medium"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`px-2.5 py-1 rounded-md transition ${
            value === o.value
              ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CategoryLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
      {CATEGORIES.map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <span className={`inline-block w-3 h-3 rounded-sm ${CAT_BG[c]}`} aria-hidden />
          {c}
        </li>
      ))}
    </ul>
  );
}

function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
        {value}
      </div>
      {sub && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Models per year                                                  */
/* ------------------------------------------------------------------ */

type YearRow = { year: number; byCat: Record<Category, number>; total: number };

function ModelsPerYear({ models, currentYear }: { models: StatsModel[]; currentYear: number }) {
  const [mode, setMode] = useState<"annual" | "cumulative">("annual");
  const [hover, setHover] = useState<number | null>(null);

  const rows: YearRow[] = useMemo(() => {
    const years = models.map((m) => m.year);
    const min = Math.min(...years);
    const max = Math.max(...years);
    const out: YearRow[] = [];
    const running = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    for (let y = min; y <= max; y++) {
      const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
      for (const m of models) if (m.year === y) byCat[m.category] += 1;
      if (mode === "cumulative") {
        for (const c of CATEGORIES) {
          running[c] += byCat[c];
          byCat[c] = running[c];
        }
      }
      out.push({ year: y, byCat, total: CATEGORIES.reduce((s, c) => s + byCat[c], 0) });
    }
    return out;
  }, [models, mode]);

  const ticks = niceTicks(Math.max(...rows.map((r) => r.total)));
  const top = ticks[ticks.length - 1];
  const n = rows.length;

  return (
    <Card
      id="per-year-heading"
      title="Models per year"
      subtitle={
        <>
          By the year recorded for each model&apos;s first paper or release.{" "}
          {rows[n - 1]?.year === currentYear && <>{currentYear} is year-to-date.</>}
        </>
      }
      controls={
        <Segmented
          label="Count mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "annual", label: "New per year" },
            { value: "cumulative", label: "Cumulative" },
          ]}
        />
      }
    >
      <div className="mb-3">
        <CategoryLegend />
      </div>
      <div className="flex">
        {/* y-axis labels */}
        <div className="relative w-9 shrink-0 h-64 text-[0.6875rem] text-slate-500 dark:text-slate-400 tabular-nums">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-2 translate-y-1/2 leading-none"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {fmt(t)}
            </span>
          ))}
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative h-64" onMouseLeave={() => setHover(null)}>
            {/* gridlines */}
            {ticks.map((t) => (
              <div
                key={t}
                aria-hidden
                className={`absolute left-0 right-0 border-t ${
                  t === 0
                    ? "border-slate-300 dark:border-slate-600"
                    : "border-slate-100 dark:border-slate-800"
                }`}
                style={{ bottom: `${(t / top) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-stretch gap-[2px] sm:gap-1">
              {rows.map((r, i) => {
                const pct = (r.total / top) * 100;
                const active = hover === r.year;
                const align =
                  i < n * 0.25 ? "left-0" : i > n * 0.75 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <div
                    key={r.year}
                    tabIndex={0}
                    role="img"
                    aria-label={`${r.year}: ${r.total} models${
                      r.total
                        ? " (" +
                          CATEGORIES.filter((c) => r.byCat[c])
                            .map((c) => `${r.byCat[c]} ${c}`)
                            .join(", ") +
                          ")"
                        : ""
                    }`}
                    onMouseEnter={() => setHover(r.year)}
                    onFocus={() => setHover(r.year)}
                    onBlur={() => setHover(null)}
                    className={`relative flex-1 min-w-0 flex flex-col justify-end outline-none rounded-t focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      active ? "bg-slate-100/80 dark:bg-slate-800/60" : ""
                    }`}
                  >
                    {r.total > 0 && (
                      <div
                        className="mx-[12%] flex flex-col gap-[2px] overflow-hidden rounded-t-[4px]"
                        style={{ height: `${pct}%` }}
                      >
                        {[...CATEGORIES].reverse().map((c) =>
                          r.byCat[c] ? (
                            <div
                              key={c}
                              className={`${CAT_BG[c]} min-h-[2px]`}
                              style={{ flexGrow: r.byCat[c], flexBasis: 0 }}
                            />
                          ) : null,
                        )}
                      </div>
                    )}
                    {active && (
                      <div
                        role="tooltip"
                        className={`pointer-events-none absolute z-10 ${align} w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs shadow-lg`}
                        style={{ bottom: `calc(${Math.min(pct, 70)}% + 8px)` }}
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                          {r.year}
                          {mode === "cumulative" ? " (cumulative)" : ""}
                        </div>
                        {[...CATEGORIES].reverse().map((c) => (
                          <div key={c} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className={`inline-block w-2.5 h-2.5 rounded-sm ${CAT_BG[c]}`} />
                              {c}
                            </span>
                            <span className="tabular-nums">{r.byCat[c]}</span>
                          </div>
                        ))}
                        <div className="flex justify-between gap-2 border-t border-slate-200 dark:border-slate-700 mt-1 pt-1 font-medium text-slate-900 dark:text-slate-100">
                          <span>Total</span>
                          <span className="tabular-nums">{r.total}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          {/* x-axis labels */}
          <div className="flex gap-[2px] sm:gap-1 mt-1.5 text-[0.6875rem] text-slate-500 dark:text-slate-400 tabular-nums">
            {rows.map((r, i) => {
              // Always label the latest year and every fifth year (unless it
              // would collide with the latest); fill in the rest as width allows.
              const last = rows[n - 1].year;
              const cls =
                i === n - 1 || (r.year % 5 === 0 && last - r.year > 2)
                  ? ""
                  : r.year % 2 === last % 2
                    ? "hidden md:inline"
                    : "hidden lg:inline";
              return (
              <div key={r.year} className="flex-1 min-w-0 text-center">
                <span className={cls}>
                  {r.year}
                </span>
              </div>
              );
            })}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100">
          Show data table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="min-w-full text-xs tabular-nums">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400">
                <th className="py-1 pr-4 font-medium">Year</th>
                {CATEGORIES.map((c) => (
                  <th key={c} className="py-1 pr-4 font-medium text-right">
                    {c}
                  </th>
                ))}
                <th className="py-1 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="text-slate-700 dark:text-slate-300">
              {rows
                .filter((r) => mode === "cumulative" || r.total > 0)
                .map((r) => (
                  <tr key={r.year} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-1 pr-4">{r.year}</td>
                    {CATEGORIES.map((c) => (
                      <td key={c} className="py-1 pr-4 text-right">
                        {r.byCat[c]}
                      </td>
                    ))}
                    <td className="py-1 text-right font-medium">{r.total}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Model types                                                      */
/* ------------------------------------------------------------------ */

type Dimension = "category" | "equivariance" | "entityType" | "trainingScope";

const DIMENSIONS: Record<
  Dimension,
  { label: string; blurb: string; order: string[]; names?: Record<string, string> }
> = {
  category: {
    label: "Category",
    blurb: "Primary architectural category used on the map.",
    order: [...CATEGORIES],
  },
  equivariance: {
    label: "Symmetry",
    blurb: "How rotational symmetry is handled: built into the architecture, learnt from data, or invariant features only.",
    order: ["constrained", "learnt", "invariant"],
    names: { constrained: "Equivariance constrained", learnt: "Equivariance learnt", invariant: "Invariant" },
  },
  entityType: {
    label: "Entity",
    blurb: "Whether an entry is a general architecture, a specific trained model, or a model family.",
    order: ["architecture", "trained_model", "model_family"],
    names: { architecture: "Architecture", trained_model: "Trained model", model_family: "Model family" },
  },
  trainingScope: {
    label: "Training scope",
    blurb: "Breadth of the chemistry a model is trained for.",
    order: ["universal_foundation", "multi_domain", "domain_specific", "single_system"],
    names: {
      universal_foundation: "Universal / foundation",
      multi_domain: "Multi-domain",
      domain_specific: "Domain-specific",
      single_system: "Single system",
    },
  },
};

function ModelTypes({ models }: { models: StatsModel[] }) {
  const [dim, setDim] = useState<Dimension>("category");
  const spec = DIMENSIONS[dim];

  const bars = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of models) {
      const raw = dim === "category" ? m.category : m[dim];
      const key = raw && spec.order.includes(raw) ? raw : raw === "unknown" ? "unknown" : "__unset";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const keys = [...spec.order, "unknown", "__unset"].filter((k) => counts.has(k));
    return keys.map((k) => ({
      key: k,
      name:
        k === "unknown" ? "Unknown (reviewed)" : k === "__unset" ? "Not yet recorded" : spec.names?.[k] ?? k,
      count: counts.get(k)!,
      muted: k === "unknown" || k === "__unset",
    }));
  }, [models, dim, spec]);

  const max = Math.max(...bars.map((b) => b.count));
  const total = models.length;

  return (
    <Card
      id="types-heading"
      title="Models by type"
      subtitle={spec.blurb}
      controls={
        <Segmented
          label="Group models by"
          value={dim}
          onChange={setDim}
          options={(Object.keys(DIMENSIONS) as Dimension[]).map((d) => ({
            value: d,
            label: DIMENSIONS[d].label,
          }))}
        />
      }
    >
      <ul className="space-y-2.5">
        {bars.map((b) => (
          <li key={b.key} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3 text-sm">
            <span
              className={`truncate ${
                b.muted ? "text-slate-400 dark:text-slate-500 italic" : "text-slate-700 dark:text-slate-200"
              }`}
              title={b.name}
            >
              {b.name}
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`h-5 rounded-r-[4px] ${
                  dim === "category"
                    ? CAT_BG[b.key as Category]
                    : b.muted
                      ? "bg-slate-300 dark:bg-slate-600"
                      : "bg-slate-500 dark:bg-slate-400"
                }`}
                style={{ width: `${(b.count / max) * 85}%`, minWidth: 2 }}
              />
              <span className="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">
                {b.count}
                <span className="text-slate-400 dark:text-slate-500 text-xs ml-1.5">
                  {Math.round((b.count / total) * 100)}%
                </span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Most cited                                                       */
/* ------------------------------------------------------------------ */

type CitedRow = {
  key: string;
  models: StatsModel[];
  category: Category;
  year: number;
  count: number;
  perYear: number;
  paperUrl: string | null;
};

function MostCited({
  models,
  citationsDate,
}: {
  models: StatsModel[];
  citationsDate: string;
}) {
  const [metric, setMetric] = useState<"total" | "perYear">("total");
  const [cat, setCat] = useState<Category | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const snapshotYear = Number(citationsDate.slice(0, 4));

  // Models that share one paper (e.g. NequIP-OAM / Allegro-OAM) are one row,
  // so a single paper's citations are never counted twice.
  const allRows: CitedRow[] = useMemo(() => {
    const byWork = new Map<string, StatsModel[]>();
    for (const m of models) {
      if (!m.citations) continue;
      const k = m.citations.openAlexId;
      byWork.set(k, [...(byWork.get(k) ?? []), m]);
    }
    return [...byWork.entries()].map(([key, ms]) => {
      const year = Math.min(...ms.map((m) => m.year));
      const count = ms[0].citations!.count;
      return {
        key,
        models: ms,
        category: ms[0].category,
        year,
        count,
        perYear: count / Math.max(1, snapshotYear - year + 1),
        paperUrl: ms.find((m) => m.paperUrl)?.paperUrl ?? null,
      };
    });
  }, [models, snapshotYear]);

  const value = (r: CitedRow) => (metric === "total" ? r.count : r.perYear);
  const ranked = allRows
    .filter((r) => cat === "all" || r.category === cat)
    .sort((a, b) => value(b) - value(a) || a.models[0].label.localeCompare(b.models[0].label));
  const LIMIT = 15;
  const shown = showAll ? ranked : ranked.slice(0, LIMIT);
  const max = ranked.length ? value(ranked[0]) : 1;
  const missing = models.filter((m) => !m.citations);

  return (
    <Card
      id="cited-heading"
      title="Most-cited MLIPs"
      subtitle={
        metric === "total"
          ? "Ranked by total citations of each model's primary paper."
          : `Ranked by average citations per year since publication (to ${snapshotYear}), which levels the field for recent models.`
      }
      controls={
        <Segmented
          label="Ranking metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: "total", label: "Total" },
            { value: "perYear", label: "Per year" },
          ]}
        />
      }
    >
      <div className="flex flex-wrap items-center gap-2 mb-4" role="group" aria-label="Filter by category">
        {(["all", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              cat === c
                ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {c !== "all" && <span className={`inline-block w-2.5 h-2.5 rounded-sm ${CAT_BG[c]}`} aria-hidden />}
            {c === "all" ? "All categories" : c}
          </button>
        ))}
      </div>

      <ol className="divide-y divide-slate-100 dark:divide-slate-800">
        {shown.map((r, i) => (
          <li
            key={r.key}
            className="grid grid-cols-[2rem_minmax(0,1fr)] sm:grid-cols-[2rem_minmax(10rem,16rem)_1fr] items-center gap-x-3 gap-y-1 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded"
          >
            <span className="text-right text-sm font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                <span className="truncate">
                  {r.models.map((m, j) => (
                    <span key={m.id}>
                      {j > 0 && <span className="text-slate-400"> / </span>}
                      <Link
                        href={`/?model=${encodeURIComponent(m.id)}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                      >
                        {m.label}
                      </Link>
                    </span>
                  ))}
                </span>
                {r.paperUrl && (
                  <a
                    href={r.paperUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Paper for ${r.models.map((m) => m.label).join(" / ")}`}
                    className="shrink-0 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className={`inline-block w-2 h-2 rounded-sm ${CAT_BG[r.category]}`} aria-hidden />
                {r.category} · {r.year}
              </div>
            </div>
            <div className="col-start-2 sm:col-start-3 flex items-center gap-2 min-w-0">
              <div
                className={`h-3.5 rounded-r-[4px] ${CAT_BG[r.category]}`}
                style={{ width: `${(value(r) / max) * 80}%`, minWidth: 2 }}
              />
              <span className="shrink-0 text-sm tabular-nums text-slate-700 dark:text-slate-200">
                {metric === "total" ? fmt(r.count) : fmt(Math.round(r.perYear))}
                <span className="text-xs text-slate-400 dark:text-slate-500 ml-1.5">
                  {metric === "total"
                    ? `${fmt(Math.round(r.perYear))}/yr`
                    : `${fmt(r.count)} total`}
                </span>
              </span>
            </div>
          </li>
        ))}
      </ol>

      {ranked.length > LIMIT && (
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          {showAll ? `Show top ${LIMIT}` : `Show all ${ranked.length}`}
        </button>
      )}

      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Citation counts from{" "}
        <a
          href="https://openalex.org"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-slate-700 dark:hover:text-slate-200"
        >
          OpenAlex
        </a>{" "}
        (snapshot {citationsDate}) for the paper linked on each model. Where a preprint and its
        published version are indexed separately, the larger count is used; versions are not summed,
        so figures are conservative and will differ from Google Scholar. Counts measure a paper&apos;s
        reach, not model quality.
        {missing.length > 0 && (
          <> Not ranked (no indexed paper): {missing.map((m) => m.label).join(", ")}.</>
        )}
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

export default function StatsView({
  models,
  citationsDate,
}: {
  models: StatsModel[];
  citationsDate: string;
}) {
  const currentYear = Number(citationsDate.slice(0, 4));
  const years = models.map((m) => m.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const newest = models.filter((m) => m.year === maxYear).length;
  const topCited = models
    .filter((m) => m.citations)
    .sort((a, b) => b.citations!.count - a.citations!.count)[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Models catalogued" value={fmt(models.length)} />
        <StatTile label="Years covered" value={`${minYear}–${maxYear}`} />
        <StatTile
          label={`Published in ${maxYear}`}
          value={fmt(newest)}
          sub={`${Math.round((newest / models.length) * 100)}% of the catalogue`}
        />
        {topCited && (
          <StatTile
            label="Most-cited paper"
            value={fmt(topCited.citations!.count)}
            sub={`${topCited.label} (${topCited.year})`}
          />
        )}
      </div>
      <ModelsPerYear models={models} currentYear={currentYear} />
      <ModelTypes models={models} />
      <MostCited models={models} citationsDate={citationsDate} />
    </div>
  );
}

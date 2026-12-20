"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, GitCompare, Search } from "lucide-react";
import {
  effectiveVerificationStatus,
  type ModelNode,
  type VerificationStatus,
} from "@/data/landscape";

import { datasetList, theoryList, trainingSearch } from "@/data/training";

type SortKey = "label" | "year" | "category" | "license" | "maintenance";
type SortDir = "asc" | "desc";

const MAX_COMPARE = 4;

// Match Tailwind's md breakpoint. Render one catalogue at a time so the
// desktop table and phone cards don't double the DOM and keyboard controls.
const TABLE_QUERY = "(min-width: 768px)";
function subscribeLayout(onChange: () => void) {
  const media = window.matchMedia(TABLE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const isTableLayout = () => window.matchMedia(TABLE_QUERY).matches;
const serverTableLayout = () => true;

type ChargeSpinFilter = "any" | "yes" | "no" | "unknown";

const matchesChargeSpinFilter = (
  filter: ChargeSpinFilter,
  value: boolean | null | undefined,
): boolean => {
  if (filter === "any") return true;
  if (filter === "yes") return value === true;
  if (filter === "no") return value === false;
  // unknown: covers undefined, null, and the explicit "—" sentinel.
  return value === undefined || value === null;
};

const COLUMNS: ReadonlyArray<{
  key: SortKey;
  label: string;
  align?: "left" | "right";
  className?: string;
}> = [
  { key: "label", label: "Model" },
  { key: "year", label: "Year", align: "right" },
  { key: "category", label: "Category" },
  { key: "license", label: "License" },
  { key: "maintenance", label: "Maintenance" },
];

const theorySummary = (model: ModelNode) =>
  [...new Set(model.levelsOfTheory?.map((entry) => entry.theory))].join(", ") || "—";

const compareNullable = (a: string | undefined, b: string | undefined) => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
};

export default function ModelsTable({ models }: { models: ModelNode[] }) {
  const showTable = useSyncExternalStore(
    subscribeLayout,
    isTableLayout,
    serverTableLayout,
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("year");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [query, setQuery] = useState("");
  const [compareSelection, setCompareSelection] = useState<string[]>([]);
  const [chargesFilter, setChargesFilter] = useState<ChargeSpinFilter>("any");
  const [spinsFilter, setSpinsFilter] = useState<ChargeSpinFilter>("any");
  const [elementsFilter, setElementsFilter] = useState<string>("");

  const filterCount = [
    chargesFilter !== "any",
    spinsFilter !== "any",
    Boolean(elementsFilter.trim()),
  ].filter(Boolean).length;

  const toggleCompare = (id: string) => {
    setCompareSelection((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, id];
    });
  };

  const onSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "year" ? "desc" : "asc");
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const elementsQ = elementsFilter.trim().toLowerCase();
    return models.filter((m) => {
      if (q) {
        const haystack = [
          m.label,
          m.author,
          m.category,
          m.architecture ?? "",
          m.architectureFamily ?? "",
          m.license ?? "",
          m.maintenance ?? "",
          String(m.year),
          m.elementsCovered ?? "",
          ...(m.tags ?? []),
          ...trainingSearch(m),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (!matchesChargeSpinFilter(chargesFilter, m.supportsCharges)) {
        return false;
      }
      if (!matchesChargeSpinFilter(spinsFilter, m.supportsSpins)) {
        return false;
      }
      if (elementsQ) {
        const cov = (m.elementsCovered ?? "").toLowerCase();
        // Split the user's query on commas/spaces so e.g. "C, N, O" matches
        // any model whose elementsCovered string contains all three tokens.
        const tokens = elementsQ
          .split(/[,\s]+/)
          .map((t) => t.trim())
          .filter(Boolean);
        if (tokens.length === 0) return true;
        if (!tokens.every((t) => cov.includes(t))) return false;
      }
      return true;
    });
  }, [models, query, chargesFilter, spinsFilter, elementsFilter]);

  const sorted = useMemo(() => {
    const next = [...filtered];
    next.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "label":
          cmp = a.label.localeCompare(b.label);
          break;
        case "year":
          cmp = a.year - b.year;
          break;
        case "category":
          cmp = a.category.localeCompare(b.category);
          break;
        case "license":
          cmp = compareNullable(a.license, b.license);
          break;
        case "maintenance":
          cmp = compareNullable(a.maintenance, b.maintenance);
          break;
      }
      if (cmp === 0) cmp = a.label.localeCompare(b.label);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return next;
  }, [filtered, sortKey, sortDir]);

  return (
    <div>
      <label className="block mb-2 md:mb-4">
        <span className="sr-only">Filter models</span>
        <span className="relative block md:max-w-sm">
          <Search
            size={14}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, data, theory…"
            aria-label="Filter the model table by name, author, category, architecture, license, tag, elements, training dataset, or level of theory"
            className="w-full min-h-11 md:min-h-0 pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-500"
          />
        </span>
      </label>

      <div className="mb-3 flex items-center gap-2 text-sm md:hidden">
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="model-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
          className={`min-h-11 rounded-lg border px-3 font-medium ${
            filtersOpen || filterCount
              ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-200"
              : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
          }`}
        >
          Filters{filterCount > 0 && ` (${filterCount})`}
        </button>
        <select
          aria-label="Sort models by"
          value={sortKey}
          onChange={(e) => onSort(e.target.value as SortKey)}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 dark:border-slate-700 dark:bg-slate-900"
        >
          {COLUMNS.map(({ key, label }) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onSort(sortKey)}
          aria-label={`Sort ${sortDir === "desc" ? "ascending" : "descending"}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          {sortDir === "desc" ? <ArrowDown size={18} /> : <ArrowUp size={18} />}
        </button>
      </div>

      <div
        id="model-filters"
        role="group"
        aria-label="Capability filters"
        className={`mb-4 ${filtersOpen ? "grid" : "hidden"} grid-cols-2 items-end gap-3 text-sm md:flex md:flex-wrap`}
      >
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span className="hidden md:inline">Supports </span>Charges
          </span>
          <select
            value={chargesFilter}
            onChange={(e) => setChargesFilter(e.target.value as ChargeSpinFilter)}
            aria-label="Filter models by whether they support charges"
            className="min-w-0 min-h-11 md:min-h-0 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-500"
          >
            <option value="any">Any</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span className="hidden md:inline">Supports </span>Spins
          </span>
          <select
            value={spinsFilter}
            onChange={(e) => setSpinsFilter(e.target.value as ChargeSpinFilter)}
            aria-label="Filter models by whether they support spins"
            className="min-w-0 min-h-11 md:min-h-0 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-500"
          >
            <option value="any">Any</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <label className="col-span-2 flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Elements covered
          </span>
          <input
            type="search"
            value={elementsFilter}
            onChange={(e) => setElementsFilter(e.target.value)}
            placeholder="e.g. H, C, N or '89 elements'"
            aria-label="Filter models whose elements covered contains all of these tokens"
            className="min-w-0 min-h-11 md:min-h-0 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-500 md:min-w-[14rem]"
          />
        </label>
      </div>

      {!showTable ? (
        <>
          <p role="status" className="mb-2 text-sm text-slate-600 dark:text-slate-400">
            {sorted.length} of {models.length} models
          </p>
          {sorted.length === 0 ? (
            <p className="py-6 text-center text-sm">No models match these filters.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3">
              {sorted.map((model) => {
                const checked = compareSelection.includes(model.id);
                return (
                  <ModelCard
                    key={model.id}
                    model={model}
                    checked={checked}
                    disabled={!checked && compareSelection.length >= MAX_COMPARE}
                    onToggle={() => toggleCompare(model.id)}
                  />
                );
              })}
            </ul>
          )}
        </>
      ) : (
      <div
        className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
        role="region"
        aria-label="Sortable table of MLIP models"
        tabIndex={0}
      >
        <table className="w-full text-sm text-left text-slate-700 dark:text-slate-200">
          <caption className="sr-only">
            All MLIP models, with sortable columns for model name, release year,
            architecture category, software license, and maintenance status.
            Showing {sorted.length} of {models.length} models.
          </caption>
          <thead className="text-xs uppercase tracking-wider bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th scope="col" className="px-3 py-2 w-16 font-semibold">
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <GitCompare size={12} aria-hidden="true" />
                  Compare
                </span>
                <span className="sr-only">
                  Tick rows to add models to the comparison view
                </span>
              </th>
              {COLUMNS.map((col) => {
                const isActive = sortKey === col.key;
                const ariaSort: "ascending" | "descending" | "none" = isActive
                  ? sortDir === "asc"
                    ? "ascending"
                    : "descending"
                  : "none";
                const Indicator = isActive
                  ? sortDir === "asc"
                    ? ArrowUp
                    : ArrowDown
                  : ArrowUpDown;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`px-3 py-2 font-semibold ${
                      col.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded ${
                        col.align === "right" ? "justify-end w-full" : ""
                      }`}
                      aria-label={`Sort by ${col.label} ${
                        isActive
                          ? sortDir === "asc"
                            ? "descending"
                            : "ascending"
                          : "ascending"
                      }`}
                    >
                      {col.label}
                      <Indicator
                        size={12}
                        aria-hidden="true"
                        className={isActive ? "opacity-90" : "opacity-40"}
                      />
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="px-3 py-2 font-semibold">
                Training data
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Level of theory
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Status
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Charges
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Spins
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Elements covered
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={COLUMNS.length + 7}
                  className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                >
                  No models match that search.
                </td>
              </tr>
            )}
            {sorted.map((m) => {
              const checked = compareSelection.includes(m.id);
              const disabled =
                !checked && compareSelection.length >= MAX_COMPARE;
              return (
              <tr
                key={m.id}
                className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-900/60"
                itemScope
                itemType="https://schema.org/SoftwareSourceCode"
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleCompare(m.id)}
                    aria-label={`Add ${m.label} to comparison`}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-400 dark:border-slate-600 dark:bg-slate-800 disabled:opacity-40"
                  />
                </td>
                <th
                  scope="row"
                  className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100"
                >
                  <Link
                    href={`/models/${encodeURIComponent(m.id)}`}
                    prefetch={false}
                    className="text-blue-700 dark:text-blue-300 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
                    itemProp="url"
                  >
                    <span itemProp="name">{m.label}</span>
                  </Link>
                  <Link
                    href={`/?model=${encodeURIComponent(m.id)}`}
                    prefetch={false}
                    aria-label={`View ${m.label} on the map`}
                    className="ml-2 text-xs font-normal text-slate-600 underline dark:text-slate-400"
                  >
                    Map
                  </Link>
                  {m.hostedUrl && (
                    <a href={m.hostedUrl} target="_blank" rel="noreferrer"
                      className="ml-1 inline-block rounded bg-zinc-200 px-1.5 text-xs text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100 hover:underline">
                      Hosted only
                    </a>
                  )}
                  <div
                    className="text-xs text-slate-500 dark:text-slate-400 font-normal"
                    itemProp="author"
                  >
                    {m.author}
                  </div>
                </th>
                <td className="px-3 py-2 text-right tabular-nums">
                  <time itemProp="datePublished" dateTime={String(m.year)}>
                    {m.year}
                  </time>
                </td>
                <td className="px-3 py-2" itemProp="applicationCategory">
                  {m.category}
                </td>
                <td
                  className="px-3 py-2 text-slate-600 dark:text-slate-300"
                  itemProp="license"
                >
                  {m.license ?? (
                    <span className="text-slate-400 dark:text-slate-500">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {m.maintenance ? (
                    <MaintenanceBadge status={m.maintenance} />
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span className="block max-w-xs whitespace-normal text-xs">{datasetList(m)}</span>
                </td>
                <td className="px-3 py-2 whitespace-normal text-xs" title={theoryList(m)}>
                  {theorySummary(m)}
                </td>
                <td className="px-3 py-2">
                  <VerificationBadge status={effectiveVerificationStatus(m)} />
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                  <BoolCell value={m.supportsCharges} />
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                  <BoolCell value={m.supportsSpins} />
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-300 max-w-[18rem] whitespace-normal">
                  {m.elementsCovered ? (
                    m.elementsCovered
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">—</span>
                  )}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}

      <p className="hidden md:block mt-3 text-xs text-slate-500 dark:text-slate-400">
        Showing {sorted.length} of {models.length} models. Click a model name to
        open its profile. Tick the checkboxes to compare
        models side by side.
      </p>

      {compareSelection.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] mt-3 z-30 flex items-center justify-between gap-1 px-3 py-2 rounded-2xl md:fixed md:bottom-[max(1rem,env(safe-area-inset-bottom))] md:left-1/2 md:-translate-x-1/2 md:gap-3 md:px-4 md:rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/10 dark:shadow-slate-950/40 max-w-[calc(100vw-2rem)]"
        >
          <span className="text-sm text-slate-700 dark:text-slate-200">
            {compareSelection.length} of {MAX_COMPARE} selected
          </span>
          <button
            type="button"
            onClick={() => setCompareSelection([])}
            className="min-h-11 min-w-11 md:min-h-0 md:min-w-0 text-sm md:text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            Clear
          </button>
          <Link
            href={`/compare?models=${compareSelection.map(encodeURIComponent).join(",")}`}
            className="inline-flex min-h-11 md:min-h-0 items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <GitCompare size={14} aria-hidden="true" /> Compare
          </Link>
        </div>
      )}
    </div>
  );
}

function ModelCard({
  model, checked, disabled, onToggle,
}: {
  model: ModelNode;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const status = effectiveVerificationStatus(model);
  return (
    <li
      className={`min-w-0 rounded-xl border bg-white px-4 text-sm text-slate-700 [overflow-wrap:anywhere] dark:bg-slate-900 dark:text-slate-200 ${
        checked ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <div className="flex items-start justify-between gap-2 pt-2">
        <h2 className="min-w-0 flex-1 text-lg font-semibold leading-tight">
          <Link
            href={`/models/${encodeURIComponent(model.id)}`}
            prefetch={false}
            className="flex min-h-11 items-center rounded text-blue-700 hover:underline dark:text-blue-300"
          >
            {model.label}
          </Link>
        </h2>
        <Link
          href={`/?model=${encodeURIComponent(model.id)}`}
          prefetch={false}
          aria-label={`View ${model.label} on the map`}
          className="flex min-h-11 items-center text-sm text-blue-700 underline dark:text-blue-300"
        >
          Map
        </Link>
        {model.hostedUrl && (
          <a
            href={model.hostedUrl}
            aria-label={`Hosted only · ${model.label} website`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 shrink-0 items-center"
          >
            <span className="rounded bg-zinc-200 px-2 py-1 text-xs font-medium text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100">
              Hosted only
            </span>
          </a>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="text-slate-600 dark:text-slate-400">
          <time dateTime={String(model.year)}>{model.year}</time> · {model.category}
        </p>
        <VerificationBadge status={status} />
      </div>
      <dl className="my-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5">
        <dt className="text-slate-500 dark:text-slate-400">Training data</dt>
        <dd>{datasetList(model)}</dd>
        <dt className="text-slate-500 dark:text-slate-400">Level of theory</dt>
        <dd>{theorySummary(model)}</dd>
      </dl>
      <div className="relative border-t border-slate-100 dark:border-slate-800">
        <details>
          <summary
            aria-label={`Details for ${model.label}`}
            className="mr-28 min-h-11 cursor-pointer py-3 font-medium"
          >
            Details
          </summary>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 pb-4">
            <dt>Authors</dt>
            <dd>{model.author}</dd>
            <dt>License</dt>
            <dd>{model.license ?? "—"}</dd>
            <dt>Maintenance</dt>
            <dd>{model.maintenance ? <MaintenanceBadge status={model.maintenance} /> : "—"}</dd>
            <dt>Status</dt>
            <dd>{VERIFICATION_TITLES[status]}</dd>
            <dt>Charges</dt>
            <dd><BoolCell value={model.supportsCharges} /></dd>
            <dt>Spins</dt>
            <dd><BoolCell value={model.supportsSpins} /></dd>
            <dt>Elements</dt>
            <dd>{model.elementsCovered ?? "—"}</dd>
            {model.levelsOfTheory?.length ? (
              <>
                <dt>Theory details</dt>
                <dd>{theoryList(model)}</dd>
              </>
            ) : null}
          </dl>
        </details>
        <label className={`absolute right-0 top-0 flex min-h-11 items-center gap-2 font-medium ${disabled ? "opacity-50" : "cursor-pointer"}`}>
          <input
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={onToggle}
            aria-label={`Add ${model.label} to comparison`}
            className="h-5 w-5 accent-blue-600"
          />
          Compare
        </label>
      </div>
    </li>
  );
}

function BoolCell({ value }: { value: boolean | null | undefined }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
        yes
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        no
      </span>
    );
  }
  return <span className="text-slate-400 dark:text-slate-500">—</span>;
}

function MaintenanceBadge({
  status,
}: {
  status: NonNullable<ModelNode["maintenance"]>;
}) {
  const styles: Record<typeof status, string> = {
    active:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
    maintained:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200",
    archived:
      "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    experimental:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
}

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  verified: "verified",
  partially_verified: "partially verified",
  needs_review: "needs review",
  unverified: "unverified",
};

const VERIFICATION_TITLES: Record<VerificationStatus, string> = {
  verified: "All surfaced metadata was checked against a cited source.",
  partially_verified: "Some metadata is source-checked; other claims are still pending review.",
  needs_review: "This entry has not been audited yet — treat its metadata as provisional.",
  unverified: "Reviewed, but the metadata could not be backed by a reliable source.",
};

function VerificationBadge({ status }: { status: VerificationStatus }) {
  const styles: Record<VerificationStatus, string> = {
    verified:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
    partially_verified:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200",
    needs_review:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
    unverified:
      "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  return (
    <span
      title={VERIFICATION_TITLES[status]}
      className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
    >
      {VERIFICATION_LABELS[status]}
    </span>
  );
}

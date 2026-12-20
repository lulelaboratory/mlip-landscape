"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Plus, X } from "lucide-react";
import type { ModelNode } from "@/data/landscape";

import { datasetList, levelLabel, theoryList, trainingSearch } from "@/data/training";

const MAX_COMPARE = 4;

const EXAMPLES = [
  {
    ids: ["mace_mp0", "chgnet"],
    task: "Relaxing crystals",
    tip: "Check the training structures and magnetic properties, then test lattice constants against your reference calculations.",
  },
  {
    ids: ["nequip", "allegro"],
    task: "Training a force field",
    tip: "Compare message passing with a strictly local architecture. Measure force errors and simulation speed on the same system.",
  },
  {
    ids: ["mace", "mace_mp0"],
    task: "Choosing a starting point",
    tip: "MACE is an architecture. MACE-MP-0 supplies trained weights. Check what the pretrained model covers before fitting your own.",
  },
];

const formatBoolNullable = (v: boolean | null | undefined): string => {
  if (v === true) return "yes";
  if (v === false) return "no";
  return "—";
};

type Field = {
  key: string;
  label: string;
  // Plain-text version, used by the CSV export. Defaults to JSON-stringifying
  // the rendered value, but most fields override it for a cleaner export.
  text?: (m: ModelNode) => string;
  render: (m: ModelNode) => React.ReactNode;
};

const FIELDS: Field[] = [
  {
    key: "year",
    label: "Year",
    text: (m) => String(m.year),
    render: (m) => m.year,
  },
  {
    key: "category",
    label: "Category",
    text: (m) => m.category,
    render: (m) => m.category,
  },
  {
    key: "author",
    label: "Author / Org",
    text: (m) => m.author,
    render: (m) => m.author,
  },
  {
    key: "license",
    label: "License",
    text: (m) => m.license ?? "—",
    render: (m) => m.license ?? "—",
  },
  {
    key: "maintenance",
    label: "Maintenance",
    text: (m) => m.maintenance ?? "—",
    render: (m) => m.maintenance ?? "—",
  },
  {
    key: "lastReviewed",
    label: "Last reviewed",
    text: (m) => m.lastReviewed ?? "—",
    render: (m) => m.lastReviewed ?? "—",
  },
  {
    key: "frameworks",
    label: "Frameworks",
    text: (m) =>
      m.frameworks && m.frameworks.length > 0 ? m.frameworks.join(", ") : "—",
    render: (m) =>
      m.frameworks && m.frameworks.length > 0 ? m.frameworks.join(", ") : "—",
  },
  {
    key: "properties",
    label: "Properties",
    text: (m) =>
      m.properties && m.properties.length > 0 ? m.properties.join(", ") : "—",
    render: (m) =>
      m.properties && m.properties.length > 0 ? m.properties.join(", ") : "—",
  },
  {
    key: "coverage",
    label: "Coverage",
    text: (m) =>
      m.coverage && m.coverage.length > 0 ? m.coverage.join(", ") : "—",
    render: (m) =>
      m.coverage && m.coverage.length > 0 ? m.coverage.join(", ") : "—",
  },
  {
    key: "useCases",
    label: "Use cases",
    text: (m) =>
      m.useCases && m.useCases.length > 0 ? m.useCases.join(", ") : "—",
    render: (m) =>
      m.useCases && m.useCases.length > 0 ? m.useCases.join(", ") : "—",
  },
  {
    key: "supportsCharges",
    label: "Supports charges",
    text: (m) => formatBoolNullable(m.supportsCharges),
    render: (m) => formatBoolNullable(m.supportsCharges),
  },
  {
    key: "supportsSpins",
    label: "Supports spins",
    text: (m) => formatBoolNullable(m.supportsSpins),
    render: (m) => formatBoolNullable(m.supportsSpins),
  },
  {
    key: "elementsCovered",
    label: "Elements covered",
    text: (m) => m.elementsCovered ?? "—",
    render: (m) => m.elementsCovered ?? "—",
  },
  {
    key: "trainedDatasets",
    label: "Training datasets",
    text: datasetList,
    render: datasetList,
  },
  {
    key: "levelsOfTheory",
    label: "Level of theory",
    text: theoryList,
    render: theoryList,
  },
  {
    key: "trainingData",
    label: "Training notes",
    text: (m) =>
      m.trainingData && m.trainingData.length > 0
        ? m.trainingData.join(", ")
        : "—",
    render: (m) =>
      m.trainingData && m.trainingData.length > 0
        ? m.trainingData.join(", ")
        : "—",
  },
  {
    key: "tags",
    label: "Tags",
    text: (m) => (m.tags && m.tags.length > 0 ? m.tags.join(", ") : "—"),
    render: (m) => (m.tags && m.tags.length > 0 ? m.tags.join(", ") : "—"),
  },
  {
    key: "links",
    label: "Links",
    text: (m) =>
      [
        m.hostedUrl ? `Hosted only: ${m.hostedUrl}` : null,
        m.githubUrl ? `Code: ${m.githubUrl}` : null,
        m.paperUrl ? `Paper: ${m.paperUrl}` : null,
      ]
        .filter(Boolean)
        .join(" | ") || "—",
    render: (m) => (
      <div className="flex flex-col gap-1 max-md:[&>a]:py-3 max-md:[&>a]:text-sm">
        {m.hostedUrl && (
          <a href={m.hostedUrl} target="_blank" rel="noreferrer"
            className="text-zinc-700 dark:text-zinc-300 underline text-xs">
            Hosted only
          </a>
        )}
        {m.githubUrl && (
          <a
            href={m.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline text-xs break-all"
          >
            Code
          </a>
        )}
        {m.paperUrl && (
          <a
            href={m.paperUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline text-xs break-all"
          >
            Paper
          </a>
        )}
        <Link
          href={`/?model=${encodeURIComponent(m.id)}`}
          className="text-blue-600 dark:text-blue-400 hover:underline text-xs"
        >
          Open in landscape
        </Link>
      </div>
    ),
  },
  {
    key: "desc",
    label: "Description",
    text: (m) => m.desc,
    render: (m) => (
      <p className="text-sm md:text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        {m.desc}
      </p>
    ),
  },
];

// Keep the table and CSV in their original order.
const isTrainingField = (field: Field) =>
  field.key === "trainedDatasets" || field.key === "levelsOfTheory";
const MOBILE_FIELDS = [
  ...FIELDS.filter(isTrainingField),
  ...FIELDS.filter((field) => !isTrainingField(field)),
];

function MobileValue({ field, model }: { field: Field; model: ModelNode }) {
  if (field.key === "levelsOfTheory" && model.levelsOfTheory?.length) {
    return (
      <ul className="list-disc pl-4 space-y-1.5 marker:text-slate-400">
        {model.levelsOfTheory.map((level, i) => (
          <li key={i}>{levelLabel(level)}</li>
        ))}
      </ul>
    );
  }
  return <>{field.render(model)}</>;
}

function MobileComparison({ selected }: { selected: ModelNode[] }) {
  return (
    <div className="mt-5 space-y-3 md:hidden">
      {MOBILE_FIELDS.map((field) => (
        <details
          key={field.key}
          open={isTrainingField(field) || field.key === "license"}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100 marker:text-slate-400">
            {field.label}
          </summary>
          <dl className="text-sm [overflow-wrap:anywhere]">
            {selected.map((m) => (
              <div
                key={m.id}
                className={`grid border-t border-slate-100 dark:border-slate-800 px-3 py-2.5 ${
                  ["levelsOfTheory", "desc", "trainingData"].includes(field.key)
                    ? "gap-1"
                    : "grid-cols-[35%_1fr] gap-3"
                }`}
              >
                <dt className="font-medium text-slate-600 dark:text-slate-400">
                  {m.label}
                </dt>
                <dd className="min-w-0 text-slate-900 dark:text-slate-100">
                  <MobileValue field={field} model={m} />
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </div>
  );
}

const escapeCsvCell = (v: string): string => {
  const needsQuote = /[",\n]/.test(v);
  return needsQuote ? `"${v.replace(/"/g, '""')}"` : v;
};

const buildCsvFromComparison = (selected: ModelNode[]): string => {
  const header = ["Field", ...selected.map((m) => m.label)].map(escapeCsvCell).join(",");
  const rows = FIELDS.map((field) => {
    const cells = [
      field.label,
      ...selected.map((m) =>
        field.text ? field.text(m) : String(field.render(m) ?? ""),
      ),
    ];
    return cells.map(escapeCsvCell).join(",");
  });
  return [header, ...rows].join("\n") + "\n";
};

const triggerCsvDownload = (csv: string, filename: string) => {
  if (typeof window === "undefined") return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export default function CompareView({
  allModels,
}: {
  allModels: ModelNode[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const initialized = useRef(false);

  // Hydrate selection from ?models=a,b,c on first mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("models");
    if (raw) {
      const ids = raw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const matched = ids
        .map((needle) =>
          allModels.find(
            (m) =>
              m.id.toLowerCase() === needle ||
              m.label.toLowerCase() === needle,
          ),
        )
        .filter((m): m is ModelNode => Boolean(m))
        .slice(0, MAX_COMPARE);
      setSelectedIds(matched.map((m) => m.id));
    }
    initialized.current = true;
  }, [allModels]);

  // Reflect selection back to the URL so the comparison is shareable.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!initialized.current) return;
    const params = new URLSearchParams(window.location.search);
    if (selectedIds.length > 0) params.set("models", selectedIds.join(","));
    else params.delete("models");
    const next = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${next ? `?${next}` : ""}${window.location.hash}`,
    );
  }, [selectedIds]);

  const selected = useMemo(
    () =>
      selectedIds
        .map((id) => allModels.find((m) => m.id === id))
        .filter((m): m is ModelNode => Boolean(m)),
    [selectedIds, allModels],
  );

  const remaining = useMemo(
    () => allModels.filter((m) => !selectedIds.includes(m.id)),
    [allModels, selectedIds],
  );

  const addModel = (id: string) => {
    setSelectedIds((prev) =>
      prev.length >= MAX_COMPARE || prev.includes(id) ? prev : [...prev, id],
    );
  };

  const removeModel = (id: string) => {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const downloadCsv = () => {
    if (selected.length === 0) return;
    const csv = buildCsvFromComparison(selected);
    const stamp = new Date().toISOString().slice(0, 10);
    const slug = selected.map((m) => m.id).join("-");
    triggerCsvDownload(csv, `mliphub-compare-${slug}-${stamp}.csv`);
  };

  return (
    <div>
      <ModelPicker
        remaining={remaining}
        onAdd={addModel}
        full={selectedIds.length >= MAX_COMPARE}
      />

      {selected.length === 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Start with an example</h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-3">
            {EXAMPLES.map(({ ids, task, tip }) => {
              const [a, b] = ids.map((id) => allModels.find((m) => m.id === id));
              if (!a || !b) return null;
              return (
                <li key={task} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{task}</p>
                  <h3 className="mt-2 font-semibold">
                    <Link className="hover:underline" href={`/models/${a.id}`}>{a.label}</Link>
                    <span className="font-normal text-slate-500 dark:text-slate-400"> vs </span>
                    <Link className="hover:underline" href={`/models/${b.id}`}>{b.label}</Link>
                  </h3>
                  <p className="my-3 grow text-sm leading-relaxed text-slate-600 dark:text-slate-300">{tip}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(ids)}
                    aria-label={`Compare ${a.label} and ${b.label}`}
                    className="min-h-11 self-start text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"
                  >
                    Compare side by side →
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <>
        <div className="mt-4 md:mt-6 flex flex-wrap items-center justify-between gap-2 md:gap-3">
          <p aria-live="polite" className="text-sm font-medium text-slate-700 dark:text-slate-200 md:hidden">
            {selected.length} of {MAX_COMPARE} selected
          </p>
          {selected.length < MAX_COMPARE ? (
            <p className="hidden md:block text-sm text-slate-500 dark:text-slate-400">
              Add up to {MAX_COMPARE - selected.length} more model
              {MAX_COMPARE - selected.length === 1 ? "" : "s"} to compare side
              by side.
            </p>
          ) : (
            <p className="hidden md:block text-sm text-slate-500 dark:text-slate-400">
              Comparison full — remove a model to add another.
            </p>
          )}
          <button
            type="button"
            onClick={downloadCsv}
            aria-label={`Download the current comparison of ${selected.length} models as a CSV file`}
            className="inline-flex min-h-11 md:min-h-0 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition shrink-0"
          >
            <Download size={14} aria-hidden="true" /> Download CSV
          </button>
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-2 md:hidden" aria-label="Selected models">
          {selected.map((m) => (
            <li
              key={m.id}
              className="flex items-center rounded-lg bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200 border border-blue-200 dark:border-blue-900"
            >
              <Link
                href={`/models/${encodeURIComponent(m.id)}`}
                className="flex min-h-11 flex-1 items-center pl-2 py-1 text-sm font-medium [overflow-wrap:anywhere] hover:underline"
              >
                {m.label}
              </Link>
              <button
                type="button"
                onClick={() => removeModel(m.id)}
                aria-label={`Remove ${m.label} from comparison`}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <MobileComparison selected={selected} />
        <div
          className="hidden md:block mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
          tabIndex={0}
          role="region"
          aria-label="Side-by-side model comparison"
        >
          <table className="w-full text-sm text-left text-slate-700 dark:text-slate-200">
            <caption className="sr-only">
              Comparison of {selected.length} models.
            </caption>
            <thead className="text-xs uppercase tracking-wider bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold w-40">
                  Field
                </th>
                {selected.map((m) => (
                  <th
                    key={m.id}
                    scope="col"
                    className="px-3 py-2 font-semibold align-top min-w-[12rem]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/models/${encodeURIComponent(m.id)}`}
                        className="text-slate-900 dark:text-slate-100 hover:underline"
                      >
                        {m.label}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeModel(m.id)}
                        aria-label={`Remove ${m.label} from comparison`}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FIELDS.map((field) => (
                <tr
                  key={field.key}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-0 align-top"
                >
                  <th
                    scope="row"
                    className="px-3 py-2 font-medium text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider"
                  >
                    {field.label}
                  </th>
                  {selected.map((m) => (
                    <td key={m.id} className="px-3 py-2">
                      {field.render(m)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

function ModelPicker({
  remaining,
  onAdd,
  full,
}: {
  remaining: ModelNode[];
  onAdd: (id: string) => void;
  full: boolean;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return remaining.slice(0, 8);
    return remaining
      .filter((m) =>
        [m.label, m.author, m.category, ...(m.tags ?? []), ...trainingSearch(m)]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 12);
  }, [remaining, query]);

  return (
    <div className={full ? "hidden md:block" : undefined}>
      <label className="block">
        <span className="hidden md:inline text-sm font-medium text-slate-700 dark:text-slate-200">
          Add a model
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            full
              ? "Comparison full — remove a model to add another"
              : "Search models, datasets or theory"
          }
          aria-label="Search to add a model to the comparison"
          disabled={full}
          className="md:mt-1 w-full md:max-w-md min-h-11 md:min-h-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base md:text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
        />
      </label>
      {!full && (
        <ul className="mt-2 grid grid-cols-2 md:flex flex-wrap gap-2" aria-label="Suggestions">
          {filtered.map((m, index) => (
            <li key={m.id} className={!query.trim() && index >= 4 ? "hidden md:block" : undefined}>
              <button
                type="button"
                onClick={() => onAdd(m.id)}
                className="inline-flex w-full h-full min-h-11 md:min-h-0 items-center gap-1.5 md:gap-1 px-2 py-1 rounded-lg md:rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-left text-sm md:text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <Plus size={12} className="shrink-0 text-blue-600 dark:text-blue-400 md:text-current" aria-hidden="true" />
                <span className="[overflow-wrap:anywhere]">
                  {m.label}
                  <span className="block md:inline text-xs text-slate-500 dark:text-slate-400">
                    <span className="hidden md:inline"> · </span>{m.year}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="col-span-2 text-sm md:text-xs text-slate-500 dark:text-slate-400">
              No matches.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

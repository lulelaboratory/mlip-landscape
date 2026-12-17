import { useState } from "react";
import { Check } from "lucide-react";
import { getDataset } from "@/data/datasets";
import { datasetLabel } from "@/data/training";

type Props = {
  options: { datasets: string[]; theories: string[] };
  trainedDatasets: Set<string>;
  theories: Set<string>;
  onToggle: (axis: "trainedDatasets" | "theories", id: string) => void;
};

export default function TrainingFilters({ options, trainedDatasets, theories, onToggle }: Props) {
  const [expanded, setExpanded] = useState({ trainedDatasets: false, theories: false });
  const axes = [
    { key: "trainedDatasets", title: "Training dataset", ids: options.datasets, selected: trainedDatasets },
    { key: "theories", title: "Level of theory", ids: options.theories, selected: theories },
  ] as const;
  return (
    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
      {axes.map(({ key, title, ids, selected }) => {
        const visible = expanded[key] ? ids : ids.filter((id, i) => i < 8 || selected.has(id));
        return (
          <fieldset key={key} className="min-w-0">
            <legend className="text-sm md:text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              {title}{selected.size > 0 && ` (${selected.size})`}
            </legend>
            <div className="flex flex-wrap gap-1">
              {visible.map((id) => {
                const dataset = key === "trainedDatasets" ? getDataset(id) : undefined;
                const active = selected.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    title={dataset?.name}
                    onClick={() => onToggle(key, id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md min-h-11 md:min-h-0 text-sm md:text-[0.6875em] font-semibold border transition ${active
                      ? "bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"}`}
                  >
                    {active && <Check size={10} aria-hidden />}
                    {dataset ? datasetLabel(id) : id}
                  </button>
                );
              })}
              {ids.length > 8 && (
                <button
                  type="button"
                  aria-expanded={expanded[key]}
                  aria-label={`${expanded[key] ? "Show fewer" : "Show all"} ${title.toLowerCase()} options`}
                  onClick={() => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className="px-1.5 py-1 min-h-11 md:min-h-0 text-sm md:text-[0.6875em] font-semibold text-blue-700 dark:text-blue-300 hover:underline"
                >
                  {expanded[key] ? "Show fewer" : `All ${ids.length}`}
                </button>
              )}
            </div>
          </fieldset>
        );
      })}
      <p className="text-xs md:text-[0.6875em] text-slate-500 dark:text-slate-400 leading-snug">
        Filters cover documented training runs and variants. Select both to find
        a dataset and theory used together. Coverage is partial.
      </p>
    </div>
  );
}

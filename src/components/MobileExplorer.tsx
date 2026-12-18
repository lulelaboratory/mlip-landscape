import { useEffect, useRef, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";
import type { ModelNode } from "@/data/landscape";
import { datasetLabel } from "@/data/training";

// Keep the scroll position of the list behind each dialog. Native modal
// dialogs also handle focus containment and restore focus on dismissal.
export function MobileDialog({ title, onClose, children, footer }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 h-full supports-[height:100dvh]:h-[100dvh] max-h-none w-full max-w-none bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 p-0"
    >
      <div className="flex h-full flex-col" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 py-1.5 pl-4 pr-2">
          <h2 className="truncate font-semibold">{title}</h2>
          <button type="button" aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 space-y-4 [overflow-wrap:anywhere]">
          {children}
          {!footer && <div className="safe-bottom" />}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-slate-200 dark:border-slate-700 safe-bottom">
            <div className="flex items-center gap-3 px-4 py-2">{footer}</div>
          </div>
        )}
      </div>
    </dialog>
  );
}

export function MobileModelList({ models, appearance, onSelect, onReset }: {
  models: ModelNode[];
  appearance: (model: ModelNode) => { swatch: string; label: string };
  onSelect: (model: ModelNode) => void;
  onReset: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [models]);

  return (
    <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
      {models.length === 0 && (
        <div className="text-center py-12">
          <p className="font-semibold">No matching models</p>
          <button type="button" onClick={onReset} className="mt-3 min-h-11 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white">
            Clear search and filters
          </button>
        </div>
      )}
      {models.map((model, index) => {
        const { swatch, label } = appearance(model);
        // Showing the first item of each array side by side can imply
        // a dataset and theory match that no checkpoint actually uses.
        const ids = model.trainedDatasets ?? [];
        const levels = Array.from(new Set(model.levelsOfTheory?.map((level) => level.theory)));
        const data = ids.length > 1 ? `${ids.length} datasets` : ids.length ? datasetLabel(ids[0]) : null;
        const theory = levels.length > 1 ? `${levels.length} theories` : levels[0];
        return (
          <div key={model.id}>
            {models[index - 1]?.year !== model.year && (
              <h2 className="px-1 pt-4 pb-2 font-bold text-slate-700 dark:text-slate-200">{model.year}</h2>
            )}
            <button type="button" onClick={() => onSelect(model)} aria-haspopup="dialog"
              className="mb-2 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm active:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:active:bg-slate-800">
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="font-semibold leading-snug">{model.label}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${swatch}`} />{label}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">{model.author}</span>
                {(data || theory) && (
                  <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
                    {data && <span className="rounded-md bg-blue-50 px-2 py-1 text-blue-800 dark:bg-blue-950 dark:text-blue-200">{data}</span>}
                    {theory && <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{theory}</span>}
                  </span>
                )}
              </span>
              <ChevronRight size={17} className="shrink-0 text-slate-400" aria-hidden />
            </button>
          </div>
        );
      })}
      <div className="safe-bottom" />
    </div>
  );
}

// The same controls live in a floating desktop panel or in a phone dialog
// with an always-visible result count and a separate scrolling region.
export function ExplorerFilters({ mobile, count, onClear, onClose, children }: {
  mobile: boolean;
  count: number;
  onClear: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!mobile) {
    return (
      <div className="absolute z-20 top-4 left-4 w-72 lg:w-80 bg-white/90 dark:bg-slate-900/85 backdrop-blur p-3 rounded-xl shadow-xl dark:shadow-slate-950/50 border border-slate-200 dark:border-slate-800 max-h-[calc(100vh-8rem)] supports-[height:100dvh]:max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain">
        {children}
      </div>
    );
  }
  return (
    <MobileDialog title="Filters" onClose={onClose} footer={
      <>
        <button type="button" onClick={onClear} className="min-h-11 px-2 text-sm font-semibold">Clear filters</button>
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white">
          Show {count} {count === 1 ? "model" : "models"}
        </button>
      </>
    }>
      {children}
    </MobileDialog>
  );
}

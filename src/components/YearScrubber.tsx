"use client";

import React from "react";
import { History, Pause, Play, X } from "lucide-react";

// "As of year" scrubber for the landscape map. Purely presentational: the
// explorer owns the cutoff and the playback timer, this renders the controls.
//
// The slider steps through the catalogue's *release years* (years that have at
// least one model), not every calendar year. Empty years would only add frames
// where nothing happens, and the timeline layout already collapses them the
// same way. The last stop means "no cutoff": the full, present-day map.
export type YearScrubberProps = {
  /** Distinct release years in the catalogue, ascending. */
  years: number[];
  /** Current cutoff year, or null for "show everything". */
  cutoff: number | null;
  onChange: (cutoff: number | null) => void;
  playing: boolean;
  onTogglePlay: () => void;
  /** Models released up to and including the cutoff. */
  visibleCount: number;
  totalCount: number;
  /** Models released in the cutoff year itself (the ones highlighted). */
  addedCount: number;
  compact?: boolean;
};

export default function YearScrubber({
  years,
  cutoff,
  onChange,
  playing,
  onTogglePlay,
  visibleCount,
  totalCount,
  addedCount,
  compact = false,
}: YearScrubberProps) {
  if (years.length < 2) return null;

  const lastIdx = years.length - 1;
  const idx = cutoff === null ? lastIdx : Math.max(0, years.indexOf(cutoff));
  const first = years[0];
  const last = years[lastIdx];
  const isAll = cutoff === null;

  const valueText = isAll
    ? `All years, ${totalCount} models`
    : `Up to ${cutoff}: ${visibleCount} of ${totalCount} models, ${addedCount} released in ${cutoff}`;

  return (
    <div
      role="group"
      aria-label="Map history: show the landscape as of a given year"
      className="pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 backdrop-blur shadow-xl dark:shadow-slate-950/50 px-2.5 py-2 sm:px-3"
    >
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={
          playing
            ? "Pause the history animation"
            : isAll
              ? `Play the history of the field from ${first}`
              : `Resume the history animation from ${cutoff}`
        }
        title={playing ? "Pause" : "Watch the field grow, year by year"}
        className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-500 dark:hover:bg-blue-400 shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
      >
        {playing ? (
          <Pause size={16} aria-hidden="true" fill="currentColor" />
        ) : (
          <Play size={16} aria-hidden="true" fill="currentColor" className="ml-0.5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        {!compact && (
          <div className="flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-0.5">
            <History size={11} aria-hidden="true" />
            History
          </div>
        )}
        <input
          type="range"
          min={0}
          max={lastIdx}
          step={1}
          value={idx}
          onChange={(e) => {
            const next = Number(e.target.value);
            onChange(next >= lastIdx ? null : years[next]);
          }}
          aria-label="Show models released up to year"
          aria-valuetext={valueText}
          className="block w-full h-5 mb-1 cursor-pointer rounded accent-blue-600 dark:accent-blue-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 dark:focus-visible:ring-blue-700"
        />
        <div
          className="flex justify-between text-[0.625rem] font-mono text-slate-400 dark:text-slate-500 leading-none"
          aria-hidden="true"
        >
          <span>{first}</span>
          <span>{last}</span>
        </div>
      </div>

      <div
        className="shrink-0 text-right tabular-nums"
        aria-live={playing ? "off" : "polite"}
      >
        <div className="text-[1.125rem] sm:text-[1.25rem] font-bold leading-none text-slate-800 dark:text-slate-100">
          {isAll ? "All" : cutoff}
        </div>
        <div className="mt-1 text-[0.6875rem] leading-none text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {isAll ? (
            `${totalCount} models`
          ) : (
            <>
              {visibleCount}/{totalCount}
              {addedCount > 0 && (
                <span
                  className="ml-1 inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300"
                  title={`${addedCount} released in ${cutoff} (highlighted on the map)`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />+
                  {addedCount}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {!isAll && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Show all years"
          title="Show all years"
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

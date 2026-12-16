import { useState, type RefObject } from "react";
import { formatDate } from "@/lib/dates";
import type { Analysis, CheckedItem } from "@/lib/types";

function countdown(isoDate: string) {
  const now = new Date();
  const days = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
  if (days < 0) return "This date has passed";
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `${days} days left`;
}

type Props = {
  analysis: Analysis;
  letter: string;
  activeId: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onSelect: (id: string) => void;
  onDownload: () => void;
  onReset: () => void;
};

export function Results({ analysis, letter, activeId, headingRef, onSelect, onDownload, onReset }: Props) {
  const [done, setDone] = useState<string[]>([]);
  const toggle = (id: string) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const steps = analysis.items.filter((i) => i.kind !== "document");
  const documents = analysis.items.filter((i) => i.kind === "document");

  const row = (item: CheckedItem) => {
    const open = activeId === item.id;
    return (
      <li key={item.id} className="flex gap-3 border-t border-rule py-4">
        <input
          type="checkbox"
          checked={done.includes(item.id)}
          onChange={() => toggle(item.id)}
          aria-label={`Done: ${item.title}`}
          className="mt-1 size-5 shrink-0 accent-action"
        />
        <div className="min-w-0 flex-1">
          {item.date && (
            <p className="font-bold">
              {formatDate(item.date)} <span className="ml-1 font-normal text-soft">{countdown(item.date)}</span>
            </p>
          )}
          <p className={done.includes(item.id) ? "text-soft line-through" : ""}>{item.title}</p>
          {item.warnings.length > 0 && (
            <div className="mt-2 rounded-md bg-checkbg px-3 py-2 text-check">
              <p className="font-bold">Check this yourself</p>
              {item.warnings.map((w) => <p key={w}>{w}</p>)}
            </div>
          )}
          {item.span && (
            <button type="button" onClick={() => onSelect(item.id)} aria-expanded={open} className="mt-1 min-h-11 font-semibold text-action underline underline-offset-4 lg:min-h-8">
              {open ? "Hide the line" : "Show me the line"}
            </button>
          )}
          {item.span && open && (
            <blockquote className="mt-1 font-letter">
              <span className="bg-marker">{letter.slice(item.span.start, item.span.end)}</span>
            </blockquote>
          )}
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="mb-3 text-xl font-bold outline-none">What you need to do</h2>
      {analysis.engine === "rules" && (
        <p className="mb-3 rounded-md border border-rule px-3 py-2 text-soft">Basic mode: simple rules read this letter, not AI, so check the whole letter for anything missed.</p>
      )}
      <p className="mb-5 text-lg">{analysis.summary}</p>
      {analysis.summaryWarnings.length > 0 && (
        <div className="mb-5 rounded-md bg-checkbg px-3 py-2 text-check">
          <p className="font-bold">Check this summary yourself</p>
          {analysis.summaryWarnings.map((w) => <p key={w}>{w}</p>)}
        </div>
      )}
      {steps.length > 0 && <ul className="border-b border-rule">{steps.map(row)}</ul>}
      {documents.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 text-lg font-bold">Documents to prepare</h3>
          <ul className="border-b border-rule">{documents.map(row)}</ul>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {analysis.items.some((i) => i.date) && (
          <button type="button" onClick={onDownload} className="min-h-11 rounded-md bg-action px-4 font-bold text-white hover:bg-ink">Download dates for my calendar</button>
        )}
        <button type="button" onClick={onReset} className="min-h-11 rounded-md border border-rule bg-white px-4 font-bold text-action hover:border-action">Edit or change letter</button>
      </div>
    </section>
  );
}

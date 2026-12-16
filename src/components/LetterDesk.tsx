"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { toCalendar } from "@/lib/ics";
import { samples } from "@/lib/samples";
import { MAX_LETTER_LENGTH, MIN_LETTER_LENGTH, type Analysis } from "@/lib/types";
import { LetterView } from "./LetterView";
import { Results } from "./Results";

export function LetterDesk() {
  const [letter, setLetter] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (analysis) resultsHeading.current?.focus();
  }, [analysis]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = letter.trim();
    if (text.length < MIN_LETTER_LENGTH) {
      setError("Paste a bit more of the letter, or try a sample.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: text }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setLetter(text);
      setActiveId(null);
      setAnalysis(data);
    } catch (e) {
      const offline = e instanceof TypeError || e instanceof SyntaxError;
      setError(!offline && e instanceof Error && e.message ? e.message : "We couldn't reach ClearLetter. Check your connection, then try again.");
    } finally {
      setLoading(false);
    }
  }

  function select(id: string) {
    const next = activeId === id ? null : id;
    setActiveId(next);
    // On small screens the quote opens under the item, so the page stays put.
    if (next && window.matchMedia("(min-width: 1024px)").matches) {
      document.querySelector(`mark[data-items~="${next}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function downloadCalendar() {
    if (!analysis) return;
    const url = URL.createObjectURL(new Blob([toCalendar(analysis.items)], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "letter-dates.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (analysis) {
    return (
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Results
          analysis={analysis}
          letter={letter}
          activeId={activeId}
          headingRef={resultsHeading}
          onSelect={select}
          onDownload={downloadCalendar}
          onReset={() => setAnalysis(null)}
        />
        <LetterView letter={letter} items={analysis.items} activeId={activeId} />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-3xl" noValidate>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-soft">Try a made-up letter:</span>
        {samples.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => { setLetter(s.text); setError(""); }}
            className="min-h-11 rounded-md border border-rule bg-white px-3 font-semibold text-action hover:border-action"
          >
            {s.label}
          </button>
        ))}
      </div>
      <label htmlFor="letter" className="mb-2 block font-bold">Your letter</label>
      <textarea
        id="letter"
        value={letter}
        onChange={(e) => setLetter(e.target.value)}
        maxLength={MAX_LETTER_LENGTH}
        rows={13}
        aria-describedby="letter-help letter-error"
        aria-invalid={Boolean(error)}
        placeholder="Dear Student, ..."
        className="block w-full resize-y rounded-md border border-rule bg-white p-4 font-letter text-lg leading-relaxed placeholder:text-soft sm:p-6"
      />
      <p id="letter-help" className="mt-2 text-soft">
        Remove passport, student and bank numbers first. Your letter may be sent to Claude, an AI service from Anthropic, to be read. ClearLetter doesn&apos;t save it.
      </p>
      <p id="letter-error" role="alert" className="mt-2 font-semibold text-check">{error}</p>
      <button type="submit" disabled={loading} className="mt-4 min-h-12 rounded-md bg-action px-6 text-lg font-bold text-white hover:bg-ink disabled:opacity-60">
        {loading ? "Reading your letter…" : "Explain this letter"}
      </button>
    </form>
  );
}

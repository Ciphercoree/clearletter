import type { CheckedItem } from "@/lib/types";

/** Shows the original letter, marking every line that an answer came from. */
export function LetterView({ letter, items, activeId }: { letter: string; items: CheckedItem[]; activeId: string | null }) {
  const spans = items.flatMap((i) => (i.span ? [{ id: i.id, ...i.span }] : []));
  const edges = [...new Set([0, letter.length, ...spans.flatMap((s) => [s.start, s.end])])].sort((a, b) => a - b);

  return (
    <section aria-labelledby="letter-heading" className="lg:sticky lg:top-6">
      <h2 id="letter-heading" className="mb-3 text-xl font-bold">Your letter</h2>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="letter-heading"
        className="overflow-y-auto whitespace-pre-wrap break-words rounded-sm bg-white p-6 font-letter text-[1.05rem] leading-relaxed shadow-[0_1px_3px_#14213d33] sm:p-10 lg:max-h-[80vh]"
      >
        {edges.slice(0, -1).map((start, i) => {
          const end = edges[i + 1];
          const ids = spans.filter((s) => s.start <= start && s.end >= end).map((s) => s.id);
          const text = letter.slice(start, end);
          return ids.length ? (
            <mark key={start} data-items={ids.join(" ")} data-active={activeId !== null && ids.includes(activeId)}>{text}</mark>
          ) : (
            <span key={start}>{text}</span>
          );
        })}
      </div>
    </section>
  );
}

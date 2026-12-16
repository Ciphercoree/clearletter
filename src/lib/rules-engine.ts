import { findDates } from "./dates";
import type { Draft } from "./types";

/**
 * A rule-based reader, used when there is no AI key or the AI can't answer.
 * It only spots common English phrasing, so the interface labels it as basic mode.
 */
const DEADLINE = /\b(by|before|no later than|not later than|deadline|due|until|on or before)\b/i;
const ACTION = /\b(must|required to|please|need to|should)\b/i;
const LEAD_IN = /^(?:please|you are (?:hereby )?required to|you (?:must|should|need to)|students (?:must|should|are required to)|recipients must)\s+/i;

function toTitle(line: string) {
  const t = line.replace(/^[-•*]\s*/, "").replace(LEAD_IN, "").replace(/^not\s+/i, "Do not ").replace(/[.;:]$/, "").trim();
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 300);
}

function toLines(letter: string) {
  return letter
    .split(/\n+/)
    .flatMap((l) => (/^\s*[-•*]/.test(l) ? [l] : l.split(/(?<=[.!?])\s+(?=[A-Z])/)))
    .map((l) => l.trim())
    .filter((l) => l.length >= 8);
}

export function rulesEngine(letter: string): Draft {
  const items: Draft["items"] = [];
  for (const line of toLines(letter)) {
    if (items.length === 40) break;
    const quote = line.slice(0, 1000);
    if (/^[-•*]/.test(line)) {
      items.push({ kind: "document", title: toTitle(line), date: null, quote });
      continue;
    }
    if (line.endsWith(":") || !ACTION.test(line)) continue;
    const dates = findDates(line);
    const date = dates.find((d) => d.candidates.length === 1)?.candidates[0] ?? null;
    items.push({ kind: dates.length && DEADLINE.test(line) ? "deadline" : "action", title: toTitle(line), date, quote });
  }

  const count = (k: string) => items.filter((i) => i.kind === k).length;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const summary = items.length
    ? `This letter asks something of you. We found ${plural(count("deadline"), "deadline")}, ${plural(count("action"), "other thing")} to do or know, and ${plural(count("document"), "item")} on its document list.`
    : "We didn't find any clear instructions or deadlines. Read the letter yourself, and ask the office if you're unsure.";
  return { summary, items };
}

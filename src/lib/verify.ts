import { findDates, formatDate } from "./dates";
import type { CheckedItem, Draft } from "./types";

const MIN_QUOTE_LENGTH = 8;

/** Lowercases, straightens quotes and collapses spaces, remembering original positions. */
function normalise(text: string) {
  let out = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/\s/.test(c)) {
      if (out === "" || out.endsWith(" ")) continue;
      c = " ";
    } else if ("‘’".includes(c)) c = "'";
    else if ("“”".includes(c)) c = '"';
    else if ("–—".includes(c)) c = "-";
    const lower = c.toLowerCase();
    out += lower.length === 1 ? lower : c;
    map.push(i);
  }
  return { out, map };
}

export function locateQuote(letter: string, quote: string) {
  const l = normalise(letter);
  const q = normalise(quote).out.trim();
  if (q.length < MIN_QUOTE_LENGTH) return null;
  const at = l.out.indexOf(q);
  if (at === -1) return null;
  return { start: l.map[at], end: l.map[at + q.length - 1] + 1 };
}

const numbersIn = (text: string) =>
  (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replaceAll(",", ""))));

/** Catches amounts, dates and counts that appear in an answer but nowhere in the letter. */
export function checkNumbers(letter: string, text: string): string[] {
  const known = new Set(numbersIn(letter));
  const unknown = [...new Set(numbersIn(text))].filter((n) => !known.has(n));
  return unknown.length ? [`We couldn't find ${unknown.map((n) => `"${n}"`).join(" or ")} in your letter.`] : [];
}

const VAGUE = /\b(as soon as possible|at your earliest convenience|promptly|in due course|without delay|immediately)\b/i;

export function checkDraft(letter: string, draft: Draft): CheckedItem[] {
  const items = draft.items.map((item, i): CheckedItem => {
    const base = { id: `item-${i}`, kind: item.kind, title: item.title };
    const span = locateQuote(letter, item.quote);
    if (!span) {
      return { ...base, date: null, span: null, warnings: ["We couldn't find this in your letter."] };
    }

    const source = letter.slice(span.start, span.end);
    const dates = findDates(source);
    const warnings = checkNumbers(letter, item.title);
    let date: string | null = null;

    if (item.date && dates.some((d) => d.candidates.length === 1 && d.candidates[0] === item.date)) {
      date = item.date;
    } else if (item.date && !dates.some((d) => d.candidates.length > 1 || d.missingYear)) {
      warnings.push("The suggested date isn't in this line of your letter.");
    }
    for (const d of dates) {
      if (d.candidates.length > 1) {
        warnings.push(`"${d.raw}" could mean ${d.candidates.map(formatDate).join(" or ")}. Ask which one is right.`);
      } else if (d.missingYear) {
        warnings.push(`"${d.raw}" has no year. Confirm it with the office.`);
      }
    }
    const vague = source.match(VAGUE);
    if (vague && dates.length === 0) {
      warnings.push(`"${vague[0]}" isn't an exact date. Ask for one.`);
    } else if (item.kind === "deadline" && dates.length === 0) {
      warnings.push("This line doesn't give a date.");
    }
    return { ...base, date, span, warnings };
  });

  // An unclear date sorts by its earliest reading, so it can't hide below later ones.
  const sortKey = (i: CheckedItem) => {
    if (i.kind === "document") return "z";
    if (i.date || !i.span) return i.date ?? "y";
    return findDates(letter.slice(i.span.start, i.span.end)).flatMap((d) => d.candidates).sort()[0] ?? "y";
  };
  return items.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}

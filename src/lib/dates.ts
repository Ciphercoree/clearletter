export type FoundDate = {
  raw: string;
  /** Every calendar date the text could mean. One entry means it is clear. */
  candidates: string[];
  missingYear: boolean;
};

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

function iso(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  const real = d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  return real ? d.toISOString().slice(0, 10) : null;
}

const monthNumber = (name: string) =>
  MONTHS.findIndex((m) => m.startsWith(name.toLowerCase().slice(0, 3))) + 1;

export function findDates(text: string): FoundDate[] {
  const found: (FoundDate & { at: number })[] = [];
  const add = (m: RegExpMatchArray, dates: (string | null)[], missingYear = false) => {
    const candidates = [...new Set(dates.filter((d): d is string => d !== null))];
    if (candidates.length || missingYear) {
      found.push({ raw: m[0].trim(), candidates, missingYear, at: m.index ?? 0 });
    }
  };

  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    add(m, [iso(+m[1], +m[2], +m[3])]);
  }
  // 03/02/2027 can be 3 February or 2 March, so keep both readings.
  for (const m of text.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g)) {
    add(m, [iso(+m[3], +m[2], +m[1]), iso(+m[3], +m[1], +m[2])]);
  }
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${MONTH}(?:,?\\s+(\\d{4}))?\\b`, "gi"))) {
    add(m, m[3] ? [iso(+m[3], monthNumber(m[2]), +m[1])] : [], !m[3]);
  }
  for (const m of text.matchAll(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+(\\d{4}))?\\b`, "gi"))) {
    add(m, m[3] ? [iso(+m[3], monthNumber(m[1]), +m[2])] : [], !m[3]);
  }

  return found.sort((a, b) => a.at - b.at).map(({ raw, candidates, missingYear }) => ({ raw, candidates, missingYear }));
}

export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

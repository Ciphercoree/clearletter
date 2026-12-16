import type { CheckedItem } from "./types";

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (isoDate: string) => isoDate.replaceAll("-", "");

/** Calendar lines are limited to 75 bytes, so longer ones continue on the next line. */
function fold(line: string) {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 73) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

export function toCalendar(items: CheckedItem[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const events = items.filter((i) => i.date).flatMap((i) => {
    const next = new Date(`${i.date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return [
      "BEGIN:VEVENT",
      `UID:${stamp}-${i.id}@clearletter`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(i.date!)}`,
      `DTEND;VALUE=DATE:${compact(next.toISOString().slice(0, 10))}`,
      `SUMMARY:${escapeText(i.title)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-P3D",
      `DESCRIPTION:${escapeText(i.title)}`,
      "END:VALARM",
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClearLetter//EN", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

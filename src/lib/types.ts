import { z } from "zod";

export const MAX_LETTER_LENGTH = 8000;
export const MIN_LETTER_LENGTH = 40;

/** What an engine (the AI, or the demo rules) proposes. Nothing here is trusted yet. */
export const draftSchema = z.object({
  summary: z.string().min(1).max(1200),
  items: z
    .array(
      z.object({
        kind: z.enum(["deadline", "action", "document"]),
        title: z.string().min(1).max(300),
        date: z.string().nullable(),
        quote: z.string().max(1000),
      }),
    )
    .max(40),
});

export type Draft = z.infer<typeof draftSchema>;
export type ItemKind = Draft["items"][number]["kind"];

export type CheckedItem = {
  id: string;
  kind: ItemKind;
  title: string;
  /** ISO date, present only when the letter itself supports it. */
  date: string | null;
  /** Where the quote sits in the original letter, or null if it isn't there. */
  span: { start: number; end: number } | null;
  /** Reasons the reader should check this item. Empty means verified. */
  warnings: string[];
};

export type Analysis = {
  engine: "rules" | "claude";
  summary: string;
  summaryWarnings: string[];
  items: CheckedItem[];
};

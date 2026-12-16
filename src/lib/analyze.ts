import Anthropic from "@anthropic-ai/sdk";
import { claudeEngine } from "./claude-engine";
import { rulesEngine } from "./rules-engine";
import { samples } from "./samples";
import { draftSchema, type Analysis, type Draft } from "./types";
import { checkDraft, checkNumbers } from "./verify";

type Engine = (letter: string) => Promise<Draft>;

/** AI answers for the built-in samples only, so repeat demos cost nothing. Real letters are never kept. */
const sampleDrafts = new Map<string, Draft>();

async function readWithAI(letter: string, engine: Engine) {
  const saved = sampleDrafts.get(letter);
  if (saved) return saved;
  const draft = draftSchema.parse(await engine(letter));
  if (samples.some((s) => s.text === letter)) sampleDrafts.set(letter, draft);
  return draft;
}

/** Runs an engine, then checks what it says against the letter. Falls back to simple rules if the AI can't answer. */
export async function analyze(
  letter: string,
  ai: Engine | null = process.env.ANTHROPIC_API_KEY ? claudeEngine : null,
): Promise<Analysis> {
  let engine: Analysis["engine"] = "rules";
  let draft: Draft | null = null;
  if (ai) {
    try {
      draft = await readWithAI(letter, ai);
      engine = "claude";
    } catch (e) {
      // Log only the kind of error: messages could contain parts of the letter.
      console.error("AI reading failed, using rules:", e instanceof Anthropic.APIError ? `API status ${e.status ?? "none (connection or timeout)"}` : "unusable answer");
    }
  }
  draft ??= draftSchema.parse(rulesEngine(letter));
  return {
    engine,
    summary: draft.summary,
    // The rules' summary only counts items, so its numbers aren't from the letter.
    summaryWarnings: engine === "claude" ? checkNumbers(letter, draft.summary) : [],
    items: checkDraft(letter, draft),
  };
}

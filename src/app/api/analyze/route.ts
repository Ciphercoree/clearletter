import { z } from "zod";
import { analyze } from "@/lib/analyze";
import { allowRequest } from "@/lib/rate-limit";
import { MAX_LETTER_LENGTH, MIN_LETTER_LENGTH } from "@/lib/types";

/** Leaves room for one AI attempt and one retry (25 seconds each). */
export const maxDuration = 60;

const bodySchema = z.object({ letter: z.string().trim().min(MIN_LETTER_LENGTH).max(MAX_LETTER_LENGTH) });
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!allowRequest(visitor)) return fail("Too many letters in a short time. Wait a minute, then try again.", 429);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_LETTER_LENGTH * 6) {
    return fail("That letter is too long. Paste the most important part.", 413);
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return fail(`Paste a letter between ${MIN_LETTER_LENGTH} and ${MAX_LETTER_LENGTH} characters.`, 400);
  }
  try {
    return Response.json(await analyze(body.data.letter), { headers: { "Cache-Control": "no-store" } });
  } catch {
    // Never log the letter itself.
    console.error("Letter analysis failed");
    return fail("We couldn't read that letter. Try again in a moment.", 500);
  }
}

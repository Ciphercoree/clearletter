import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { analyze } from "./analyze";
import { claudeEngine } from "./claude-engine";
import { findDates } from "./dates";
import { toCalendar } from "./ics";
import { allowRequest } from "./rate-limit";
import { samples } from "./samples";
import { checkDraft, checkNumbers, locateQuote } from "./verify";

const letter = "Dear Student,\nYou must pay the   balance by 22 January 2027.\nBring “Form B7” with you.";
const draft = (quote: string, date: string | null = null) => ({
  summary: "s",
  items: [{ kind: "deadline" as const, title: "Pay", date, quote }],
});

describe("dates", () => {
  it.each([
    ["by 22 January 2027", ["2027-01-22"]],
    ["by January 22nd, 2027", ["2027-01-22"]],
    ["by 2027-01-22", ["2027-01-22"]],
    ["by 22/01/2027", ["2027-01-22"]],
    ["by 03/02/2027", ["2027-02-03", "2027-03-02"]],
    ["by 05/05/2027", ["2027-05-05"]],
  ])("reads %s", (text, expected) => expect(findDates(text)[0].candidates).toEqual(expected));
  it("rejects impossible dates", () => expect(findDates("31 February 2027")).toEqual([]));
  it("notices a missing year", () => expect(findDates("by 30 June.")[0].missingYear).toBe(true));
  it("doesn't read a month and year as a day", () => expect(findDates("in January 2027")).toEqual([]));
});

describe("source checking", () => {
  it("finds a quote despite spacing and quote-mark differences", () => {
    const span = locateQuote(letter, 'pay the balance by 22 January 2027')!;
    expect(letter.slice(span.start, span.end)).toBe("pay the   balance by 22 January 2027");
    expect(locateQuote(letter, 'Bring "Form B7" with you.')).not.toBeNull();
  });
  it("flags an invented quote and drops its date", () => {
    const [item] = checkDraft(letter, draft("You must pay by 1 January 2027.", "2027-01-01"));
    expect(item.span).toBeNull();
    expect(item.date).toBeNull();
    expect(item.warnings).toHaveLength(1);
  });
  it("flags a wrong date attached to a real quote", () => {
    const [item] = checkDraft(letter, draft("You must pay the balance by 22 January 2027.", "2027-01-29"));
    expect(item.date).toBeNull();
    expect(item.warnings[0]).toMatch(/isn't in this line/);
  });
  it("accepts a supported date", () => {
    const [item] = checkDraft(letter, draft("You must pay the balance by 22 January 2027.", "2027-01-22"));
    expect(item).toMatchObject({ date: "2027-01-22", warnings: [] });
  });
  it("never picks a side on an ambiguous date", () => {
    const [item] = checkDraft("Submit the form by 03/02/2027.", draft("Submit the form by 03/02/2027.", "2027-02-03"));
    expect(item.date).toBeNull();
    expect(item.warnings[0]).toMatch(/3 February 2027 or 2 March 2027/);
  });
  it("sorts an unclear date by its earliest reading", () => {
    const text = "Submit the form by 03/02/2027.\nAttend the briefing on 10 February 2027.";
    const items = checkDraft(text, {
      summary: "s",
      items: [
        { kind: "action", title: "Briefing", date: "2027-02-10", quote: "Attend the briefing on 10 February 2027." },
        { kind: "deadline", title: "Form", date: null, quote: "Submit the form by 03/02/2027." },
      ],
    });
    expect(items.map((i) => i.title)).toEqual(["Form", "Briefing"]);
  });
  it("rejects quotes too short to mean anything", () => expect(locateQuote(letter, "you")).toBeNull());
});

describe("number checking", () => {
  it("accepts the same amount written differently", () => expect(checkNumbers("Pay RM1,850.00 now", "Pay RM1850")).toEqual([]));
  it("flags an amount the letter never mentions", () => {
    const [item] = checkDraft(letter, { summary: "s", items: [{ kind: "action", title: "Pay RM500", date: null, quote: "You must pay the balance" }] });
    expect(item.warnings).toEqual(['We couldn\'t find "500" in your letter.']);
  });
});

describe("AI engine", () => {
  const good = draft("You must pay the balance by 22 January 2027.", "2027-01-22");
  const fakeClient = (reply: object) => {
    const parse = vi.fn().mockResolvedValue(reply);
    return { parse, client: { beta: { messages: { parse } } } as unknown as Anthropic };
  };

  it("sends the letter as marked material and returns the draft", async () => {
    const { parse, client } = fakeClient({ stop_reason: "end_turn", parsed_output: good });
    expect(await claudeEngine(letter, client)).toEqual(good);
    expect(parse.mock.calls[0][0].messages[0].content).toBe(`<letter>\n${letter}\n</letter>`);
  });
  it.each(["refusal", "max_tokens"])("rejects a %s reply", async (stop_reason) => {
    const { client } = fakeClient({ stop_reason, parsed_output: good });
    await expect(claudeEngine(letter, client)).rejects.toThrow();
  });
  it("checks AI answers against the letter", async () => {
    const result = await analyze(letter, async () => ({ ...draft("Pay RM900 by 1 March 2027.", "2027-03-01"), summary: "You owe RM900." }));
    expect(result.engine).toBe("claude");
    expect(result.items[0]).toMatchObject({ date: null, span: null });
    expect(result.summaryWarnings).toHaveLength(1);
  });
  it("falls back to rules without logging the letter", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await analyze(letter, async () => { throw new Error(letter); });
    expect(result.engine).toBe("rules");
    expect(JSON.stringify(log.mock.calls)).not.toContain("balance");
    log.mockRestore();
  });
  it("reuses AI answers for samples but never for real letters", async () => {
    const ai = vi.fn(async () => good);
    for (const text of [samples[2].text, samples[2].text, letter, letter]) await analyze(text, ai);
    expect(ai).toHaveBeenCalledTimes(3);
  });
});

describe("samples", () => {
  it.each(samples.map((s) => [s.id, s.text]))("%s: every item traces to the letter", async (_, text) => {
    const result = await analyze(text, null);
    expect(result.items.length).toBeGreaterThan(3);
    expect(result.items.every((i) => i.span)).toBe(true);
  });
  it("finds both university deadlines in order", async () => {
    const { items } = await analyze(samples[0].text, null);
    expect(items.filter((i) => i.date).map((i) => i.date)).toEqual(["2027-01-15", "2027-01-22"]);
    expect(items.filter((i) => i.kind === "document")).toHaveLength(3);
  });
});

it("writes an all-day calendar event", () => {
  const ics = toCalendar(checkDraft(letter, draft("You must pay the balance by 22 January 2027.", "2027-01-22")));
  expect(ics).toContain("DTSTART;VALUE=DATE:20270122\r\n");
  expect(ics).toContain("DTEND;VALUE=DATE:20270123\r\n");
});

it("limits repeated requests", () => {
  const results = Array.from({ length: 11 }, () => allowRequest("test", 0));
  expect(results.filter(Boolean)).toHaveLength(10);
  expect(allowRequest("test", 60_001)).toBe(true);
});

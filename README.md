# ClearLetter

Paste an official letter and see what to do and by when, with the exact line behind every answer.

Made for people who get formal letters they don't fully understand, such as international students dealing with fees, visas and scholarships.

## What it does

- Turns a letter into a short summary, a checklist and a list of documents to prepare.
- Shows the exact line of the letter behind each item.
- Warns about unclear dates, missing years and vague wording such as "as soon as possible".
- Downloads the confirmed dates as a calendar file.

## Why it's different

AI can sound right and be wrong, so code checks its answers against the letter before you see them (`src/lib/verify.ts`):

- **Quotes:** if an item's quote isn't in the letter, it is marked "Check this yourself" and its date is removed.
- **Dates:** a date is shown only if the quoted line contains it. Dates with two readings, such as 03/02/2027, are never guessed.
- **Numbers:** an amount or number that appears nowhere in the letter gets a warning.

**What it can't catch:** the checks can't tell if the AI missed something or explained a real line badly. The office that sent the letter has the final word. ClearLetter doesn't give legal or immigration advice.

## How it works

1. The browser sends the letter to `POST /api/analyze`.
2. Claude Opus 5.5 reads it and returns a summary and items in a fixed format (`src/lib/claude-engine.ts`).
3. The checks above run on the server.
4. If there is no API key, or the AI can't answer, simple rules read the letter instead (`src/lib/rules-engine.ts`). The page says when this happens.

## Run it

Needs Node.js 24.

```bash
npm install
npm run dev
```

Open http://localhost:3000. It works without a key, using the simple rules. To turn on the AI, copy `.env.example` to `.env.local` and add an Anthropic API key. AI use is billed to that account, so set a spend limit on it.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Privacy

The app doesn't save letters or write them to its logs. When AI is on, the letter is sent to Anthropic to be read, under Anthropic's own data terms. Remove ID and bank numbers before pasting. All sample letters and organisations are made up.

## Credits

Created by Musa Abdulkodir Olayiwola for SyntaxHacks 2026.

- **AI help:** the code, tests and documentation were written with Claude Code, an AI coding assistant.
- **AI in the app:** Claude Opus 5.5, through the Anthropic API.
- **Open source:** Next.js, React, Tailwind CSS, Zod, the Anthropic TypeScript SDK, Vitest and ESLint.
- **Fonts:** Atkinson Hyperlegible Next and Source Serif 4, from Google Fonts.

## Licence

[MIT](LICENSE)

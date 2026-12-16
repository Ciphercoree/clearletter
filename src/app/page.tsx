import { LetterDesk } from "@/components/LetterDesk";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-8 max-w-2xl">
        <p className="text-lg font-bold">ClearLetter</p>
        <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">What does this letter want from you?</h1>
        <p className="mt-3 text-lg text-soft">
          Paste an official letter. You&apos;ll get what to do and by when, with the exact line behind every answer.
        </p>
      </header>
      <main>
        <LetterDesk />
      </main>
      <footer className="mt-12 border-t border-rule pt-4 text-sm text-soft">
        ClearLetter can miss things and doesn&apos;t give legal or immigration advice. The office that sent your letter has the final word.
      </footer>
    </div>
  );
}

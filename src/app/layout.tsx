import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const ui = Atkinson_Hyperlegible_Next({ variable: "--font-ui", subsets: ["latin"] });
const source = Source_Serif_4({ variable: "--font-source", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ClearLetter: understand official letters",
  description: "Paste an official letter and see what to do and by when, with the exact line behind every answer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} ${source.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}

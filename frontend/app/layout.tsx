import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lexis - AI-Powered Congressional Bill Summarizer",
  description:
    "An advanced legal intelligence platform leveraging a fine-tuned mT5 transformer to distill complex Congressional bills into professional, structured summaries with real-time semantic metrics.",
  keywords: [
    "Congressional Bills",
    "Legal AI",
    "mT5 Transformer",
    "US Law Summarizer",
    "Legal Tech",
    "Lexis AI",
  ],
  authors: [{ name: "Ramsha Anwar" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

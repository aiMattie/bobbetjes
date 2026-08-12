import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://bobbetjes.nl";
const title = "Bobbetjes — Hét AI-Softwarebedrijf in 8-Bit Stijl";
const description =
  "Laat jouw software bouwen door het slimste AI-team! Ontmoet de bobbetjes, bespreek je project en kijk mee terwijl ze echte code, designs en documenten opleveren. Geen account nodig.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | Bobbetjes",
  },
  description,
  keywords: [
    "AI",
    "software development",
    "8-bit",
    "simulation game",
    "bobbetjes",
    "AI agents",
    "code generation",
    "pixel art",
    "browser game",
  ],
  authors: [{ name: "MHard" }],
  creator: "MHard",
  openGraph: {
    type: "website",
    locale: "nl_NL",
    url: siteUrl,
    siteName: "Bobbetjes",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

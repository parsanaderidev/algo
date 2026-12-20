import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SITE_CONFIG } from "@/lib/config";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://algo-builder.vercel.app",
  ),
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  keywords: [
    "algorithm builder",
    "flowchart builder",
    "pseudocode editor",
    "algorithm visualizer",
    "flowchart generator",
  ],
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    type: "website",
    siteName: SITE_CONFIG.name,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  },
};

const INIT_PREFERENCES_SCRIPT = `
try {
  var saved = localStorage.getItem("color-scheme");
  if (saved === "light" || saved === "dark") {
    document.querySelector('meta[name="color-scheme"]').setAttribute("content", saved);
  }
} catch (e) {}
`.trim();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{ __html: INIT_PREFERENCES_SCRIPT }}
        />
      </head>
      <body className="min-h-dvh flex flex-col selection:bg-[var(--accent-subtle)] selection:text-[var(--accent)]">
        {children}
      </body>
    </html>
  );
}

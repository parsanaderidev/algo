import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Vazirmatn,
} from "next/font/google";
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

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://algoorithm.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  alternates: {
    canonical: "/",
  },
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
    url: "/",
    type: "website",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: SITE_CONFIG.title,
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: ["/og.png"],
  },
};

const INIT_PREFERENCES_SCRIPT = `
try {
  var saved = localStorage.getItem("color-scheme");
  if (saved === "light" || saved === "dark") {
    document.querySelector('meta[name="color-scheme"]').setAttribute("content", saved);
  }
  var lang = localStorage.getItem("algo-lang");
  if (lang === "fa") {
    document.documentElement.lang = "fa";
    document.documentElement.dir = "rtl";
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
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} ${vazirmatn.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/AmirAbbasVafaee/persian-fonts-cdn@main/css/peyda.css"
        />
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

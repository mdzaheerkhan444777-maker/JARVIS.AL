import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const siteTitle = "J.A.R.V.I.S. — Personal Voice Assistant";
const siteDescription =
  "Meet J.A.R.V.I.S., a voice-first personal assistant for quick commands, time checks, and approved web apps with spoken responses.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "J.A.R.V.I.S.",
  title: { default: siteTitle, template: "%s | J.A.R.V.I.S." },
  description: siteDescription,
  keywords: ["J.A.R.V.I.S.", "voice assistant", "personal assistant", "voice commands"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "J.A.R.V.I.S.",
    title: siteTitle,
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

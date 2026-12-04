import type { Metadata, Viewport } from "next";
import "@/styles/fonts";
import "@/styles/index.css";
import { Boot } from "@/components/tola/Boot";
import { MotionProvider } from "@/motion/MotionProvider";
import { QueryProvider } from "@/motion/QueryProvider";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: "Tola · Two signatures on every gram",
  description:
    "Dual-signed gold job-work ledger for Indian jewellers and karigars. Weighed on a stamped Class II balance, spoken in his language, signed by both.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    title: "Tola · Two signatures on every gram",
    description:
      "Dual-signed gold job-work ledger for Indian jewellers and karigars. Scale-captured milligrams, Indic voice read-back, Ed25519 + SHA-256 chain, and consented Work Passport.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Tola — Two signatures on every gram" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tola · Two signatures on every gram",
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Tola",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0f" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="overflow-x-clip font-sans">
      <body className="min-h-dvh overflow-x-clip bg-[var(--bg)] text-[var(--ink)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <QueryProvider>
          <MotionProvider>
            <Boot />
            {children}
          </MotionProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

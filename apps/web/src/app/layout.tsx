import type { Metadata, Viewport } from "next";
import "@/styles/fonts";
import "@/styles/index.css";
import { Boot } from "@/components/tola/Boot";
import { MotionProvider } from "@/motion/MotionProvider";
import { QueryProvider } from "@/motion/QueryProvider";

export const metadata: Metadata = {
  title: "Tola · Two signatures on every gram",
  description:
    "Dual-signed gold job-work ledger for Indian jewellers and karigars. Weighed on a stamped Class II balance, spoken in his language, signed by both.",
  manifest: "/manifest.json",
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

import type { Metadata, Viewport } from "next";
import "@/styles/fonts";
import "@/styles/index.css";
import { Boot } from "@/components/tola/Boot";
import { MotionProvider } from "@/motion/MotionProvider";
import { QueryProvider } from "@/motion/QueryProvider";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("tola-theme")||"dark";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=d?"dark":"light";var e=document.documentElement;e.classList.toggle("dark",d);e.classList.toggle("light",!d);e.dataset.theme=r;e.style.colorScheme=r;}catch(err){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: "Tola: Two signatures on every gram",
  description:
    "Dual-signed gold job-work ledger for Indian jewellers and karigars. Weighed on a stamped Class II balance, spoken in his language, signed by both.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Tola: Two signatures on every gram",
    description:
      "Dual-signed gold job-work ledger for Indian jewellers and karigars. Scale-captured milligrams, Indic voice read-back, Ed25519 + SHA-256 chain, and consented Work Passport.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Tola: Two signatures on every gram" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tola: Two signatures on every gram",
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Tola",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0f" },
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="dark overflow-x-clip font-sans"
      data-theme="dark"
      style={{ colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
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

import type { Metadata, Viewport } from "next";
import { PwaProvider } from "@/components/PwaManager";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ToastProvider";
import "./globals.css";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ??
  process.env.RENDER_EXTERNAL_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: "Ticked",
  title: "Ticked — Calm, Private Task & Focus Studio",
  description:
    "A calmer way to finish what matters. Natural-language capture, multi-line notes, My Day & Upcoming queues, Pomodoro Focus soundscapes, and Evening Shutdown — try live with zero sign-up.",
  openGraph: {
    type: "website",
    siteName: "Ticked",
    title: "Ticked — Calm, Private Task & Focus Studio",
    description:
      "Natural-language task capture, multi-line notes, built-in Pomodoro soundscapes, and Evening Shutdown. Try the interactive demo with no account required.",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "Ticked" }],
  },
  twitter: {
    card: "summary",
    title: "Ticked — Calm, Private Task & Focus Studio",
    description:
      "A calmer way to finish what matters. Try the interactive live demo with no sign-up required.",
    images: ["/icons/icon-512.png"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ticked",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F2EB" },
    { media: "(prefers-color-scheme: dark)", color: "#0C0B0A" },
  ],
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('ticked-theme') || localStorage.getItem('igyem-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-[100dvh] font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ember-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <PwaProvider>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </PwaProvider>
      </body>
    </html>
  );
}

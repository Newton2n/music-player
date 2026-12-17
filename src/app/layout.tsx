import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { auth } from "@/auth";
import { Providers } from "@/components/providers";
import { PlayerProvider } from "@/components/player/player-context";
import { AppShell } from "@/components/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Melody Online",
    template: "%s | Melody Online",
  },
  description:
    "Your music, online. Audio-first streaming PWA with background playback, Song/Video toggle, and lock-screen controls.",
  applicationName: "Melody Online",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Melody Online",
  },
  openGraph: {
    title: "Melody Online",
    description:
      "Your music, online. Audio-first streaming PWA with background playback and lock-screen controls.",
    type: "website",
    images: [{ url: "/og-image.png?v=2", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Melody Online",
    description:
      "Your music, online. Audio-first streaming PWA with background playback and lock-screen controls.",
    images: ["/og-image.png?v=2"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read the session on the server so signed-in/guest UI is rendered
  // identically on the server and during client hydration.
  const session = await auth();

  return (
    <html
      lang="en"
      className={`dark ${inter.variable}`}
      style={{ colorScheme: "dark" }}
    >
      <body className="bg-black font-sans text-[#EEEEEE]">
        <Providers session={session}>
          <PlayerProvider>
            <AppShell>{children}</AppShell>
          </PlayerProvider>
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Arrival } from "@/components/crossing/arrival";
import { SiteAnalytics } from "@/components/site-analytics";
import { TimezoneCookie } from "@/components/shell/timezone-cookie";
import { Toaster } from "@/components/ui/sonner";
import { X_CARD, linkCard } from "@/lib/link-card";
import { raceFonts } from "../fonts";
import "../globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  // Every page's card on X unless it has its own (creator pages do).
  ...linkCard({ ...X_CARD, origin: siteUrl }),
  title: { default: "progresshub", template: "%s · progresshub" },
  description: "Log your X impressions daily and race other creators to 500K.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${raceFonts} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <Arrival app="x" />
        {children}
        <Toaster />
        <TimezoneCookie />
        <SiteAnalytics />
      </body>
    </html>
  );
}

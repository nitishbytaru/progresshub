import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { HUB_CARD, linkCard } from "@/lib/link-card";
import { raceFonts } from "../../fonts";
import "./hub.css";

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: { absolute: "progresshub" },
  description: "Grow on X and get fit. Log your impressions on the road to 500K, and your weight, training and food, with one account.",
  alternates: { canonical: "https://progresshub.space/" },
  ...linkCard(HUB_CARD),
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

/** Root layout for progresshub.space. Not Race Day and not Bumper Plates: each door carries its own product. */
export default function HubLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${raceFonts} ${barlow.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { raceFonts } from "../../fonts";
import "./hub.css";

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: { absolute: "progresshub" },
  description: "Two products. X impressions racing to 500K, or the gym week loaded onto one bar.",
  alternates: { canonical: "https://progresshub.space/" },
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

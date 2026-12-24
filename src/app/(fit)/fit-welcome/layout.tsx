import type { Metadata, Viewport } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import "../fit/fit.css";
import "./welcome.css";
import { Arrival } from "@/components/crossing/arrival";
import { FitToaster } from "@/components/fit/fit-toast";
import { FIT_CARD, linkCard } from "@/lib/link-card";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "progresshub fit", template: "%s · progresshub fit" },
  description: FIT_CARD.description,
  ...linkCard(FIT_CARD),
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

/**
 * Signed-out root layout for fit.progresshub.space (served at / and /login via src/proxy.ts).
 * Its own document, so the app header, tabs and log button stay out of the landing page.
 */
export default function FitWelcomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${barlow.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <Arrival app="fit" />
        {children}
        <FitToaster />
      </body>
    </html>
  );
}

import type { Metadata } from "next";

/**
 * The card X (and WhatsApp, Slack…) shows under a shared link. Pictures are 1200x630 in public/landing, made by
 * scripts/link-card. X keeps old pictures, so a changed one needs a new file name.
 */
export function linkCard({ origin, title, description, image, alt }: { origin: string; title: string; description: string; image: string; alt: string }): Pick<Metadata, "metadataBase" | "openGraph" | "twitter"> {
  const images = [{ url: `${origin}${image}`, width: 1200, height: 630, alt }];
  return {
    metadataBase: new URL(origin),
    openGraph: { title, description, url: origin, type: "website", siteName: "progresshub", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const X_CARD = {
  title: "progresshub: race other X creators to 500K impressions",
  description: "Log your X impressions once a day, see your pace and estimated 500K date, and race every other creator to the same finish line.",
  image: "/landing/how-far-og.png",
  alt: "How far are you from 500K impressions on X? A race car nears the finish line.",
};
export const FIT_CARD = {
  origin: "https://fit.progresshub.space",
  title: "progresshub fit: beat your last session",
  description: "Log your sets, food and weight. Last session sits above today's, so you always know what to beat.",
  image: "/landing/fit-og.png",
  alt: "Beat last time. A stack of blue, yellow, green and red bumper plates.",
};
export const HUB_CARD = {
  origin: "https://progresshub.space",
  title: "progresshub: grow on X, get fit",
  description: "Log your impressions on the road to 500K, and your training, food and weight, with one account.",
  image: "/landing/hub-og.png",
  alt: "Grow on X. Get fit. One wheel, half racing tyre and half bumper plates.",
};

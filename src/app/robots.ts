import type { MetadataRoute } from "next";

/** Public creator pages and their share cards are crawlable (X needs them for link previews); the app is not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // X draws a card only for links it may open. A private page sends it on to sign-in, which has the site's card.
      { userAgent: "Twitterbot", allow: "/" },
      {
        userAgent: "*",
        allow: ["/u/", "/login", "/privacy", "/delete-account"],
        disallow: ["/progress", "/analytics", "/leaderboard", "/onboarding", "/auth/"],
      },
    ],
  };
}

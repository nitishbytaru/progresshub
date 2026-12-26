/** Which product a request host belongs to. The apex is the chooser; the apps live on subdomains. */

export type HostKind = "hub" | "fit" | "x";

export function hostname(hostHeader: string) {
  return hostHeader.toLowerCase().split(":")[0] ?? "";
}

export function hostKind(hostHeader: string): HostKind {
  const name = hostname(hostHeader);
  if (name.startsWith("fit.")) return "fit";
  if (name === "progresshub.space" || name === "www.progresshub.space" || name === "progresshub.localhost") return "hub";
  return "x";
}

/** Where the app itself opens on this host. On X the main address is the landing page, so the app's home is Analytics. */
export const appHome = (hostHeader: string) => (hostKind(hostHeader) === "fit" ? "/" : "/analytics");

/** Absolute origins for the two products, matching the host the visitor is on. */
export function productOrigins(hostHeader: string) {
  const name = hostname(hostHeader);
  const local = name === "localhost" || name === "127.0.0.1" || name.endsWith(".localhost");
  if (local) {
    const port = hostHeader.split(":")[1] || "3000";
    return { x: `http://x.localhost:${port}`, fit: `http://fit.localhost:${port}` };
  }
  return { x: "https://x.progresshub.space", fit: "https://fit.progresshub.space" };
}

/** Remembers the half used last, on every subdomain, so progresshub.space can open it. */
export const HALF_COOKIE = "half";

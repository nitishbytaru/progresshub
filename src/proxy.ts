import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { HALF_COOKIE, hostKind, productOrigins } from "@/lib/hosts";
import { COOKIE_OPTIONS, SUPABASE_KEY, SUPABASE_URL, hasSupabaseEnv } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login", "/auth"];
const isPublic = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Refreshes the Supabase session cookie on every request and gates the app:
 * signed out → /login, signed in without an X handle → /onboarding.
 */
export async function proxy(request: NextRequest) {
  if (!hasSupabaseEnv) {
    return new NextResponse(
      "progresshub: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local",
      { status: 500 },
    );
  }

  // Crawlers ask every host for this; X needs a real answer before it draws a link card.
  if (request.nextUrl.pathname === "/robots.txt") return NextResponse.next({ request });
  // Bot webhooks and reminder crons authenticate with their own secrets, not a session.
  if (/^\/api\/(telegram|fit-telegram|whatsapp)(\/|$)/.test(request.nextUrl.pathname)) return NextResponse.next({ request });
  // The Android app calls these with a bearer token, not a browser session cookie.
  if (request.nextUrl.pathname.startsWith("/api/mobile")) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Do not run code between createServerClient and getClaims: it refreshes the session.
  // Verifies the login token locally, so page loads don't wait on a call to Supabase Auth.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const path = request.nextUrl.pathname;
  const redirectTo = (to: string, keepNext = false) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = keepNext && path !== "/" ? `?next=${encodeURIComponent(path + request.nextUrl.search)}` : "";
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  // progresshub.space is the chooser. x.progresshub.space is the impressions app.
  // fit.progresshub.space (fit.localhost in dev) is the Fitness app.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const kind = hostKind(host);
  if (kind !== "hub" && (path === "/hub" || path.startsWith("/hub/"))) {
    return NextResponse.rewrite(new URL("/404-no-route", request.url));
  }
  const half = request.cookies.get(HALF_COOKIE)?.value;
  // Only the app's own pages count: a landing page or someone's public page is not a choice.
  if (claims && kind !== "hub" && half !== kind && !path.startsWith("/api/") && !(kind === "x" && (path === "/" || path.startsWith("/u/")))) {
    response.cookies.set(HALF_COOKIE, kind, { ...COOKIE_OPTIONS, path: "/", maxAge: 31_536_000, sameSite: "lax" });
  }
  if (kind === "hub") {
    // Signed in, the main address opens the half used last, as the app does. /welcome always shows both.
    if (path === "/" && claims && (half === "x" || half === "fit")) {
      const origins = productOrigins(host);
      const res = NextResponse.redirect(half === "fit" ? origins.fit : `${origins.x}/analytics`, 307);
      res.headers.set("Cache-Control", "private, no-store");
      response.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
    if (path === "/" || path === "/welcome") {
      const url = request.nextUrl.clone();
      url.pathname = "/hub";
      const res = NextResponse.rewrite(url);
      response.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
    // Every other apex URL keeps going to the X app, the way the domain redirect did.
    const dest = new URL(path + request.nextUrl.search, productOrigins(host).x);
    const res = NextResponse.redirect(dest, 308);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  }
  if (kind === "fit") {
    const rewriteTo = (to: string) => {
      const url = request.nextUrl.clone();
      url.pathname = to;
      const res = NextResponse.rewrite(url);
      response.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    };
    if ((path === "/login" || path === "/welcome") && claims) return redirectTo("/");
    // Signed out: / and /welcome show the fit landing page, /login the fit sign-in page (URLs unchanged).
    if (!claims && (path === "/" || path === "/welcome")) return rewriteTo("/fit-welcome");
    if (!claims && path === "/login") return rewriteTo("/fit-welcome/login");
    if (isPublic(path) || path.startsWith("/api/")) return response;
    // Any other page while signed out: landing first, then back here after sign-in.
    if (!claims) return redirectTo("/", true);
    // Logging is a window over any page now. Old links to the Log page (the bot's messages) open it.
    if (path === "/log") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = `?log=${request.nextUrl.searchParams.get("d") ?? "today"}`;
      const res = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
    const url = request.nextUrl.clone();
    url.pathname = path === "/" ? "/fit" : `/fit${path}`;
    const res = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  }
  // The Fitness routes only exist on their own subdomain.
  if (path === "/fit" || path.startsWith("/fit/") || path === "/fit-welcome" || path.startsWith("/fit-welcome/")) {
    return NextResponse.rewrite(new URL("/404-no-route", request.url));
  }

  // Creator pages, their share cards and robots.txt are public to everyone (and to X's crawler).
  // So are the privacy and account-deletion pages the Play Store listing links to.
  if (path.startsWith("/u/") || ["/robots.txt", "/privacy", "/delete-account"].includes(path)) return response;
  if (path === "/") {
    // The landing page, for everyone, with the URL unchanged. Both versions are static and picked here, so nothing
    // swaps after loading: signed in, "My race" takes the place of log in and sign up.
    const url = request.nextUrl.clone();
    url.pathname = claims ? "/welcome/racer" : "/welcome";
    const res = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  }
  // Where the landing page's files live, not an address of its own.
  if (path === "/welcome" || path.startsWith("/welcome/")) return redirectTo("/");
  if (!claims) return isPublic(path) ? response : redirectTo("/login", true);
  const onboarded = Boolean(claims.user_metadata?.handle);
  // Logging is a dialog over any page now. Old links to the Daily progress page (Telegram reminders) open it.
  if (onboarded && path === "/progress") {
    const url = request.nextUrl.clone();
    url.pathname = "/analytics";
    url.search = `?log=${request.nextUrl.searchParams.get("date") ?? "today"}`;
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  }
  // Connect is part of Profile now. Old links (the bots' messages) open it.
  if (onboarded && path === "/connect") return redirectTo("/profile");
  // Signed in, there is nothing to log in to. Home is Analytics.
  if (path === "/login") return redirectTo(onboarded ? "/analytics" : "/onboarding");
  if (!onboarded && path !== "/onboarding" && !path.startsWith("/auth")) return redirectTo("/onboarding");
  if (onboarded && path === "/onboarding") return redirectTo("/analytics");

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|wav|ico)$).*)"],
};

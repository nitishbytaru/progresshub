"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Circuit } from "@/components/progress/circuit";
import { BrandMark } from "@/components/shell/brand";
import { useSignedIn } from "@/lib/use-signed-in";

const LIVE = { x: "https://x.progresshub.space", fit: "https://fit.progresshub.space" };

const PLATES = [
  { name: "Chest", mark: "Ch", fill: "#d7262e", ink: "#ffffff" },
  { name: "Back", mark: "Ba", fill: "#1e5bc6", ink: "#ffffff" },
  { name: "Shoulders", mark: "Sh", fill: "#2f8f4e", ink: "#141414" },
  { name: "Biceps", mark: "Bi", fill: "#f2711c", ink: "#141414" },
  { name: "Triceps", mark: "Tr", fill: "#8b4fd8", ink: "#ffffff" },
  { name: "Legs", mark: "Le", fill: "#f2c230", ink: "#141414" },
];

const X_FACTS = [
  ["Daily", "One impression total"],
  ["Pace", "The day you cross 500K"],
  ["Board", "Every creator, one finish line"],
];

const FIT_FACTS = [
  ["Weigh", "One number a day"],
  ["Train", "One plate each gym day"],
  ["Eat", "Meals in plain words"],
];

/** Chooser at progresshub.space. Each door opens that product on its own host. */
export default function HubPage() {
  const [to, setTo] = useState(LIVE);
  useEffect(() => {
    const host = window.location.host;
    const name = host.split(":")[0] ?? "";
    if (name === "localhost" || name === "127.0.0.1" || name.endsWith(".localhost")) {
      const port = host.split(":")[1] || "3000";
      setTo({ x: `http://x.localhost:${port}`, fit: `http://fit.localhost:${port}` });
    }
  }, []);
  const { fit } = to;
  // Signed in, the X door opens the app; its main address is the landing page.
  const x = `${to.x}${useSignedIn() ? "/analytics" : "/"}`;

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <a
        href={x}
        className="group flex min-h-dvh flex-col bg-night px-6 py-8 text-white outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white sm:px-10 lg:py-12"
      >
        <span className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <span className="flex items-center gap-2.5">
          <BrandMark className="size-8" />
          <span className="text-lg font-bold tracking-[-0.02em]">progresshub</span>
        </span>

        <span className="my-auto flex flex-col py-10">
          <Circuit pct={72} className="mb-6 h-auto w-full max-w-sm" />
          <span className="font-race text-7xl leading-none font-extrabold text-white sm:text-8xl">500K</span>
          <h1 className="mt-4 text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-balance sm:text-5xl">One finish line.</h1>
          <span className="mt-4 max-w-[40ch] text-base leading-relaxed text-white/70">
            Log your X impressions once a day. See your pace, and race every other creator to the same line.
          </span>
          <dl className="mt-6 border-t border-white/15">
            {X_FACTS.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 border-b border-white/15 py-3">
                <dt className="text-sm font-semibold text-white/55">{label}</dt>
                <dd className="text-right text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <span className="mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-md bg-white px-6 text-base font-bold text-night transition-transform group-hover:scale-[1.03]">
            Open X <ArrowRight className="size-4" aria-hidden />
          </span>
          <span className="mt-3 text-sm font-semibold text-white/70">x.progresshub.space</span>
        </span>
        </span>
      </a>

      <a
        href={fit}
        className="hub-fit group flex min-h-dvh flex-col border-t border-seam bg-rubber px-6 py-8 text-chalk outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-chalk sm:px-10 lg:border-t-0 lg:border-l lg:py-12"
      >
        <span className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <span className="flex items-center gap-2.5 text-chalk">
          <BrandMark className="size-8" />
          <span className="flex items-baseline gap-1.5 text-lg font-bold tracking-[-0.02em]">
            progresshub <span className="font-display text-2xl tracking-[0.04em] uppercase">fit</span>
          </span>
        </span>

        <span className="my-auto flex flex-col py-10">
          <span className="flex flex-wrap gap-2" aria-hidden>
            {PLATES.map((p) => (
              <span
                key={p.name}
                className="grid size-12 place-items-center rounded-full font-display text-sm font-bold"
                style={{ background: p.fill, color: p.ink, boxShadow: "inset 0 0 0 3px rgb(0 0 0 / 0.28)" }}
              >
                {p.mark}
              </span>
            ))}
          </span>
          <h2 className="mt-6 font-display text-5xl leading-[0.9] font-bold tracking-[-0.02em] uppercase sm:text-6xl">
            Log it. <span className="text-chalk-dim">Lift it.</span>
          </h2>
          <span className="mt-4 max-w-[40ch] font-sans text-base leading-relaxed text-chalk-dim normal-case tracking-normal">
            Weigh in, train, and eat. The week loads onto one bar, one plate for each gym day.
          </span>
          <dl className="mt-6 border-t border-white/15 font-sans">
            {FIT_FACTS.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 border-b border-white/15 py-3">
                <dt className="text-sm font-semibold text-chalk-dim">{label}</dt>
                <dd className="text-right text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <span className="mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-chalk px-6 font-sans text-base font-bold text-rubber transition-transform group-hover:scale-[1.03]">
            Open fit <ArrowRight className="size-4" aria-hidden />
          </span>
          <span className="mt-3 font-sans text-sm font-semibold text-chalk-dim normal-case tracking-normal">fit.progresshub.space</span>
        </span>
        </span>
      </a>
    </main>
  );
}

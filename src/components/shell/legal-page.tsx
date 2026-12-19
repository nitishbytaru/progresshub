import type { ReactNode } from "react";
import { Brand } from "./brand";

/** Where privacy and deletion requests go. The Play Store listing uses the same address. */
export const SUPPORT_EMAIL = "support@progresshub.space";

/** Reading column for the public policy pages. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[68ch] px-4 py-8 sm:py-12">
      <Brand />
      <h1 className="mt-10 text-[2rem] leading-tight font-bold tracking-[-0.025em] text-balance">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">{intro}</p>
      {children}
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold tracking-[-0.015em]">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-base leading-relaxed text-muted-foreground [&_a]:font-semibold [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

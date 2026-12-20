import { Brand } from "@/components/shell/brand";
import { StartLink } from "@/components/shell/home-link";

export const PublicHeader = () => (
  <header>
    <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
      <Brand x />
      <StartLink
        className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed max-[359px]:px-3"
      />
    </div>
  </header>
);

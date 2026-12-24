"use client";

import { useId, useState } from "react";
import { Check, Copy, Link2, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// X counts every link as 23 characters, whatever its real length.
const X_LIMIT = 280;
const X_LINK_LENGTH = 23;

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

type XShareProps = {
  /** Element that opens the dialog (rendered by the trigger) and its contents. */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
  title: string;
  description: string;
  /** Post texts to choose from, best first. */
  hooks: string[];
  shareUrl: string;
  imagePath: string;
  imageAlt: string;
};

/** Preview card + editable post text + Post on X / copy link. Used by every share button. */
export function XShareDialog({ trigger, triggerLabel, title, description, hooks, shareUrl, imagePath, imageAlt }: XShareProps) {
  // Each hook keeps its own edits, so switching never loses what was typed.
  const [drafts, setDrafts] = useState(hooks);
  const [picked, setPicked] = useState(0);
  const text = drafts[picked] ?? "";
  const setText = (value: string) => setDrafts((all) => all.map((t, i) => (i === picked ? value : t)));
  const [copied, setCopied] = useState<"link" | "text" | null>(null);
  const textId = useId();
  const length = text.length + 1 + X_LINK_LENGTH; // text + newline + link
  const over = length > X_LIMIT;

  const post = () => {
    const url = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const copy = async (what: "link" | "text") => {
    try {
      await navigator.clipboard.writeText(what === "link" ? shareUrl : `${text}\n${shareUrl}`);
      setCopied(what);
      toast.success(what === "link" ? "Link copied. Paste it in a post on X to show the preview." : "Post text copied");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  };

  return (
    <Dialog>
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>

      <DialogContent className="panel-dark max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] gap-0 overflow-x-hidden overflow-y-auto rounded-2xl p-0 ring-0 sm:max-w-[920px] [&>[data-slot=dialog-close]]:top-4 [&>[data-slot=dialog-close]]:right-4">
        <div className="border-b border-hairline px-5 py-4 pr-14 sm:px-6">
          <DialogTitle className="text-lg font-bold tracking-[-0.015em] text-foreground">{title}</DialogTitle>
          <DialogDescription className="hidden sm:block text-sm text-muted-foreground">{description}</DialogDescription>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:gap-6 sm:p-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          {/* The real preview image X will unfurl */}
          <div className="flex flex-col gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated OG image, shown as-is */}
            <img
              src={imagePath}
              alt={imageAlt}
              width={1200}
              height={630}
              className="aspect-[1200/630] w-full rounded-xl border border-border bg-background object-cover"
            />
            <div className="flex items-center gap-2 rounded-lg border border-border p-1 pl-3">
              <Link2 className="size-4 shrink-0 text-subtle" />
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground" title={shareUrl}>
                {shareUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "")}
              </span>
              <Button
                variant="outline"
                onClick={() => copy("link")}
                className="h-9 shrink-0 gap-1.5 border-border bg-transparent px-3 text-sm font-semibold text-foreground hover:bg-hover"
              >
                {copied === "link" ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
                {copied === "link" ? "Copied" : "Copy link"}
              </Button>
            </div>
          </div>

          {/* Post text */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={textId} className="text-sm font-semibold text-foreground">
                Post text
              </label>
              {drafts.length > 1 && (
                <Button
                  variant="outline"
                  onClick={() => setPicked((picked + 1) % drafts.length)}
                  className="h-9 gap-1.5 border-border bg-transparent px-3 text-sm font-semibold text-foreground hover:bg-hover"
                >
                  <Shuffle className="size-4" /> Another hook
                  <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
                    {picked + 1}/{drafts.length}
                  </span>
                </Button>
              )}
            </div>
            <textarea
              id={textId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              aria-describedby={`${textId}-count`}
              className="min-h-36 w-full resize-y rounded-lg border border-border bg-background p-3 text-base leading-relaxed pointer-fine:sm:text-sm text-foreground outline-none focus-visible:border-primary"
            />
            <p id={`${textId}-count`} className={cn("font-mono text-xs", over ? "font-semibold text-foreground" : "text-subtle")}>
              {length} / {X_LIMIT} with link
              {over && ` · ${length - X_LIMIT} over X's limit`}
            </p>

            <div className="mt-auto flex flex-col gap-2 pt-2">
              {/* Side by side, the one that posts last. */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => copy("text")}
                  className="h-11 gap-2 border-border bg-transparent text-sm font-semibold text-foreground hover:bg-hover"
                >
                  {copied === "text" ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
                  {copied === "text" ? "Copied" : "Copy text"}
                </Button>
                <Button
                  onClick={post}
                  disabled={over || text.trim().length === 0}
                  className="h-11 gap-2 bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed"
                >
                  <XLogo className="size-4" />
                  Post on X
                </Button>
              </div>
              {/^https?:\/\/(localhost|127\.|0\.0\.0\.0|192\.168\.)/.test(shareUrl) ? (
                <p role="note" className="rounded-lg border border-hairline p-2.5 text-xs text-foreground">
                  This link points to your own computer, so X can&apos;t show the card. Share from the live site instead.
                </p>
              ) : (
                <p className="text-xs text-subtle">X turns your @handle into a link and shows the card above under the post.</p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

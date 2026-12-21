"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { DateField } from "@/components/progress/date-field";
import { LogGain } from "@/components/progress/log-gain";
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtSigned } from "@/lib/format";
import { addDays, GOAL, MILESTONE_STEP, milestoneCrossed, toUTC, type Entry } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { LIMITS, parseImpressions, validateEntry } from "@/lib/validation";
import { saveEntry } from "@/app/(main)/(app)/log-actions";

type Props = {
  entries: Entry[];
  today: string;
  initialDate?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  onSaved: () => void;
};

/** One day's log: the day, the total, what that total gained as you type it, and Save. Lives in the log dialog. */
export function LogForm({ entries, today, initialDate, inputRef, onSaved }: Props) {
  const router = useRouter();
  const startDate =
    initialDate && toUTC(initialDate) <= toUTC(today) ? initialDate : today;
  const [date, setDate] = useState(startDate);
  const existing = entries.find((e) => e.date === date);
  // Exactly what the creator typed (digits only once it parses), so format mistakes can be explained.
  const [text, setText] = useState(existing ? String(existing.total) : "");
  const [saving, startSaving] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const inputId = useId();

  const pickDate = (d: string) => {
    setDate(d);
    const found = entries.find((e) => e.date === d);
    setText(found ? String(found.total) : "");
    setTouched(false);
    setServerError(null);
  };

  const parsed = parseImpressions(text);
  const value = parsed.value;
  const minDate = addDays(today, -LIMITS.maxBackfillDays);
  const sorted = useMemo(() => [...entries].sort((a, b) => toUTC(a.date) - toUTC(b.date)), [entries]);
  const before = [...sorted].reverse().find((e) => toUTC(e.date) < toUTC(date)) ?? null;
  const after = sorted.find((e) => toUTC(e.date) > toUTC(date)) ?? null;

  const error = parsed.error ?? validateEntry({ date, total: value, today, before, after });

  // Highest total before vs after this log: crossing a 25K mark is a milestone.
  const bestBefore = Math.max(0, ...entries.filter((e) => e.date !== date).map((e) => e.total));
  const crossed = value === null || error ? null : milestoneCrossed(bestBefore, Math.max(bestBefore, value));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (error || value === null) return;
    startSaving(async () => {
      const result = await saveEntry(date, value);
      if (!result.ok) {
        setServerError(result.error);
        toast.error(result.error);
        return;
      }
      onSaved();
      if (crossed) {
        toast.success(`Milestone: ${fmtCompact(crossed)} impressions!`, {
          description: `${crossed >= GOAL ? "You reached 500K." : `Next stop: ${fmtCompact(crossed + MILESTONE_STEP)}.`} Share it on X.`,
          action: { label: "Share", onClick: () => router.push("/share") },
          duration: 8000,
        });
      } else {
        toast.success(`${result.created ? "Logged" : "Updated"} ${fmtDate(date)}: ${before ? fmtSigned(value - before.total) : fmt(value)}`);
      }
    });
  };

  // Half a number is always "too low", so that waits until as many digits are in as the last total has (or you've tried).
  const midway = !touched && value !== null && before !== null && value < before.total && String(value).length < String(before.total).length;
  const showError = serverError ?? (midway || (value === null && !parsed.error && !touched) ? null : error);
  const changed = text !== (existing ? String(existing.total) : "");

  return (
    <form onSubmit={save} noValidate aria-label={existing ? `Update ${fmtDate(date)}` : "Log your impressions"} className="grid gap-4 sm:gap-5">
      {/* One row beside the dialog's close button, so Save stays above a phone keyboard. */}
      <div className="flex items-center gap-1 pr-8">
        <DialogTitle className="mr-auto font-race text-2xl leading-none font-extrabold whitespace-nowrap uppercase sm:text-3xl">Daily log</DialogTitle>
        <DateField title="Day to log" value={date} min={minDate} max={today} today={today} logged={entries.map((e) => e.date)} onChange={pickDate} className="order-last h-11 w-auto gap-1.5 rounded-full px-3">
          <span className="text-sm font-semibold whitespace-nowrap">
            {date === today ? "Today, " : ""}
            {date.slice(0, 4) === today.slice(0, 4) ? fmtDateShort(date) : fmtDate(date)}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </DateField>
        {date !== today && (
          <button type="button" onClick={() => pickDate(today)} aria-label="Back to today" className="h-11 rounded-full px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
            Today
          </button>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <label htmlFor={inputId} className="font-semibold">
            Total impressions
          </label>
          {before && (
            <span className="text-muted-foreground tabular-nums">
              {fmtDateShort(before.date)}: {fmt(before.total)}
            </span>
          )}
        </div>
        {/* No box: the number stands on the start line. */}
        <input
          ref={inputRef}
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          maxLength={24}
          value={/^\d+$/.test(text) ? fmt(Number(text)) : text}
          onChange={(e) => {
            setServerError(null);
            const typed = e.target.value;
            const digits = typed.replace(/[\s,]/g, "");
            // Clean digits are stored bare (and shown formatted); anything else is kept so its error can explain it.
            setText(/^\d*$/.test(digits) ? digits.slice(0, LIMITS.maxDigits + 1) : typed);
          }}
          onBlur={() => text && setTouched(true)}
          aria-invalid={Boolean(showError)}
          aria-describedby={`${inputId}-msg`}
          className="mt-1 h-16 w-full min-w-0 rounded-none border-b-2 border-muted-foreground/60 bg-transparent font-race text-[3.25rem] leading-none font-extrabold text-foreground tabular-nums caret-primary outline-none transition-colors placeholder:text-subtle focus:border-foreground"
        />
        <p id={`${inputId}-msg`} className={cn("text-sm", showError ? "mt-2.5 font-medium" : after ? "mt-2.5 text-muted-foreground" : "sr-only")}>
          {showError ?? (after ? `Up to ${fmt(after.total)}, your total on ${fmtDateShort(after.date)}.` : "Your total from X analytics.")}
        </p>
      </div>

      <LogGain entries={entries} date={date} value={error ? null : value} milestone={crossed} />

      <div className="flex gap-2">
        {changed && (
          <Button type="button" variant="ghost" onClick={() => pickDate(date)} className="h-12 px-5 text-sm font-semibold text-foreground hover:bg-hover">
            Reset
          </Button>
        )}
        <Button type="submit" disabled={saving} className="h-12 flex-1 gap-2 bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" strokeWidth={2.5} />}
          {saving ? "Saving…" : existing ? "Update log" : "Save log"}
        </Button>
      </div>
    </form>
  );
}

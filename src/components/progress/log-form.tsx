"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/progress/date-field";
import { fmt, fmtCompact, fmtDate, fmtDateShort } from "@/lib/format";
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

/** One day's total: the number, the day and Save. */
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
      // Highest total before vs after this save: crossing a 25K mark is a milestone.
      const bestBefore = Math.max(0, ...entries.filter((e) => e.date !== date).map((e) => e.total));
      const crossed = milestoneCrossed(bestBefore, Math.max(bestBefore, value));
      onSaved();
      if (crossed) {
        toast.success(`Milestone: ${fmtCompact(crossed)} impressions!`, {
          description: `${crossed >= GOAL ? "You reached 500K." : `Next stop: ${fmtCompact(crossed + MILESTONE_STEP)}.`} Share it on X.`,
          action: { label: "Share", onClick: () => router.push("/share") },
          duration: 8000,
        });
      } else {
        toast.success(`${result.created ? "Logged" : "Updated"} ${fmtDate(date)}: ${fmt(value)}`);
      }
    });
  };

  // Format and range problems show as you type; "enter a number" waits until you've tried.
  const showError = serverError ?? (value === null && !parsed.error ? (touched ? error : null) : error);

  const dayLabel = date === today ? `today, ${fmtDateShort(date)}` : fmtDate(date);

  return (
      <form
        onSubmit={save}
        noValidate
        aria-label={existing ? `Update ${fmtDate(date)}` : "Log your impressions"}
      >
        <div>
            <div className="grid gap-y-3">
            <div className="min-w-0">
              <label htmlFor={inputId} className="text-sm font-semibold">
                Total impressions <span className="font-normal text-muted-foreground">for {dayLabel}</span>
              </label>
              <div
                className={cn(
                  "mt-2.5 flex h-16 items-center gap-3 rounded-xl border bg-surface-high px-4 transition-colors focus-within:border-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
                  showError ? "border-foreground" : "border-hairline",
                )}
              >
                <input
                  ref={inputRef}
                  id={inputId}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={before ? `more than ${fmt(before.total)}` : "e.g. 157,400"}
                  maxLength={24}
                  value={/^\d+$/.test(text) ? fmt(Number(text)) : text}
                  onChange={(e) => {
                    setServerError(null);
                    const typed = e.target.value;
                    const digits = typed.replace(/[\s,]/g, "");
                    // Clean digits are stored bare (and shown formatted); anything else is kept so its error can explain it.
                    setText(/^\d*$/.test(digits) ? digits.slice(0, LIMITS.maxDigits + 1) : typed);
                  }}
                  onBlur={() => setTouched(true)}
                  aria-invalid={Boolean(showError)}
                  aria-describedby={`${inputId}-msg`}
                  className="h-full w-full min-w-0 bg-transparent font-mono text-2xl font-semibold tracking-[-0.03em] text-foreground caret-primary outline-none placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground"
                />
                {existing && (
                  <span className="shrink-0 rounded-full border border-hairline px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                    Logged
                  </span>
                )}
              </div>
              <p id={`${inputId}-msg`} className={cn("mt-2 min-h-5 text-sm", showError ? "font-medium" : "text-muted-foreground")}>
                {showError
                  ? showError
                  : after
                    ? `Must be between ${fmt(before?.total ?? 1)} (${before ? fmtDateShort(before.date) : "minimum"}) and ${fmt(after.total)} (${fmtDateShort(after.date)}).`
                    : before
                      ? `Last: ${fmt(before.total)} · ${fmtDateShort(before.date)}`
                      : "This is your first log."}
              </p>
            </div>
            <div>
              <div className="flex h-6 items-center justify-between gap-3">
                <p className="text-sm font-semibold">Day</p>
                {date !== today && (
                  <button
                    type="button"
                    onClick={() => pickDate(today)}
                    className="-my-1 rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    Back to today
                  </button>
                )}
              </div>
              <DateField title="Day to log" value={date} min={minDate} max={today} today={today} logged={entries.map((e) => e.date)} onChange={pickDate} className="mt-2.5" />
            </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {text !== (existing ? String(existing.total) : "") && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => pickDate(date)}
                  className="h-12 px-5 text-sm font-semibold text-foreground hover:bg-hover"
                >
                  Reset
                </Button>
              )}
              <Button
                type="submit"
                disabled={saving}
                className="h-12 gap-2 bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" strokeWidth={2.5} />}
                {saving ? "Saving…" : existing ? "Update log" : "Save log"}
              </Button>
            </div>

        </div>
      </form>
  );
}

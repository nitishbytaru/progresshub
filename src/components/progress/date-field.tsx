"use client";

import { useRef, useState, type ReactNode } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { fmtDate } from "@/lib/format";
import { fromLocalDate, toLocalDate } from "@/lib/local-date";
import { cn } from "@/lib/utils";

type Props = {
  /** YYYY-MM-DD. */
  value: string;
  min: string;
  max: string;
  today: string;
  onChange: (day: string) => void;
  /** Heading of the calendar, and the start of the button's accessible name. */
  title: string;
  /** Days that already have a log get a dot. */
  logged?: string[];
  className?: string;
  /** What the button shows instead of the plain date row. */
  children?: ReactNode;
};

/** The picked day as a button. It opens the month calendar in a dialog, which closes once a day is picked. */
export function DateField({ value, min, max, today, onChange, title, logged, className, children }: Props) {
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            aria-label={`${title}: ${fmtDate(value)}`}
            className={cn(
              "flex h-12 w-full items-center gap-3 rounded-xl border border-hairline px-4 text-left transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              className,
            )}
          />
        }
      >
        {children ?? (
          <>
            <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-mono text-base">{fmtDate(value)}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </>
        )}
      </DialogTrigger>
      <DialogContent
        ref={popup}
        initialFocus={() => popup.current?.querySelector<HTMLElement>("[data-selected-single=true]") ?? true}
        className="border border-border p-4 sm:p-6"
      >
        <DialogTitle className="pr-8 text-lg leading-tight font-bold tracking-[-0.015em]">{title}</DialogTitle>
        <Calendar
          mode="single"
          required
          weekStartsOn={1}
          today={toLocalDate(today)}
          selected={toLocalDate(value)}
          defaultMonth={toLocalDate(value)}
          startMonth={toLocalDate(min)}
          endMonth={toLocalDate(max)}
          disabled={[{ before: toLocalDate(min) }, { after: toLocalDate(max) }]}
          modifiers={{ logged: (logged ?? []).map(toLocalDate) }}
          modifiersClassNames={{ logged: "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:size-1 [&>button]:after:rounded-full [&>button]:after:bg-days data-[selected=true]:[&>button]:after:bg-current" }}
          classNames={{
            root: "w-full",
            today:
              "rounded-(--cell-radius) [&>button]:font-semibold [&>button]:text-primary [&>button]:ring-2 [&>button]:ring-primary [&>button]:ring-inset data-[selected=true]:[&>button]:text-primary-foreground data-[selected=true]:[&>button]:ring-foreground",
          }}
          className="bg-transparent p-0 [--cell-size:--spacing(9)]"
          onSelect={(d) => {
            if (!d) return;
            onChange(fromLocalDate(d));
            setOpen(false);
          }}
        />
        {logged && (
          <p className="flex items-center gap-4 text-xs text-subtle">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm ring-2 ring-primary ring-inset" aria-hidden /> Today
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-days" aria-hidden /> Already logged
            </span>
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

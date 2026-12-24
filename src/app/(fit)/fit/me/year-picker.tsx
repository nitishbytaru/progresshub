"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const PAGE = 12;

/** Birth year, picked from a calendar of years only, twelve to a page. Never typed (user request, 2026-12-24). */
export function YearPicker({ name, value, min, max, start, onPick, className }: { name: string; value: string; min: number; max: number; /** The year whose page opens when nothing is picked yet. */ start: number; onPick: (year: string) => void; className: string }) {
  const [open, setOpen] = useState(false);
  const pageOf = (y: number) => Math.floor((Math.min(max, Math.max(min, y)) - min) / PAGE);
  const [page, setPage] = useState(0);
  const first = min + page * PAGE;
  const arrow = "grid size-11 place-items-center rounded-full text-ink-variant hover:bg-hover hover:text-ink disabled:opacity-30";
  return (
    <>
      <Popover
        open={open}
        onOpenChange={(o) => {
          if (o) setPage(pageOf(Number(value) || start));
          setOpen(o);
        }}
      >
        <PopoverTrigger type="button" aria-label={`Birth year, ${value || "not picked"}`} className={`${className} flex items-center justify-between gap-2 text-left hover:border-ink`}>
          <span className={value ? "" : "text-ink-variant"}>{value || "Pick"}</span>
          <CalendarDays className="size-5 shrink-0 text-ink-variant" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 gap-1 border border-outline p-2">
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Earlier years" disabled={page === 0} onClick={() => setPage(page - 1)} className={arrow}>
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <span aria-live="polite" className="font-display text-xl font-bold">
              {first} – {first + PAGE - 1}
            </span>
            <button type="button" aria-label="Later years" disabled={first + PAGE > max} onClick={() => setPage(page + 1)} className={arrow}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: PAGE }, (_, i) => String(first + i)).map((y) => (
              <button
                key={y}
                type="button"
                aria-pressed={y === value}
                disabled={Number(y) > max}
                onClick={() => {
                  onPick(y);
                  setOpen(false);
                }}
                className={`h-12 rounded-lg font-display text-xl font-bold tabular-nums disabled:opacity-30 ${y === value ? "bg-primary text-primary-foreground" : "enabled:hover:bg-hover"}`}
              >
                {y}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <input type="hidden" name={name} value={value} />
    </>
  );
}

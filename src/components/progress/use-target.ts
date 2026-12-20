"use client";

import { startTransition, useOptimistic } from "react";
import { toast } from "sonner";
import { saveTarget } from "@/app/(main)/(app)/analytics/actions";

/**
 * The 500K deadline, shared by Analytics and Share. The saved date is the only copy: a pick shows at once,
 * then saving it refreshes the page with the new date. If saving fails the old date comes back.
 */
export function useTarget(saved: string) {
  const [target, show] = useOptimistic(saved);
  const pick = (day: string) =>
    startTransition(async () => {
      show(day);
      try {
        await saveTarget(day);
      } catch {
        toast.error("Couldn't save the date. Try again.");
      }
    });
  return [target, pick] as const;
}

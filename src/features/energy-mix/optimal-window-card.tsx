import { useState, useTransition } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";

import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { optimalWindowQueryOptions } from "@/lib/api";
import { formatUtcSlotRange } from "@/lib/time";
import { cn } from "@/lib/utils";

const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

export interface OptimalWindowCardProps {
  onApplyWindow: (startTime: string, hours: number) => void;
}

interface OptimalWindowReadoutProps {
  hours: number;
  isTransitioning: boolean;
  onApplyWindow: (startTime: string, hours: number) => void;
}

function OptimalWindowReadout({
  hours,
  isTransitioning,
  onApplyWindow,
}: OptimalWindowReadoutProps) {
  const { data } = useSuspenseQuery(optimalWindowQueryOptions(hours));

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2.5 text-xs transition-opacity",
        isTransitioning && "opacity-60",
      )}
    >
      <span className="inline-flex h-6 items-center px-2.5 font-semibold">
        {formatUtcSlotRange(data.startTime, data.endTime)}
      </span>
      <span className="inline-flex h-6 items-center rounded-2xl bg-accent px-2.5 font-semibold text-primary">
        {data.averageCleanEnergyPerc.toFixed(1)}% clean
      </span>
      <Button
        type="button"
        size="xs"
        className="h-6 rounded-2xl px-2.5"
        onClick={() => onApplyWindow(data.startTime, hours)}
      >
        Use slot
      </Button>
    </div>
  );
}

export function OptimalWindowCard({ onApplyWindow }: OptimalWindowCardProps) {
  const [hours, setHours] = useState<number>(3);
  const [isTransitioning, startTransition] = useTransition();

  return (
    <section
      aria-label="Optimal Charging Window"
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-2.5 backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold">
          Find cleanest charging window
        </span>

        <div
          role="group"
          aria-label="Charging duration in hours"
          className="inline-flex gap-0.5 rounded-xl bg-secondary p-0.5"
        >
          {DURATION_OPTIONS.map((h) => (
            <Button
              key={h}
              type="button"
              size="xs"
              variant={hours === h ? "default" : "ghost"}
              aria-pressed={hours === h}
              onClick={() => startTransition(() => setHours(h))}
              className="h-6 rounded-2xl px-2.5"
            >
              {h}h
            </Button>
          ))}
        </div>
      </div>

      <QueryBoundary
        inline
        fallback={
          <div className="h-6 w-56 animate-pulse rounded-lg bg-secondary" />
        }
      >
        <OptimalWindowReadout
          hours={hours}
          isTransitioning={isTransitioning}
          onApplyWindow={onApplyWindow}
        />
      </QueryBoundary>
    </section>
  );
}

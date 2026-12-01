import { useSuspenseQuery } from "@tanstack/react-query";

import { QueryBoundary } from "@/components/query-boundary";
import { energyMixQueryOptions } from "@/lib/api";
import { findCleanestDayIndex, formatUtcDayHeading } from "@/lib/time";
import { cn } from "@/lib/utils";

import { FUEL_META } from "./fuel-meta";

export interface EnergyMixDaysProps {
  selectedDate: string;
  onSelectDate: (utcDate: string) => void;
}

function EnergyMixDaysSkeleton() {
  return (
    <section
      aria-label="3-Day UK Energy Mix Loading"
      className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3"
    >
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="flex h-36 animate-pulse flex-col justify-between rounded-2xl border bg-card p-3.5 backdrop-blur-xl"
        >
          <div className="h-3.5 w-32 rounded bg-secondary" />
          <div className="h-6 w-24 rounded bg-secondary" />
          <div className="h-2 w-full rounded-full bg-secondary" />
          <div className="h-7 w-full rounded bg-secondary" />
        </div>
      ))}
    </section>
  );
}

function EnergyMixDaysContent({
  selectedDate,
  onSelectDate,
}: EnergyMixDaysProps) {
  const { data: days } = useSuspenseQuery(energyMixQueryOptions());
  const cleanestIdx = findCleanestDayIndex(days);

  return (
    <section
      aria-label="3-Day UK Energy Mix"
      className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3"
    >
      {days.map((day, index) => {
        const isCleanest = index === cleanestIdx && day.intervalsCount > 0;
        const isSelected = day.date === selectedDate;
        const visibleFuels = FUEL_META.filter(
          (fuel) =>
            fuel.key !== "other" || (day.averageFuelPerc.other ?? 0) > 0,
        ).sort(
          (a, b) =>
            (day.averageFuelPerc[b.key] ?? 0) -
            (day.averageFuelPerc[a.key] ?? 0),
        );

        return (
          <button
            key={day.date}
            type="button"
            onClick={() => onSelectDate(day.date)}
            aria-pressed={isSelected}
            className={cn(
              "flex cursor-pointer flex-col gap-2.5 rounded-2xl border bg-card p-3.5 text-left backdrop-blur-xl transition-colors",
              isSelected
                ? "border-primary/60 ring-1 ring-primary/25"
                : "hover:border-primary/30",
            )}
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-1.5 text-xs">
              <span
                className={cn(
                  "font-semibold",
                  isSelected ? "text-primary" : "text-foreground",
                )}
              >
                {formatUtcDayHeading(day.date, index)}
              </span>

              <div className="flex items-center gap-1.5 text-[11px]">
                {isCleanest && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800">
                    Cleanest
                  </span>
                )}
              </div>
            </div>

            {day.intervalsCount === 0 ? (
              <p className="py-4 text-xs text-muted-foreground">
                No forecast intervals available yet.
              </p>
            ) : (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={cn(
                      "text-xl font-bold",
                      isCleanest && "text-primary",
                    )}
                  >
                    {day.cleanEnergyPerc.toFixed(1)}%
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    clean energy
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="flex h-2 w-full overflow-hidden rounded-full bg-secondary"
                >
                  {visibleFuels.map((fuel) => {
                    const pct = day.averageFuelPerc[fuel.key] ?? 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={fuel.key}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: fuel.color,
                        }}
                        title={`${fuel.label}: ${pct.toFixed(1)}%`}
                      />
                    );
                  })}
                </div>

                <div className="grid w-full grid-cols-3 gap-x-3 gap-y-1 text-[11px]">
                  {visibleFuels.map((fuel) => {
                    const pct = day.averageFuelPerc[fuel.key] ?? 0;
                    return (
                      <div
                        key={fuel.key}
                        className="flex items-center justify-between gap-1"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate text-muted-foreground">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: fuel.color }}
                          />
                          {fuel.label}
                        </span>
                        <span className="font-medium">{pct.toFixed(1)}%</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </button>
        );
      })}
    </section>
  );
}

export function EnergyMixDays(props: EnergyMixDaysProps) {
  return (
    <QueryBoundary fallback={<EnergyMixDaysSkeleton />} className="shrink-0">
      <EnergyMixDaysContent {...props} />
    </QueryBoundary>
  );
}

import { addHoursUtc, formatUtcSlotRange } from "@/lib/time";

export interface BookingFormCardProps {
  startTime: string;
  durationHours: number;
}

export function BookingFormCard({
  startTime,
  durationHours,
}: BookingFormCardProps) {
  return (
    <section className="flex shrink-0 flex-col gap-1.5 rounded-2xl border bg-card p-4 backdrop-blur-xl">
      <span className="text-xs font-semibold">Book Selected Charger</span>
      <p className="text-xs text-muted-foreground">
        Draft slot: {formatUtcSlotRange(startTime, addHoursUtc(startTime, durationHours))} ({durationHours}h)
      </p>
    </section>
  );
}

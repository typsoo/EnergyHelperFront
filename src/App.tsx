import { useState } from "react";
import { toast } from "sonner";

import { ChargerMapCard } from "@/features/chargers";
import { EnergyMixDays, OptimalWindowCard } from "@/features/energy-mix";
import { BookingFormCard, ScheduleCalendarCard } from "@/features/reservations";
import {
  addHoursUtc,
  buildUtcSlotIso,
  extractUtcDateAndTime,
  formatUtcSlotRange,
  getNextHalfHourUtc,
  isStartTimeInPast,
} from "@/lib/time";

export function App() {
  const [selectedChargerId, setSelectedChargerId] = useState<number | null>(
    null,
  );
  const [draftStartTime, setDraftStartTime] = useState<string>(() =>
    getNextHalfHourUtc(),
  );
  const [draftDuration, setDraftDuration] = useState<number>(3);

  const { date: selectedDate, time: selectedTime } =
    extractUtcDateAndTime(draftStartTime);

  function handleApplyOptimalWindow(startTime: string, hours: number) {
    setDraftStartTime(startTime);
    setDraftDuration(hours);
    toast.success(
      `Selected optimal slot: ${formatUtcSlotRange(startTime, addHoursUtc(startTime, hours))}`,
    );
  }

  function handleSelectDate(utcDate: string) {
    const candidateIso = buildUtcSlotIso(utcDate, selectedTime);
    setDraftStartTime(
      isStartTimeInPast(candidateIso) ? getNextHalfHourUtc() : candidateIso,
    );
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-32 z-0 h-[75vh] w-[80vw] max-w-6xl rounded-full bg-emerald-600/20 blur-[140px]"
      />

      <main className="relative z-10 flex min-h-dvh w-full flex-col gap-3 p-4 lg:h-dvh">
        <OptimalWindowCard onApplyWindow={handleApplyOptimalWindow} />
        <EnergyMixDays
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
        />

        <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
          <ChargerMapCard
            selectedChargerId={selectedChargerId}
            onSelectCharger={setSelectedChargerId}
            startTime={draftStartTime}
            durationHours={draftDuration}
          />

          <div className="flex flex-col gap-3">
            <ScheduleCalendarCard />
            <BookingFormCard
              startTime={draftStartTime}
              durationHours={draftDuration}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

import { useState } from "react";
import { toast } from "sonner";

import { ChargerMapCard } from "@/features/chargers/charger-map-card";
import { EnergyMixDays, OptimalWindowCard } from "@/features/energy-mix";
import {
  BookingFormCard,
  ReservationsDrawer,
  ScheduleCalendarCard,
} from "@/features/reservations";
import type { ReservationDto } from "@/lib/api";
import {
  addHoursUtc,
  buildUtcSlotIso,
  ceilToFullHourUtc,
  extractUtcDateAndTime,
  formatUtcSlotRange,
  getDurationHours,
  getNextFullHourUtc,
  isStartTimeInPast,
} from "@/lib/time";

export function App() {
  const [selectedChargerId, setSelectedChargerId] = useState<number | null>(
    null,
  );
  const [draftStartTime, setDraftStartTime] = useState<string>(() =>
    getNextFullHourUtc(),
  );
  const [draftDuration, setDraftDuration] = useState<number>(3);
  const [focusedDate, setFocusedDate] = useState<string | undefined>(undefined);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { date: selectedDate, time: selectedTime } =
    extractUtcDateAndTime(draftStartTime);

  function handleChangeSlot(startTime: string, durationHours?: number) {
    setFocusedDate(undefined);
    setDraftStartTime(ceilToFullHourUtc(startTime));
    if (durationHours !== undefined) {
      setDraftDuration(durationHours);
    }
  }

  function handleApplyOptimalWindow(startTime: string, hours: number) {
    const alignedStart = ceilToFullHourUtc(startTime);
    setFocusedDate(undefined);
    setDraftStartTime(alignedStart);
    setDraftDuration(hours);
    toast.success(
      `Selected slot: ${formatUtcSlotRange(alignedStart, addHoursUtc(alignedStart, hours))}`,
    );
  }

  function handleSelectDate(utcDate: string) {
    setFocusedDate(undefined);
    const candidateIso = buildUtcSlotIso(utcDate, selectedTime);
    setDraftStartTime(
      isStartTimeInPast(candidateIso) ? getNextFullHourUtc() : candidateIso,
    );
  }

  function handleFocusReservation(
    res: ReservationDto,
    nextFreeStartTime: string,
  ) {
    setSelectedChargerId(res.chargerId);
    setFocusedDate(extractUtcDateAndTime(res.startTime).date);
    setDraftStartTime(nextFreeStartTime);
    setDraftDuration(
      Math.min(
        6,
        Math.max(1, Math.round(getDurationHours(res.startTime, res.endTime))),
      ),
    );
    setDrawerOpen(false);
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

        <div className="grid flex-1 grid-cols-1 gap-3 lg:min-h-0 lg:grid-cols-2">
          <ChargerMapCard
            selectedChargerId={selectedChargerId}
            onSelectCharger={setSelectedChargerId}
            startTime={draftStartTime}
            durationHours={draftDuration}
          />

          <div className="flex min-h-0 flex-col gap-3">
            <ScheduleCalendarCard
              selectedChargerId={selectedChargerId}
              startTime={draftStartTime}
              focusedDate={focusedDate}
              durationHours={draftDuration}
              onChangeSlot={handleChangeSlot}
              onOpenDrawer={() => setDrawerOpen(true)}
            />
            <BookingFormCard
              selectedChargerId={selectedChargerId}
              onSelectCharger={setSelectedChargerId}
              startTime={draftStartTime}
              durationHours={draftDuration}
              onChangeSlot={handleChangeSlot}
            />
          </div>
        </div>
      </main>

      <ReservationsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onFocusReservation={handleFocusReservation}
      />
    </div>
  );
}

export default App;

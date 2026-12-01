import { ChargerMapCard } from "@/features/chargers";
import { EnergyMixDays, OptimalWindowCard } from "@/features/energy-mix";
import { BookingFormCard, ScheduleCalendarCard } from "@/features/reservations";

export function App() {
  return (
    <div className="relative ">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-32 z-0 h-[75vh] w-[80vw] max-w-6xl rounded-full bg-emerald-600/20 blur-[140px]"
      />

      <main className="relative z-10 min-h-dvh flex w-full flex-col gap-3 p-4 lg:h-dvh">
        <OptimalWindowCard />
        <EnergyMixDays />

        <div className="grid  flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
          <ChargerMapCard />

          <div className="flex  flex-col gap-3">
            <ScheduleCalendarCard />
            <BookingFormCard />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

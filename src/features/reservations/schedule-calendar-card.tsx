export function ScheduleCalendarCard() {
  return (
    <section className="flex min-h-56 flex-1 flex-col justify-between rounded-2xl border bg-card p-4 backdrop-blur-xl lg:min-h-0">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold">Station Calendar</span>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 font-medium">
          Reservations (0)
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Reserved slots timeline &amp; drawer trigger
      </p>
    </section>
  );
}

export function BookingFormCard() {
  return (
    <section className="flex shrink-0 flex-col gap-1.5 rounded-2xl border bg-card p-4 backdrop-blur-xl">
      <span className="text-xs font-semibold">Book Selected Charger</span>
      <p className="text-xs text-muted-foreground">
        Date · Start time (UTC) · Duration (1–6h)
      </p>
    </section>
  );
}

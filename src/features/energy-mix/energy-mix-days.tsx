const PLACEHOLDER_DAYS = ["Today", "Tomorrow", "Day +2"] as const;

export function EnergyMixDays() {
  return (
    <section className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3">
      {PLACEHOLDER_DAYS.map((label) => (
        <article
          key={label}
          className="flex flex-col gap-2 rounded-2xl border bg-card p-4 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">{label}</span>
            <span className="text-muted-foreground">UTC</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Daily clean energy % &amp; fuel mix
          </p>
        </article>
      ))}
    </section>
  );
}

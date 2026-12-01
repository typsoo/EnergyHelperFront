export function ChargerMapCard() {
  return (
    <section className="flex h-full min-h-64 flex-col justify-between rounded-2xl border bg-card p-4 backdrop-blur-xl lg:h-full">
      <span className="text-xs font-semibold">Charging Stations Map</span>
      <p className="text-xs text-muted-foreground">
        Interactive Leaflet map &amp; availability pins
      </p>
    </section>
  );
}

import { useSuspenseQueries } from "@tanstack/react-query";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip } from "react-leaflet";

import { QueryBoundary } from "@/components/query-boundary";
import {
  chargersQueryOptions,
  reservationsQueryOptions,
  type ChargerDto,
} from "@/lib/api";
import { findConflictingReservation, isStartTimeInPast } from "@/lib/time";

const DEFAULT_UK_CENTER: [number, number] = [51.509, -0.118];
const POSITRON_TILES =
  "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5j1c_1_3d0cc81b1d00ad1534361373";
const POSITRON_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export interface ChargerMapCardProps {
  selectedChargerId: number | null;
  onSelectCharger: (chargerId: number) => void;
  startTime: string;
  durationHours: number;
}

function createChargerPinIcon(
  charger: ChargerDto,
  isBusy: boolean,
  isSelected: boolean,
): L.DivIcon {
  const pillClasses = isSelected
    ? isBusy
      ? "border-destructive bg-destructive text-destructive-foreground ring-4 ring-destructive/25"
      : "border-primary bg-primary text-primary-foreground ring-4 ring-primary/25"
    : isBusy
      ? "border-destructive bg-red-50 text-destructive hover:bg-red-100"
      : "border-primary bg-white text-foreground hover:bg-accent";

  const dotClasses = isSelected
    ? "bg-white"
    : isBusy
      ? "bg-destructive"
      : "bg-primary";

  const label = `${charger.powerKw}kW`;

  return L.divIcon({
    className: "bg-transparent ",
    iconSize: [0, 0],
    html: `<div class="inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 font-mono text-[11px] font-semibold  shadow-sm  ${pillClasses}">
      <span class="size-2 shrink-0 rounded-full ${dotClasses}"></span>
      <span>${label}</span>
    </div>`,
  });
}

function ChargerMapSkeleton() {
  return (
    <section
      aria-label="Charging Stations Map Loading"
      className="h-full min-h-64 animate-pulse rounded-2xl border bg-card backdrop-blur-xl"
    />
  );
}

function ChargerMapContent({
  selectedChargerId,
  onSelectCharger,
  startTime,
  durationHours,
}: ChargerMapCardProps) {
  const [{ data: chargers }, { data: reservations }] = useSuspenseQueries({
    queries: [chargersQueryOptions(), reservationsQueryOptions()],
  });

  const activeChargerId = selectedChargerId ?? chargers[0]?.id ?? null;
  const slotInPast = isStartTimeInPast(startTime);

  return (
    <section
      aria-label="Charging Stations Map"
      className="relative z-0 h-full min-h-64 overflow-hidden rounded-2xl border bg-card"
    >
      <MapContainer
        center={DEFAULT_UK_CENTER}
        zoom={12}
        zoomControl={false}
        className="size-full"
      >
        <TileLayer attribution={POSITRON_ATTRIBUTION} url={POSITRON_TILES} />

        {chargers.map((charger) => {
          const conflict = findConflictingReservation(
            reservations,
            charger.id,
            startTime,
            durationHours,
          );
          const isBusy = Boolean(conflict) || slotInPast;
          const isSelected = charger.id === activeChargerId;

          return (
            <Marker
              key={charger.id}
              position={[charger.latitude, charger.longitude]}
              icon={createChargerPinIcon(charger, isBusy, isSelected)}
              zIndexOffset={isSelected ? 500 : 0}
              eventHandlers={{ click: () => onSelectCharger(charger.id) }}
            >
              <Tooltip direction="top" offset={[0, -18]}>
                <span className="font-mono text-[11px]">
                  {charger.streetAddress}, {charger.city}
                </span>
              </Tooltip>
            </Marker>
          );
        })}
      </MapContainer>
    </section>
  );
}

export function ChargerMapCard(props: ChargerMapCardProps) {
  return (
    <QueryBoundary fallback={<ChargerMapSkeleton />}>
      <ChargerMapContent {...props} />
    </QueryBoundary>
  );
}

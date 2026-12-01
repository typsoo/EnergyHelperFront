import type { KnownFuelType } from "@/lib/api";

export interface FuelMeta {
  key: KnownFuelType;
  label: string;
  color: string;
  clean: boolean;
}

export const FUEL_META: readonly FuelMeta[] = [
  { key: "wind", label: "Wind", color: "#1b7a6b", clean: true },
  { key: "nuclear", label: "Nuclear", color: "#459bb0", clean: true },
  { key: "solar", label: "Solar", color: "#df9e2e", clean: true },
  { key: "biomass", label: "Biomass", color: "#68ab6c", clean: true },
  { key: "hydro", label: "Hydro", color: "#76b9c9", clean: true },
  { key: "gas", label: "Gas", color: "#d6926c", clean: false },
  { key: "imports", label: "Imports", color: "#a594ba", clean: false },
  { key: "coal", label: "Coal", color: "#8e9c98", clean: false },
  { key: "other", label: "Other", color: "#b6c2be", clean: false },
];

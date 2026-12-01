export const CLEAN_FUELS = [
  "biomass",
  "nuclear",
  "hydro",
  "wind",
  "solar",
] as const;

export const OTHER_FUELS = ["coal", "gas", "imports", "other"] as const;

export type CleanFuelType = (typeof CLEAN_FUELS)[number];
export type OtherFuelType = (typeof OTHER_FUELS)[number];
export type KnownFuelType = CleanFuelType | OtherFuelType;
export type FuelType = KnownFuelType | (string & {});

export interface DailyEnergyMixDto {
  date: string;
  cleanEnergyPerc: number;
  averageFuelPerc: Partial<Record<FuelType, number>>;
  intervalsCount: number;
  partial: boolean;
}

export interface OptimalWindowDto {
  startTime: string;
  endTime: string;
  averageCleanEnergyPerc: number;
}

export interface ChargerDto {
  id: number;
  code: string;
  name: string;
  streetAddress: string;
  city: string;
  powerKw: number;
  latitude: number;
  longitude: number;
}

export type ReservationStatus = "ACTIVE" | "CANCELLED";

export interface ReservationDto {
  id: number;
  chargerId: number;
  chargerCode: string;
  chargerName: string;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface ReservationRequest {
  chargerId: number;
  startTime: string;
  durationHours: number;
}

export interface ReservationsFilter {
  chargerId?: number;
  from?: string;
  to?: string;
}

export interface ApiProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  timestamp?: string;
  resource?: "CHARGER" | "RESERVATION" | "ENERGY_MIX";
  identifier?: string;
  reason?: "TIME_SLOT_OVERLAP";
  errors?: string[];
}

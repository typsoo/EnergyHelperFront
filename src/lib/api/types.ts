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
  /** UTC ISO-8601 */
  startTime: string;
  /** UTC ISO-8601 (computed by backend as startTime + durationHours) */
  endTime: string;
  status: ReservationStatus;
  /** UTC ISO-8601 */
  createdAt: string;
}

export interface ReservationRequest {
  chargerId: number;
  /** UTC ISO-8601; must NOT be in the past relative to server UTC clock */
  startTime: string;
  /** Integer 1..6 (full hours only) */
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
  /** Always present — safe, user-friendly explanation of what went wrong */
  detail: string;
  instance?: string;
  timestamp?: string;
  /** Present on 404 and 409 domain errors */
  resource?: "CHARGER" | "RESERVATION" | "ENERGY_MIX";
  /** Present on 404 errors (stringified missing ID) */
  identifier?: string;
  /** Present on 409 conflict errors */
  reason?: "TIME_SLOT_OVERLAP";
  /** Present on 400 bean/parameter validation errors */
  errors?: string[];
}

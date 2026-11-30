export const CLEAN_FUELS = [
  'biomass',
  'nuclear',
  'hydro',
  'wind',
  'solar',
] as const

export const OTHER_FUELS = ['coal', 'gas', 'imports', 'other'] as const

export type CleanFuelType = (typeof CLEAN_FUELS)[number]
export type OtherFuelType = (typeof OTHER_FUELS)[number]
export type KnownFuelType = CleanFuelType | OtherFuelType
export type FuelType = KnownFuelType | (string & {})

export interface DailyEnergyMixDto {
  /** UTC calendar date in YYYY-MM-DD format (today, tomorrow, dayAfterTomorrow) */
  date: string
  /** Daily average sum of clean sources: biomass + nuclear + hydro + wind + solar (0..100, 2 decimals) */
  cleanEnergyPerc: number
  /** Daily average percentage per fuel source (keys sorted alphabetically, 2 decimals). Empty object if intervalsCount === 0 */
  averageFuelPerc: Partial<Record<FuelType, number>>
  /** Number of 30-minute intervals available for this day (0..48) */
  intervalsCount: number
  /** True when intervalsCount < 48 */
  partial: boolean
}

export interface OptimalWindowDto {
  /** Window start timestamp in UTC ISO-8601 (aligned to a future 30-minute boundary) */
  startTime: string
  /** Window end timestamp in UTC ISO-8601 (startTime + hours) */
  endTime: string
  /** Mean clean energy percentage across all 2 * hours 30-min slots in this window (2 decimals) */
  averageCleanEnergyPerc: number
}

export interface ChargerDto {
  id: number
  /** Unique human-readable station code, e.g. "LDN-SOHO-01" */
  code: string
  name: string
  streetAddress: string
  city: string
  /** Charging power in kW (e.g. 50, 75, 100, 150) */
  powerKw: number
  latitude: number
  longitude: number
}

export type ReservationStatus = 'ACTIVE' | 'CANCELLED'

export interface ReservationDto {
  id: number
  chargerId: number
  chargerCode: string
  chargerName: string
  /** UTC ISO-8601 */
  startTime: string
  /** UTC ISO-8601 (computed by backend as startTime + durationHours) */
  endTime: string
  status: ReservationStatus
  /** UTC ISO-8601 */
  createdAt: string
}

export interface ReservationRequest {
  chargerId: number
  /** UTC ISO-8601; must NOT be in the past relative to server UTC clock */
  startTime: string
  /** Integer 1..6 (full hours only) */
  durationHours: number
}

export interface ReservationsFilter {
  chargerId?: number
  from?: string
  to?: string
}

export interface ApiProblemDetail {
  type: string
  title: string
  status: number
  /** Always present — safe, user-friendly explanation of what went wrong */
  detail: string
  instance?: string
  timestamp?: string
  /** Present on 404 and 409 domain errors */
  resource?: 'CHARGER' | 'RESERVATION' | 'ENERGY_MIX'
  /** Present on 404 errors (stringified missing ID) */
  identifier?: string
  /** Present on 409 conflict errors */
  reason?: 'TIME_SLOT_OVERLAP'
  /** Present on 400 bean/parameter validation errors */
  errors?: string[]
}

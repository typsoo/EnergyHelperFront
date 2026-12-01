import type { DailyEnergyMixDto, ReservationDto } from "./api/types";

const HALF_HOUR_MS = 30 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

const utcShortDateFmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const utcDayMonthFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Formats a Date into canonical UTC ISO-8601 without milliseconds when `.000Z`,
 * e.g. `"2026-11-30T23:30:00Z"`.
 */
export function toUtcIso(input: Date | string | number): string {
  const date = input instanceof Date ? input : new Date(input);
  return date.toISOString().replace(".000Z", "Z");
}

/**
 * Builds a UTC ISO timestamp from a `"YYYY-MM-DD"` UTC date and `"HH:mm"` time.
 */
export function buildUtcSlotIso(utcDate: string, timeHHmm: string): string {
  const [hoursStr = "00", minutesStr = "00"] = timeHHmm.split(":");
  const [yearStr, monthStr, dayStr] = utcDate.split("-");
  const ms = Date.UTC(
    Number(yearStr),
    Number(monthStr) - 1,
    Number(dayStr),
    Number(hoursStr),
    Number(minutesStr),
    0,
    0,
  );
  return toUtcIso(ms);
}

/**
 * Extracts `{ date: "YYYY-MM-DD", time: "HH:mm", hours, minutes }` in UTC.
 */
export function extractUtcDateAndTime(iso: string): {
  date: string;
  time: string;
  hours: number;
  minutes: number;
} {
  const d = new Date(iso);
  const year = d.getUTCFullYear();
  const month = pad2(d.getUTCMonth() + 1);
  const day = pad2(d.getUTCDate());
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();

  return {
    date: `${year}-${month}-${day}`,
    time: `${pad2(hours)}:${pad2(minutes)}`,
    hours,
    minutes,
  };
}

/**
 * Returns `startTime + hours` as a canonical UTC ISO string.
 */
export function addHoursUtc(startIso: string, hours: number): string {
  return toUtcIso(Date.parse(startIso) + hours * ONE_HOUR_MS);
}

/**
 * Computes full/fractional hours between two ISO timestamps.
 */
export function getDurationHours(startIso: string, endIso: string): number {
  const diffMs = Date.parse(endIso) - Date.parse(startIso);
  return Math.round((diffMs / ONE_HOUR_MS) * 100) / 100;
}

/**
 * Returns the nearest strictly-future 30-minute UTC boundary from `now`
 * (adds a 1-minute safety buffer so the slot does not expire immediately).
 */
export function getNextHalfHourUtc(now: Date = new Date()): string {
  const bufferedMs = now.getTime() + 60_000;
  const nextBoundaryMs = Math.ceil(bufferedMs / HALF_HOUR_MS) * HALF_HOUR_MS;
  return toUtcIso(nextBoundaryMs);
}

/**
 * Returns the nearest strictly-future full-hour (`:00`) UTC boundary from `now`.
 */
export function getNextFullHourUtc(now: Date = new Date()): string {
  const bufferedMs = now.getTime() + 60_000;
  const nextHourMs = Math.ceil(bufferedMs / ONE_HOUR_MS) * ONE_HOUR_MS;
  return toUtcIso(nextHourMs);
}

/**
 * Rounds an ISO timestamp up to the nearest full UTC hour (`:00`), keeping `:00` unchanged.
 */
export function ceilToFullHourUtc(iso: string): string {
  const ms = Date.parse(iso);
  return toUtcIso(Math.ceil(ms / ONE_HOUR_MS) * ONE_HOUR_MS);
}

/**
 * Generates all 24 `"HH:00"` full-hour UTC time options (`"00:00"` .. `"23:00"`).
 */
export function getFullHourTimeOptions(): string[] {
  return Array.from({ length: 24 }, (_, h) => `${pad2(h)}:00`);
}

/**
 * Generates all 48 `"HH:mm"` 30-minute UTC time options (`"00:00"` .. `"23:30"`).
 */
export function getHalfHourTimeOptions(): string[] {
  const slots: string[] = [];
  for (let h = 0; h < 24; h++) {
    slots.push(`${pad2(h)}:00`);
    slots.push(`${pad2(h)}:30`);
  }
  return slots;
}

/**
 * Checks whether `startIso` is strictly in the past relative to `now`.
 */
export function isStartTimeInPast(
  startIso: string,
  now: Date = new Date(),
): boolean {
  return Date.parse(startIso) < now.getTime();
}

/**
 * Half-open interval `[startA, endA)` vs `[startB, endB)` overlap check.
 * Adjacent intervals (e.g. `10:00–12:00` and `12:00–14:00`) do NOT conflict.
 */
export function doIntervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const a0 = Date.parse(startA);
  const a1 = Date.parse(endA);
  const b0 = Date.parse(startB);
  const b1 = Date.parse(endB);
  return a0 < b1 && b0 < a1;
}

/**
 * Finds the first active reservation on `chargerId` that overlaps `[startIso, startIso + durationHours)`.
 */
export function findConflictingReservation(
  reservations: readonly ReservationDto[],
  chargerId: number,
  startIso: string,
  durationHours: number,
): ReservationDto | undefined {
  const endIso = addHoursUtc(startIso, durationHours);
  return reservations.find(
    (res) =>
      res.status === "ACTIVE" &&
      res.chargerId === chargerId &&
      doIntervalsOverlap(startIso, endIso, res.startTime, res.endTime),
  );
}

/**
 * Finds the index of the cleanest day in the 3-day energy mix array.
 */
export function findCleanestDayIndex(
  days: readonly DailyEnergyMixDto[],
): number {
  if (days.length === 0) return -1;
  let bestIdx = 0;
  for (let i = 1; i < days.length; i++) {
    if (days[i].cleanEnergyPerc > days[bestIdx].cleanEnergyPerc) {
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Formats a `"YYYY-MM-DD"` UTC date string, e.g. `"Today · Mon, 30 Nov"`.
 */
export function formatUtcDayHeading(
  utcDate: string,
  dayIndex?: number,
): string {
  const [y, m, d] = utcDate.split("-").map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const formatted = utcShortDateFmt.format(dateObj);

  if (dayIndex === 0) return `Today · ${formatted}`;
  if (dayIndex === 1) return `Tomorrow · ${formatted}`;
  return formatted;
}

/**
 * Formats an ISO timestamp to `"HH:mm"` in UTC.
 */
export function formatUtcTime(iso: string): string {
  return extractUtcDateAndTime(iso).time;
}

/**
 * Formats `[startIso, endIso)` in UTC, clearly handling midnight crossovers:
 * - Same UTC date: `"30 Nov, 14:00–17:00 UTC"`
 * - Overnight: `"30 Nov 23:30 → 1 Dec 02:30 UTC"`
 */
export function formatUtcSlotRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const startParts = extractUtcDateAndTime(startIso);
  const endParts = extractUtcDateAndTime(endIso);

  const startDayLabel = utcDayMonthFmt.format(start);
  if (startParts.date === endParts.date) {
    return `${startDayLabel}, ${startParts.time}-${endParts.time} UTC`;
  }

  const endDayLabel = utcDayMonthFmt.format(end);
  return `${startDayLabel} ${startParts.time} → ${endDayLabel} ${endParts.time} UTC`;
}

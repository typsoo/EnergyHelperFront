import type { ChargerDto, ReservationDto } from "@/lib/api";
import {
  addHoursUtc,
  ceilToFullHourUtc,
  extractUtcDateAndTime,
  findConflictingReservation,
  formatUtcSlotRange,
  getFullHourTimeOptions,
  isStartTimeInPast,
} from "@/lib/time";

export const TIME_OPTIONS = getFullHourTimeOptions();
export const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

export function getTodayUtcDate(now: Date = new Date()): string {
  return extractUtcDateAndTime(now.toISOString()).date;
}

export function resolveActiveCharger(
  chargers: readonly ChargerDto[],
  selectedChargerId: number | null,
): ChargerDto | undefined {
  return chargers.find((c) => c.id === selectedChargerId) ?? chargers[0];
}

export interface BookingSlotEvaluation {
  conflict: ReservationDto | undefined;
  slotInPast: boolean;
  isBookable: boolean;
  warningMessage: string | null;
}

export function evaluateBookingSlot(
  reservations: readonly ReservationDto[],
  charger: ChargerDto | undefined,
  startTime: string,
  durationHours: number,
  now?: Date,
): BookingSlotEvaluation {
  const slotInPast = isStartTimeInPast(startTime, now);
  const conflict = charger
    ? findConflictingReservation(
        reservations,
        charger.id,
        startTime,
        durationHours,
      )
    : undefined;

  const warningMessage = slotInPast
    ? "Selected start time is in the past. Choose an upcoming slot."
    : conflict && charger
      ? `${charger.name} is already reserved (${formatUtcSlotRange(conflict.startTime, conflict.endTime)}).`
      : null;

  return {
    conflict,
    slotInPast,
    isBookable: Boolean(charger) && !slotInPast && !conflict,
    warningMessage,
  };
}

export function findNextAvailableStartUtc(
  reservations: readonly ReservationDto[],
  chargerId: number,
  fromIso: string,
  durationHours: number,
): string {
  let candidate = ceilToFullHourUtc(fromIso);
  for (let step = 0; step < 168; step++) {
    const conflict = findConflictingReservation(
      reservations,
      chargerId,
      candidate,
      durationHours,
    );
    if (!conflict) {
      return candidate;
    }
    candidate = ceilToFullHourUtc(conflict.endTime);
  }
  return addHoursUtc(ceilToFullHourUtc(fromIso), durationHours);
}

function toIcsUtcTimestamp(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}

export function buildReservationsIcs(
  reservations: readonly ReservationDto[],
  now: Date = new Date(),
): string {
  const stamp = toIcsUtcTimestamp(now.toISOString());
  const events = reservations.map((res) =>
    [
      "BEGIN:VEVENT",
      `UID:reservation-${res.id}@energyhelper`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsUtcTimestamp(res.startTime)}`,
      `DTEND:${toIcsUtcTimestamp(res.endTime)}`,
      `SUMMARY:${escapeIcsText(`EV Charging · ${res.chargerName}`)}`,
      `DESCRIPTION:${escapeIcsText(`Charger code: ${res.chargerCode}`)}`,
      "END:VEVENT",
    ].join("\r\n"),
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EnergyHelper//EV Charging//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadReservationsIcs(
  reservations: readonly ReservationDto[],
  filename = "reservations.ics",
): void {
  if (reservations.length === 0) return;
  const content = buildReservationsIcs(reservations);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

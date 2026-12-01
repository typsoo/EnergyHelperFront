import type { ChargerDto, ReservationDto } from "@/lib/api";
import {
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
    ? "Selected start time is in the past (UTC). Choose an upcoming slot."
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

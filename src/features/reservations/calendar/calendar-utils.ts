import type { CSSProperties } from "react";
import type { EventInput } from "@fullcalendar/react";

import type { ChargerDto, ReservationDto } from "@/lib/api";
import {
  addHoursUtc,
  formatUtcTime,
  isStartTimeInPast,
  toUtcIso,
} from "@/lib/time";

import { evaluateBookingSlot } from "../reservation-utils";

export const DRAFT_SLOT_EVENT_ID = "draft-slot";

export const CALENDAR_THEME_VARS = {
  "--fc-breezy-background": "transparent",
  "--fc-breezy-primary": "#1b7a6b",
  "--fc-breezy-primary-over": "#146155",
  "--fc-breezy-now": "#d65b50",
} as CSSProperties;

export type CalendarSelectionResult =
  | { ok: true; hours: number }
  | { ok: false; error: string };

export function normalizeCalendarUtcStr(raw: string, fallbackDate: Date): string {
  if (!raw.includes("T")) {
    return `${raw}T09:00:00Z`;
  }
  return toUtcIso(raw.endsWith("Z") ? raw : `${raw}Z` || fallbackDate);
}

export function validateCalendarSelection(
  startIso: string,
  endIso: string,
  now?: Date,
): CalendarSelectionResult {
  if (isStartTimeInPast(startIso, now)) {
    return { ok: false, error: "Cannot select a slot in the past." };
  }

  const diffMinutes = Math.round(
    (Date.parse(endIso) - Date.parse(startIso)) / 60_000,
  );

  if (diffMinutes < 60 || diffMinutes > 360) {
    return {
      ok: false,
      error: "Charging duration must be between 1 and 6 hours.",
    };
  }

  if (diffMinutes % 60 !== 0) {
    return {
      ok: false,
      error: "Charging duration must be in full hours (1 to 6h).",
    };
  }

  return { ok: true, hours: diffMinutes / 60 };
}

export function buildChargerCalendarEvents(
  reservations: readonly ReservationDto[],
  charger: ChargerDto | undefined,
  startTime: string,
  durationHours: number,
  now?: Date,
): EventInput[] {
  const chargerReservations = charger
    ? reservations.filter((r) => r.chargerId === charger.id)
    : [];

  const { isBookable } = evaluateBookingSlot(
    reservations,
    charger,
    startTime,
    durationHours,
    now,
  );

  const reservedEvents: EventInput[] = chargerReservations.map((res) => ({
    id: `res-${res.id}`,
    title: `Reserved ${formatUtcTime(res.startTime)}-${formatUtcTime(res.endTime)}`,
    start: res.startTime,
    end: res.endTime,
    editable: false,
    backgroundColor: "#d65b50",
    borderColor: "#b8443a",
    textColor: "#ffffff",
  }));

  if (!isBookable) {
    return reservedEvents;
  }

  return [
    ...reservedEvents,
    {
      id: DRAFT_SLOT_EVENT_ID,
      title: `Selected (${durationHours}h)`,
      start: startTime,
      end: addHoursUtc(startTime, durationHours),
      editable: true,
      backgroundColor: "rgba(27, 122, 107, 0.22)",
      borderColor: "#1b7a6b",
      textColor: "#172825",
    },
  ];
}

export function isDraftOverlapAllowed(event: { id: string }): boolean {
  return event.id === DRAFT_SLOT_EVENT_ID;
}

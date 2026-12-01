import { describe, expect, it } from "vitest";

import type { ChargerDto, ReservationDto } from "@/lib/api";

import {
  buildChargerCalendarEvents,
  DRAFT_SLOT_EVENT_ID,
  isDraftOverlapAllowed,
  normalizeCalendarUtcStr,
  validateCalendarSelection,
} from "../calendar/calendar-utils";
import {
  buildReservationsIcs,
  evaluateBookingSlot,
  findNextAvailableStartUtc,
  getTodayUtcDate,
  resolveActiveCharger,
} from "../reservation-utils";

const CHARGERS: ChargerDto[] = [
  {
    id: 1,
    code: "LDN-SOHO-01",
    name: "Soho Fast Hub",
    streetAddress: "14 Brewer St",
    city: "London",
    powerKw: 50,
    latitude: 51.5123,
    longitude: -0.1342,
  },
  {
    id: 2,
    code: "LDN-CWHF-02",
    name: "Canary Wharf Supercharge",
    streetAddress: "10 Cabot Square",
    city: "London",
    powerKw: 150,
    latitude: 51.5054,
    longitude: -0.0235,
  },
];

const RESERVATIONS: ReservationDto[] = [
  {
    id: 100,
    chargerId: 1,
    chargerCode: "LDN-SOHO-01",
    chargerName: "Soho Fast Hub",
    startTime: "2026-12-02T12:00:00Z",
    endTime: "2026-12-02T15:00:00Z",
    status: "ACTIVE",
    createdAt: "2026-12-01T10:00:00Z",
  },
];

const FIXED_NOW = new Date("2026-12-01T12:00:00Z");

describe("reservation-utils", () => {
  it("resolves selected charger or falls back to the first charger", () => {
    expect(resolveActiveCharger(CHARGERS, 2)?.id).toBe(2);
    expect(resolveActiveCharger(CHARGERS, null)?.id).toBe(1);
    expect(resolveActiveCharger(CHARGERS, 999)?.id).toBe(1);
    expect(resolveActiveCharger([], null)).toBeUndefined();
  });

  it("extracts current UTC date string", () => {
    expect(getTodayUtcDate(new Date("2026-12-01T23:45:00Z"))).toBe(
      "2026-12-01",
    );
  });

  it("marks free future slots as bookable and adjacent slots as valid", () => {
    const adjacentEvaluation = evaluateBookingSlot(
      RESERVATIONS,
      CHARGERS[0],
      "2026-12-02T15:00:00Z",
      2,
      FIXED_NOW,
    );
    expect(adjacentEvaluation.isBookable).toBe(true);
    expect(adjacentEvaluation.warningMessage).toBeNull();
  });

  it("blocks past slots and overlapping slots with clear warning messages", () => {
    const pastEval = evaluateBookingSlot(
      RESERVATIONS,
      CHARGERS[0],
      "2026-12-01T10:00:00Z",
      2,
      FIXED_NOW,
    );
    expect(pastEval.isBookable).toBe(false);
    expect(pastEval.slotInPast).toBe(true);
    expect(pastEval.warningMessage).toContain("past");

    const overlapEval = evaluateBookingSlot(
      RESERVATIONS,
      CHARGERS[0],
      "2026-12-02T13:00:00Z",
      2,
      FIXED_NOW,
    );
    expect(overlapEval.isBookable).toBe(false);
    expect(overlapEval.conflict?.id).toBe(100);
    expect(overlapEval.warningMessage).toContain("Soho Fast Hub");
  });

  it("advances past consecutive reservations to the next free start hour", () => {
    const stacked: ReservationDto[] = [
      ...RESERVATIONS,
      {
        id: 101,
        chargerId: 1,
        chargerCode: "LDN-SOHO-01",
        chargerName: "Soho Fast Hub",
        startTime: "2026-12-02T15:00:00Z",
        endTime: "2026-12-02T17:00:00Z",
        status: "ACTIVE",
        createdAt: "2026-12-01T10:00:00Z",
      },
    ];
    expect(
      findNextAvailableStartUtc(stacked, 1, "2026-12-02T15:00:00Z", 2),
    ).toBe("2026-12-02T17:00:00Z");
  });

  it("formats reservations into RFC 5545 .ics calendar payload with CRLF line endings", () => {
    const ics = buildReservationsIcs(RESERVATIONS, FIXED_NOW);
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("UID:reservation-100@energyhelper\r\n");
    expect(ics).toContain("DTSTART:20261202T120000Z\r\n");
    expect(ics).toContain("DTEND:20261202T150000Z\r\n");
    expect(ics).toContain("SUMMARY:EV Charging · Soho Fast Hub\r\n");
    expect(ics).toContain("END:VCALENDAR\r\n");
  });
});

describe("calendar-utils", () => {
  it("normalizes FullCalendar date strings into canonical UTC ISO strings", () => {
    const fallback = new Date("2026-12-02T10:00:00Z");
    expect(normalizeCalendarUtcStr("2026-12-02", fallback)).toBe(
      "2026-12-02T09:00:00Z",
    );
    expect(normalizeCalendarUtcStr("2026-12-02T14:00:00", fallback)).toBe(
      "2026-12-02T14:00:00Z",
    );
    expect(normalizeCalendarUtcStr("2026-12-02T14:00:00Z", fallback)).toBe(
      "2026-12-02T14:00:00Z",
    );
  });

  it("validates calendar selections for past times, 1..6h bounds, and full hours", () => {
    expect(
      validateCalendarSelection(
        "2026-12-01T10:00:00Z",
        "2026-12-01T12:00:00Z",
        FIXED_NOW,
      ),
    ).toEqual({
      ok: false,
      error: "Cannot select a slot in the past.",
    });

    expect(
      validateCalendarSelection(
        "2026-12-02T10:00:00Z",
        "2026-12-02T10:30:00Z",
        FIXED_NOW,
      ),
    ).toEqual({
      ok: false,
      error: "Charging duration must be between 1 and 6 hours.",
    });

    expect(
      validateCalendarSelection(
        "2026-12-02T10:00:00Z",
        "2026-12-02T17:00:00Z",
        FIXED_NOW,
      ),
    ).toEqual({
      ok: false,
      error: "Charging duration must be between 1 and 6 hours.",
    });

    expect(
      validateCalendarSelection(
        "2026-12-02T10:00:00Z",
        "2026-12-02T12:30:00Z",
        FIXED_NOW,
      ),
    ).toEqual({
      ok: false,
      error: "Charging duration must be in full hours (1 to 6h).",
    });

    expect(
      validateCalendarSelection(
        "2026-12-02T10:00:00Z",
        "2026-12-02T13:00:00Z",
        FIXED_NOW,
      ),
    ).toEqual({
      ok: true,
      hours: 3,
    });
  });

  it("builds calendar events and hides draft-slot when overlapping an active reservation", () => {
    const freeEvents = buildChargerCalendarEvents(
      RESERVATIONS,
      CHARGERS[0],
      "2026-12-02T09:00:00Z",
      2,
      FIXED_NOW,
    );
    expect(freeEvents).toHaveLength(2);
    expect(freeEvents.some((e) => e.id === DRAFT_SLOT_EVENT_ID)).toBe(true);

    const conflictingEvents = buildChargerCalendarEvents(
      RESERVATIONS,
      CHARGERS[0],
      "2026-12-02T13:00:00Z",
      2,
      FIXED_NOW,
    );
    expect(conflictingEvents).toHaveLength(1);
    expect(conflictingEvents[0].id).toBe("res-100");
  });

  it("allows selection overlap only for the draft-slot preview event", () => {
    expect(isDraftOverlapAllowed({ id: DRAFT_SLOT_EVENT_ID })).toBe(true);
    expect(isDraftOverlapAllowed({ id: "res-100" })).toBe(false);
  });
});

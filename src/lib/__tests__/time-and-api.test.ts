import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, energyHelperApi, getUserErrorMessage } from "../api/client";
import type { DailyEnergyMixDto, ReservationDto } from "../api/types";
import {
  buildUtcSlotIso,
  doIntervalsOverlap,
  extractUtcDateAndTime,
  findCleanestDayIndex,
  findConflictingReservation,
  formatUtcSlotRange,
  getNextHalfHourUtc,
  isStartTimeInPast,
} from "../time";

describe("UTC time & half-open interval utilities", () => {
  it("builds and extracts UTC dates and 30-minute times without local timezone drift", () => {
    const iso = buildUtcSlotIso("2026-11-30", "23:30");
    expect(iso).toBe("2026-11-30T23:30:00Z");
    expect(extractUtcDateAndTime(iso)).toEqual({
      date: "2026-11-30",
      time: "23:30",
      hours: 23,
      minutes: 30,
    });
  });

  it("rounds strictly forward to the next upcoming 30-minute UTC boundary", () => {
    expect(getNextHalfHourUtc(new Date("2026-11-30T21:12:00Z"))).toBe(
      "2026-11-30T21:30:00Z",
    );
    // Even right on 21:30:00Z, 1-minute safety buffer advances to 22:00:00Z so it never becomes past
    expect(getNextHalfHourUtc(new Date("2026-11-30T21:30:00Z"))).toBe(
      "2026-11-30T22:00:00Z",
    );
  });

  it("detects past start times relative to server UTC clock", () => {
    const now = new Date("2026-11-30T21:30:00Z");
    expect(isStartTimeInPast("2026-11-30T21:00:00Z", now)).toBe(true);
    expect(isStartTimeInPast("2026-11-30T21:30:00Z", now)).toBe(false);
    expect(isStartTimeInPast("2026-11-30T22:00:00Z", now)).toBe(false);
  });

  it("treats intervals as half-open [startTime, endTime) so adjacent reservations do not conflict", () => {
    // Adjacent 10:00-12:00 and 12:00-14:00 -> allowed per APIS.md
    expect(
      doIntervalsOverlap(
        "2026-12-01T10:00:00Z",
        "2026-12-01T12:00:00Z",
        "2026-12-01T12:00:00Z",
        "2026-12-01T14:00:00Z",
      ),
    ).toBe(false);

    // Partial overlap 11:30-13:30 vs 10:00-12:00 -> conflict
    expect(
      doIntervalsOverlap(
        "2026-12-01T11:30:00Z",
        "2026-12-01T13:30:00Z",
        "2026-12-01T10:00:00Z",
        "2026-12-01T12:00:00Z",
      ),
    ).toBe(true);
  });

  it("checks conflicts per charger and ignores other chargers or cancelled reservations", () => {
    const reservations: ReservationDto[] = [
      {
        id: 1,
        chargerId: 10,
        chargerCode: "LDN-SOHO-01",
        chargerName: "Soho Fast Hub",
        startTime: "2026-12-01T12:00:00Z",
        endTime: "2026-12-01T15:00:00Z",
        status: "ACTIVE",
        createdAt: "2026-11-30T20:00:00Z",
      },
      {
        id: 2,
        chargerId: 10,
        chargerCode: "LDN-SOHO-01",
        chargerName: "Soho Fast Hub",
        startTime: "2026-12-01T15:00:00Z",
        endTime: "2026-12-01T17:00:00Z",
        status: "CANCELLED",
        createdAt: "2026-11-30T20:00:00Z",
      },
    ];

    // Same charger overlapping
    expect(
      findConflictingReservation(reservations, 10, "2026-12-01T14:00:00Z", 2)
        ?.id,
    ).toBe(1);

    // Same charger adjacent at 15:00 (and id=2 is CANCELLED)
    expect(
      findConflictingReservation(reservations, 10, "2026-12-01T15:00:00Z", 2),
    ).toBeUndefined();

    // Different charger at exact same time
    expect(
      findConflictingReservation(reservations, 99, "2026-12-01T12:00:00Z", 3),
    ).toBeUndefined();
  });

  it("formats both same-day and midnight-crossing UTC slot ranges clearly", () => {
    expect(
      formatUtcSlotRange("2026-12-01T14:00:00Z", "2026-12-01T17:00:00Z"),
    ).toBe("1 Dec, 14:00-17:00 UTC");

    expect(
      formatUtcSlotRange("2026-11-30T23:30:00Z", "2026-12-01T02:30:00Z"),
    ).toBe("30 Nov 23:30 → 1 Dec 02:30 UTC");
  });

  it("identifies the cleanest day index from DailyEnergyMixDto[]", () => {
    const days: DailyEnergyMixDto[] = [
      {
        date: "2026-11-30",
        cleanEnergyPerc: 55.42,
        averageFuelPerc: {},
        intervalsCount: 48,
        partial: false,
      },
      {
        date: "2026-12-01",
        cleanEnergyPerc: 62.1,
        averageFuelPerc: {},
        intervalsCount: 48,
        partial: false,
      },
      {
        date: "2026-12-02",
        cleanEnergyPerc: 49.5,
        averageFuelPerc: {},
        intervalsCount: 28,
        partial: true,
      },
    ];
    expect(findCleanestDayIndex(days)).toBe(1);
  });
});

describe("energyHelperApi client & RFC 9457 ProblemDetail handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses 409 TIME_SLOT_OVERLAP ProblemDetail into ApiError", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: "about:blank",
          title: "Reservation Time Overlap",
          status: 409,
          detail:
            "Charger 'LDN-SOHO-01' is already reserved between 2026-11-30T22:00:00Z and 2026-12-01T01:00:00Z",
          resource: "RESERVATION",
          reason: "TIME_SLOT_OVERLAP",
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/problem+json" },
        },
      ),
    );

    let caught: unknown;
    try {
      await energyHelperApi.createReservation({
        chargerId: 1,
        startTime: "2026-11-30T22:30:00Z",
        durationHours: 2,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.isTimeSlotOverlap).toBe(true);
    expect(getUserErrorMessage(apiErr)).toContain("already reserved");
  });

  it("handles 204 No Content on cancelReservation without JSON parse failure", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(
      energyHelperApi.cancelReservation(10),
    ).resolves.toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reservations/10"),
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});

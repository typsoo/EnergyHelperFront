import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, energyHelperApi, getUserErrorMessage } from "../api/client";
import type { DailyEnergyMixDto, ReservationDto } from "../api/types";
import {
  buildUtcSlotIso,
  ceilToFullHourUtc,
  doIntervalsOverlap,
  extractUtcDateAndTime,
  findCleanestDayIndex,
  findConflictingReservation,
  formatUtcDayHeading,
  formatUtcSlotRange,
  getDurationHours,
  getFullHourTimeOptions,
  getNextFullHourUtc,
  isStartTimeInPast,
} from "../time";

describe("UTC time and interval utilities", () => {
  it("builds and extracts UTC dates and times without local timezone drift", () => {
    const iso = buildUtcSlotIso("2026-11-30", "23:00");
    expect(iso).toBe("2026-11-30T23:00:00Z");
    expect(extractUtcDateAndTime(iso)).toEqual({
      date: "2026-11-30",
      time: "23:00",
      hours: 23,
      minutes: 0,
    });
  });

  it("rounds forward to the next full UTC hour and aligns non-integer timestamps", () => {
    expect(getNextFullHourUtc(new Date("2026-11-30T21:12:00Z"))).toBe(
      "2026-11-30T22:00:00Z",
    );
    expect(getNextFullHourUtc(new Date("2026-11-30T21:00:00Z"))).toBe(
      "2026-11-30T22:00:00Z",
    );
    expect(ceilToFullHourUtc("2026-11-30T23:30:00Z")).toBe(
      "2026-12-01T00:00:00Z",
    );
    expect(ceilToFullHourUtc("2026-11-30T14:00:00Z")).toBe(
      "2026-11-30T14:00:00Z",
    );
  });

  it("generates 24 full-hour UTC options and computes duration in hours", () => {
    const options = getFullHourTimeOptions();
    expect(options).toHaveLength(24);
    expect(options[0]).toBe("00:00");
    expect(options[23]).toBe("23:00");
    expect(
      getDurationHours("2026-12-01T10:00:00Z", "2026-12-01T14:00:00Z"),
    ).toBe(4);
  });

  it("detects past start times relative to server UTC clock", () => {
    const now = new Date("2026-11-30T21:00:00Z");
    expect(isStartTimeInPast("2026-11-30T20:00:00Z", now)).toBe(true);
    expect(isStartTimeInPast("2026-11-30T21:00:00Z", now)).toBe(false);
    expect(isStartTimeInPast("2026-11-30T22:00:00Z", now)).toBe(false);
  });

  it("treats intervals as half-open [startTime, endTime) so adjacent reservations do not conflict", () => {
    expect(
      doIntervalsOverlap(
        "2026-12-01T10:00:00Z",
        "2026-12-01T12:00:00Z",
        "2026-12-01T12:00:00Z",
        "2026-12-01T14:00:00Z",
      ),
    ).toBe(false);

    expect(
      doIntervalsOverlap(
        "2026-12-01T11:00:00Z",
        "2026-12-01T13:00:00Z",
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

    expect(
      findConflictingReservation(reservations, 10, "2026-12-01T14:00:00Z", 2)
        ?.id,
    ).toBe(1);
    expect(
      findConflictingReservation(reservations, 10, "2026-12-01T15:00:00Z", 2),
    ).toBeUndefined();
    expect(
      findConflictingReservation(reservations, 99, "2026-12-01T12:00:00Z", 3),
    ).toBeUndefined();
  });

  it("formats day headings and same-day or overnight UTC slot ranges", () => {
    expect(formatUtcDayHeading("2026-11-30", 0)).toContain("Today ·");
    expect(formatUtcDayHeading("2026-12-01", 1)).toContain("Tomorrow ·");

    expect(
      formatUtcSlotRange("2026-12-01T14:00:00Z", "2026-12-01T17:00:00Z"),
    ).toBe("1 Dec, 14:00-17:00 UTC");

    expect(
      formatUtcSlotRange("2026-11-30T23:00:00Z", "2026-12-01T02:00:00Z"),
    ).toBe("30 Nov 23:00 → 1 Dec 02:00 UTC");
  });

  it("identifies the cleanest day index and returns -1 for empty arrays", () => {
    expect(findCleanestDayIndex([])).toBe(-1);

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

describe("energyHelperApi client and RFC 9457 ProblemDetail handling", () => {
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
        startTime: "2026-11-30T22:00:00Z",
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

  it("joins validation errors array on 400 Bad Request and maps network TypeError", () => {
    const validationErr = new ApiError(400, {
      type: "about:blank",
      title: "Validation Error",
      status: 400,
      detail: "Request validation failed",
      errors: ["Duration must be between 1 and 6 full hours"],
    });
    expect(validationErr.isValidationError).toBe(true);
    expect(getUserErrorMessage(validationErr)).toBe(
      "Duration must be between 1 and 6 full hours",
    );
    expect(getUserErrorMessage(new TypeError("Failed to fetch"))).toContain(
      "Cannot reach the EnergyHelper backend",
    );
  });

  it("handles 204 No Content on cancelReservation without JSON parse failure", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(energyHelperApi.cancelReservation(10)).resolves.toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reservations/10"),
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});

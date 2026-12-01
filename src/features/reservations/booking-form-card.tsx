import { useState } from "react";
import { useSuspenseQueries } from "@tanstack/react-query";
import { toast } from "sonner";

import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  chargersQueryOptions,
  getUserErrorMessage,
  reservationsQueryOptions,
  useCreateReservationMutation,
} from "@/lib/api";
import {
  buildUtcSlotIso,
  extractUtcDateAndTime,
  formatUtcSlotRange,
} from "@/lib/time";

import {
  DURATION_OPTIONS,
  evaluateBookingSlot,
  findNextAvailableStartUtc,
  getTodayUtcDate,
  resolveActiveCharger,
  TIME_OPTIONS,
} from "./reservation-utils";

export interface BookingFormCardProps {
  selectedChargerId: number | null;
  onSelectCharger: (chargerId: number) => void;
  startTime: string;
  durationHours: number;
  onChangeSlot: (startTime: string, durationHours?: number) => void;
}

function BookingFormSkeleton() {
  return (
    <section
      aria-label="Booking Controls Loading"
      className="h-14 shrink-0 animate-pulse rounded-2xl border bg-card p-3 backdrop-blur-xl"
    />
  );
}

function BookingFormContent({
  selectedChargerId,
  onSelectCharger,
  startTime,
  durationHours,
  onChangeSlot,
}: BookingFormCardProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [{ data: chargers }, { data: reservations }] = useSuspenseQueries({
    queries: [chargersQueryOptions(), reservationsQueryOptions()],
  });
  const createMutation = useCreateReservationMutation();

  const activeCharger = resolveActiveCharger(chargers, selectedChargerId);
  const { date: utcDate, time: utcTime } = extractUtcDateAndTime(startTime);
  const { isBookable, warningMessage } = evaluateBookingSlot(
    reservations,
    activeCharger,
    startTime,
    durationHours,
  );

  const alertMessage = serverError ?? warningMessage;

  function handleReserve() {
    if (!activeCharger || !isBookable) return;

    setServerError(null);
    createMutation.mutate(
      {
        chargerId: activeCharger.id,
        startTime,
        durationHours,
      },
      {
        onSuccess: (created) => {
          const nextStart = findNextAvailableStartUtc(
            [...reservations, created],
            created.chargerId,
            created.endTime,
            durationHours,
          );
          onChangeSlot(nextStart);
          toast.success(
            `Reserved ${created.chargerName} (${formatUtcSlotRange(created.startTime, created.endTime)})`,
          );
        },
        onError: (err) => {
          const msg = getUserErrorMessage(err, "Failed to create reservation.");
          setServerError(msg);
          toast.error(msg);
        },
      },
    );
  }

  return (
    <section
      aria-label="Create Charger Reservation"
      className="flex shrink-0 flex-col gap-2 rounded-2xl border bg-card p-3 backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-center gap-2">
        {activeCharger && (
          <Select
            value={String(activeCharger.id)}
            onValueChange={(val) => {
              setServerError(null);
              onSelectCharger(Number(val));
            }}
          >
            <SelectTrigger aria-label="Charger" className="min-w-40 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {chargers.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name} ({c.powerKw}kW)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Input
          type="date"
          aria-label="Date (UTC)"
          min={getTodayUtcDate()}
          value={utcDate}
          onChange={(e) => {
            if (!e.target.value) return;
            setServerError(null);
            onChangeSlot(buildUtcSlotIso(e.target.value, utcTime));
          }}
        />

        <Select
          value={utcTime}
          onValueChange={(newTime) => {
            setServerError(null);
            onChangeSlot(buildUtcSlotIso(utcDate, newTime));
          }}
        >
          <SelectTrigger aria-label="Start time (UTC)" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIME_OPTIONS.map((t) => (
              <SelectItem key={t} value={t}>
                {t} UTC
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={String(durationHours)}
          onValueChange={(val) => {
            setServerError(null);
            onChangeSlot(startTime, Number(val));
          }}
        >
          <SelectTrigger aria-label="Duration" className="w-20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DURATION_OPTIONS.map((h) => (
              <SelectItem key={h} value={String(h)}>
                {h}h
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          onClick={handleReserve}
          disabled={!isBookable || createMutation.isPending}
          className="ml-auto"
        >
          {createMutation.isPending ? "Booking..." : "Reserve"}
        </Button>
      </div>

      {alertMessage && (
        <p role="alert" className="text-[11px] font-medium text-destructive">
          {alertMessage}
        </p>
      )}
    </section>
  );
}

export function BookingFormCard(props: BookingFormCardProps) {
  return (
    <QueryBoundary fallback={<BookingFormSkeleton />} className="shrink-0">
      <BookingFormContent {...props} />
    </QueryBoundary>
  );
}

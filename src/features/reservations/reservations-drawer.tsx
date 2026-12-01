import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarPlus, Download } from "lucide-react";
import { toast } from "sonner";

import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  getUserErrorMessage,
  reservationsQueryOptions,
  useCancelReservationMutation,
  type ReservationDto,
} from "@/lib/api";
import {
  formatUtcSlotRange,
  getDurationHours,
  getNextFullHourUtc,
  isStartTimeInPast,
} from "@/lib/time";

import {
  downloadReservationsIcs,
  findNextAvailableStartUtc,
} from "./reservation-utils";

export interface ReservationsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFocusReservation: (
    reservation: ReservationDto,
    nextFreeStartTime: string,
  ) => void;
}

function ReservationsListContent({
  onFocusReservation,
}: Pick<ReservationsDrawerProps, "onFocusReservation">) {
  const { data: reservations } = useSuspenseQuery(reservationsQueryOptions());
  const cancelMutation = useCancelReservationMutation();
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  if (reservations.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-secondary/50 p-6 text-center text-xs text-muted-foreground">
        No active reservations yet. Pick a charger and a future UTC slot to
        book.
      </div>
    );
  }

  function handleCancel(res: ReservationDto) {
    setCancellingId(res.id);
    cancelMutation.mutate(res.id, {
      onSuccess: () => {
        toast.success(`Cancelled reservation on ${res.chargerName}`);
      },
      onError: (err) => {
        toast.error(getUserErrorMessage(err, "Failed to cancel reservation."));
      },
      onSettled: () => {
        setCancellingId(null);
      },
    });
  }

  function handleExportAll() {
    downloadReservationsIcs(reservations, "ev-reservations.ics");
    toast.success("Downloaded .ics calendar file.");
  }

  function handleExportSingle(res: ReservationDto) {
    downloadReservationsIcs(
      [res],
      `reservation-${res.chargerCode.toLowerCase()}-${res.id}.ics`,
    );
    toast.success(`Downloaded .ics for ${res.chargerName}.`);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {reservations.length} active
        </span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={handleExportAll}
        >
          <Download className="size-3.5" />
          Export all (.ics)
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
        {reservations.map((res) => {
          const hours = getDurationHours(res.startTime, res.endTime);
          const isCancelling =
            cancelMutation.isPending && cancellingId === res.id;

          return (
            <div
              key={res.id}
              className="flex items-center justify-between gap-2 rounded-xl border bg-background p-2.5 text-xs"
            >
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  const duration = Math.min(
                    6,
                    Math.max(1, Math.round(hours)),
                  );
                  const searchFrom = isStartTimeInPast(res.endTime)
                    ? getNextFullHourUtc()
                    : res.endTime;
                  const nextFree = findNextAvailableStartUtc(
                    reservations,
                    res.chargerId,
                    searchFrom,
                    duration,
                  );
                  onFocusReservation(res, nextFree);
                }}
                className="h-auto min-w-0 flex-1 flex-col items-start gap-0.5 px-2 py-1 text-left font-normal"
              >
                <div className="flex w-full items-center gap-2">
                  <span className="truncate font-bold">{res.chargerName}</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {formatUtcSlotRange(res.startTime, res.endTime)} ({hours}h)
                </span>
              </Button>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Export reservation to calendar"
                  title="Export to calendar (.ics)"
                  className="size-7 rounded-lg"
                  onClick={() => handleExportSingle(res)}
                >
                  <CalendarPlus className="size-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  size="xs"
                  disabled={isCancelling}
                  onClick={() => handleCancel(res)}
                >
                  {isCancelling ? "..." : "Cancel"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ReservationsDrawer({
  open,
  onOpenChange,
  onFocusReservation,
}: ReservationsDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Active Reservations</SheetTitle>
          <SheetDescription>
            Click a reservation to view on the calendar, export to .ics, or
            cancel to free the slot.
          </SheetDescription>
        </SheetHeader>

        <QueryBoundary
          fallback={
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl bg-secondary"
                />
              ))}
            </div>
          }
        >
          <ReservationsListContent onFocusReservation={onFocusReservation} />
        </QueryBoundary>
      </SheetContent>
    </Sheet>
  );
}

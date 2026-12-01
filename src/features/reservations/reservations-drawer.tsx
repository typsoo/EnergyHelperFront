import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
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
import { formatUtcSlotRange, getDurationHours } from "@/lib/time";

export interface ReservationsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFocusReservation: (reservation: ReservationDto) => void;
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

  return (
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
              onClick={() => onFocusReservation(res)}
              className="h-auto min-w-0 flex-1 flex-col items-start gap-0.5 px-2 py-1 text-left font-normal"
            >
              <div className="flex w-full items-center gap-2">
                <span className="truncate font-bold">{res.chargerName}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {res.chargerCode}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {formatUtcSlotRange(res.startTime, res.endTime)} ({hours}h)
              </span>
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
        );
      })}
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
            Click a reservation to view on the calendar, or cancel to free the
            slot.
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

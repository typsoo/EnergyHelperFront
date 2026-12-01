import { useEffect, useRef } from "react";
import FullCalendar, {
  type CalendarRef,
  type DateSelectInfo,
  type EventDropInfo,
  type EventResizeDoneInfo,
} from "@fullcalendar/react";
import interactionPlugin from "@fullcalendar/react/interaction";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import breezyTheme from "@fullcalendar/react/themes/breezy";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/breezy/theme.css";
import "@fullcalendar/react/themes/breezy/palettes/emerald.css";
import { useSuspenseQueries } from "@tanstack/react-query";
import { toast } from "sonner";

import { QueryBoundary } from "@/components/query-boundary";
import { Button } from "@/components/ui/button";
import { chargersQueryOptions, reservationsQueryOptions } from "@/lib/api";
import { extractUtcDateAndTime } from "@/lib/time";

import {
  buildChargerCalendarEvents,
  CALENDAR_THEME_VARS,
  DRAFT_SLOT_EVENT_ID,
  isDraftOverlapAllowed,
  normalizeCalendarUtcStr,
  validateCalendarSelection,
} from "./calendar-utils";
import { resolveActiveCharger } from "../reservation-utils";

export interface ScheduleCalendarCardProps {
  selectedChargerId: number | null;
  startTime: string;
  focusedDate?: string;
  durationHours: number;
  onChangeSlot: (startTime: string, durationHours?: number) => void;
  onOpenDrawer: () => void;
}

function ScheduleCalendarSkeleton() {
  return (
    <section
      aria-label="Charger Schedule Loading"
      className="min-h-96 flex-1 animate-pulse rounded-2xl border bg-card p-4 backdrop-blur-xl lg:min-h-0"
    />
  );
}

function ScheduleCalendarContent({
  selectedChargerId,
  startTime,
  focusedDate,
  durationHours,
  onChangeSlot,
  onOpenDrawer,
}: ScheduleCalendarCardProps) {
  const calendarRef = useRef<CalendarRef | null>(null);
  const [{ data: chargers }, { data: reservations }] = useSuspenseQueries({
    queries: [chargersQueryOptions(), reservationsQueryOptions()],
  });

  const activeCharger = resolveActiveCharger(chargers, selectedChargerId);
  const targetDate = focusedDate ?? extractUtcDateAndTime(startTime).date;

  useEffect(() => {
    calendarRef.current?.getApi().gotoDate(targetDate);
  }, [targetDate]);

  const events = buildChargerCalendarEvents(
    reservations,
    activeCharger,
    startTime,
    durationHours,
  );

  function handleSelect(info: DateSelectInfo) {
    const startIso = normalizeCalendarUtcStr(info.startStr, info.start);
    const endIso = normalizeCalendarUtcStr(info.endStr, info.end);
    info.view.calendar.unselect();

    const result = validateCalendarSelection(startIso, endIso);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChangeSlot(startIso, result.hours);
  }

  function handleDraftChange(info: EventDropInfo | EventResizeDoneInfo) {
    const { start, end, startStr, endStr } = info.event;
    if (!start || !end) {
      info.revert();
      return;
    }

    const startIso = normalizeCalendarUtcStr(startStr, start);
    const endIso = normalizeCalendarUtcStr(endStr, end);
    const result = validateCalendarSelection(startIso, endIso);

    if (!result.ok) {
      toast.error(result.error);
      info.revert();
      return;
    }

    onChangeSlot(startIso, result.hours);
  }

  return (
    <section
      aria-label="Charger Schedule Calendar"
      className="flex min-h-96 flex-1 flex-col gap-2.5 overflow-hidden rounded-2xl border bg-card p-3.5 backdrop-blur-xl lg:min-h-0"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs">
        {activeCharger ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{activeCharger.name}</span>
            <span className="text-muted-foreground">
              {activeCharger.powerKw}kW
            </span>
          </div>
        ) : (
          <span className="font-semibold">Schedule</span>
        )}

        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={onOpenDrawer}
          className="bg-blue-300"
        >
          Reservations ({reservations.length})
        </Button>
      </div>

      <div
        style={CALENDAR_THEME_VARS}
        className="min-h-0 flex-1 text-xs [&_.fc]:font-mono [&_.fc-breezy-2tF]:!my-2 [&_.fc-breezy-9ZS]:!text-sm [&_.fc-breezy-Apf]:!px-2.5 [&_.fc-breezy-I1A]:!h-6 [&_.fc-breezy-OEz]:!py-1.5 [&_.fc-breezy-X6C]:!my-1 [&_.fc-breezy-bvX]:!my-1 [&_.fc-breezy-dl6]:!py-1 [&_.fc-breezy-n6w]:!size-6"
      >
        <FullCalendar
          ref={calendarRef}
          plugins={[breezyTheme, timeGridPlugin, interactionPlugin]}
          initialView="timeGridThreeDay"
          initialDate={targetDate}
          views={{
            timeGridThreeDay: {
              type: "timeGrid",
              duration: { days: 3 },
            },
          }}
          buttons={{
            timeGridThreeDay: {
              text: "Three days",
            },
          }}
          headerToolbar={{
            left: "prev,today,next",
            center: "title",
            right: "timeGridThreeDay,timeGridWeek",
          }}
          locale="en-gb"
          timeZone="UTC"
          allDaySlot={false}
          slotDuration="01:00:00"
          snapDuration="01:00:00"
          scrollTime="07:00:00"
          nowIndicator
          selectable
          selectMirror
          selectOverlap={isDraftOverlapAllowed}
          editable
          eventOverlap={false}
          height="100%"
          events={events}
          select={handleSelect}
          eventDrop={handleDraftChange}
          eventResize={handleDraftChange}
          eventClick={(info) => {
            if (info.event.id !== DRAFT_SLOT_EVENT_ID) {
              onOpenDrawer();
            }
          }}
        />
      </div>
    </section>
  );
}

export function ScheduleCalendarCard(props: ScheduleCalendarCardProps) {
  return (
    <QueryBoundary
      fallback={<ScheduleCalendarSkeleton />}
      className="flex min-h-96 flex-1 flex-col lg:min-h-0"
    >
      <ScheduleCalendarContent {...props} />
    </QueryBoundary>
  );
}

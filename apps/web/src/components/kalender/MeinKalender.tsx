"use client";

import { useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  List,
  Clock,
  MapPin,
  User,
  MoreHorizontal,
} from "lucide-react";

type DayData = {
  date: number;
  isToday: boolean;
  isCurrentMonth: boolean;
  isPast: boolean;
  dateObj: Date;
};
type Event = {
  id: string;
  title: string;
  time: string;
  endTime: string;
  location: string;
  client: string;
  status: "scheduled" | "in-progress" | "completed" | "missed";
};
type ViewMode = "week" | "agenda";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

const MOCK_EVENTS: Record<string, Event[]> = {
  "2026-09-21": [
    {
      id: "e1",
      title: "Morgenpflege H. Schmidt",
      time: "07:30",
      endTime: "08:30",
      location: "Musterstr. 12, 10115 Berlin",
      client: "Schmidt, Helga",
      status: "completed",
    },
    {
      id: "e2",
      title: "Mittagessen H. Weber",
      time: "11:30",
      endTime: "12:15",
      location: "Hauptstr. 45, 10115 Berlin",
      client: "Weber, Friedrich",
      status: "completed",
    },
  ],
  "2026-09-22": [
    {
      id: "e3",
      title: "Morgenpflege H. Müller",
      time: "06:45",
      endTime: "07:45",
      location: "Birkenweg 8, 10115 Berlin",
      client: "Müller, Anna",
      status: "in-progress",
    },
    {
      id: "e4",
      title: "Hauswirtschaft H. Schulz",
      time: "09:00",
      endTime: "10:00",
      location: "Eichenstr. 22, 10115 Berlin",
      client: "Schulz, Klaus",
      status: "scheduled",
    },
    {
      id: "e5",
      title: "Wundversorgung H. Koch",
      time: "10:30",
      endTime: "11:15",
      location: "Lindenweg 5, 10115 Berlin",
      client: "Koch, Brigitte",
      status: "scheduled",
    },
    {
      id: "e6",
      title: "Betreuung H. Klein",
      time: "14:00",
      endTime: "15:30",
      location: "Rosenstr. 17, 10115 Berlin",
      client: "Klein, Petra",
      status: "scheduled",
    },
    {
      id: "e7",
      title: "Abendpflege H. Wolf",
      time: "17:00",
      endTime: "18:00",
      location: "Feldweg 3, 10115 Berlin",
      client: "Wolf, Gerhard",
      status: "scheduled",
    },
  ],
  "2026-09-23": [
    {
      id: "e8",
      title: "Morgenpflege H. Schmidt",
      time: "07:30",
      endTime: "08:30",
      location: "Musterstr. 12, 10115 Berlin",
      client: "Schmidt, Helga",
      status: "scheduled",
    },
  ],
};

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDateRange(start: Date, end: Date): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  return `${start.toLocaleDateString("de-DE", opts)} \u2013 ${end.toLocaleDateString("de-DE", opts)}`;
}

function getWeekRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date);
  const day = start.getDay();
  start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day));
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function weekDayLabel(dateObj: Date): string {
  const idx = dateObj.getDay() === 0 ? 6 : dateObj.getDay() - 1;
  return WEEKDAYS[idx] || "";
}

export function MeinKalender() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 8, 22));
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const { start: weekStart, end: weekEnd } = useMemo(
    () => getWeekRange(currentDate),
    [currentDate]
  );
  const today = useMemo(() => new Date(), []);

  const weekDays = useMemo(() => {
    const days: DayData[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      days.push({
        date: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        isCurrentMonth: date.getMonth() === currentDate.getMonth(),
        isPast: date < today && date.toDateString() !== today.toDateString(),
        dateObj: date,
      });
    }
    return days;
  }, [weekStart, currentDate, today]);

  const eventsByDay = useMemo(() => {
    const map: Record<string, Event[]> = {};
    for (const day of weekDays) {
      map[getDateKey(day.dateObj)] = MOCK_EVENTS[getDateKey(day.dateObj)] || [];
    }
    return map;
  }, [weekDays]);

  const goToToday = () => setCurrentDate(new Date(2026, 8, 22));
  const goToPreviousWeek = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 7);
    setCurrentDate(prev);
  };
  const goToNextWeek = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 7);
    setCurrentDate(next);
  };

  const statusColors: Record<string, string> = {
    scheduled: "bg-blue-100 border-l-blue-500 text-blue-700",
    "in-progress": "bg-green-100 border-l-green-500 text-green-700",
    completed: "bg-gray-100 border-l-gray-400 text-gray-500",
    missed: "bg-red-100 border-l-red-500 text-red-700",
  };

  const statusLabels: Record<string, string> = {
    scheduled: "Geplant",
    "in-progress": "In Bearbeitung",
    completed: "Erledigt",
    missed: "Verpasst",
  };

  const hours = Array.from({ length: 14 }, (_, i) => i + 6);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-14 z-30 bg-white border-b border-gray-200">
        <div className="max-w-content-wide mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold text-[#0A0A0F]">Mein Kalender</h1>
              {viewMode === "week" && (
                <span className="text-sm text-[#6B7280]">
                  {formatDateRange(weekStart, weekEnd)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode("week")}
                  className={`h-8 px-3 text-xs font-medium transition-colors ${viewMode === "week" ? "bg-[#0A0A0F] text-white" : "bg-white text-[#6B7280] hover:text-[#0A0A0F]"}`}
                >
                  <CalendarDays className="w-3.5 h-3.5 inline-block mr-1.5" />
                  Woche
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("agenda")}
                  className={`h-8 px-3 text-xs font-medium transition-colors ${viewMode === "agenda" ? "bg-[#0A0A0F] text-white" : "bg-white text-[#6B7280] hover:text-[#0A0A0F]"}`}
                >
                  <List className="w-3.5 h-3.5 inline-block mr-1.5" />
                  Agenda
                </button>
              </div>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  type="button"
                  onClick={goToPreviousWeek}
                  aria-label="Vorherige Woche"
                  className="w-8 h-8 flex items-center justify-center rounded-l-lg hover:bg-gray-100 text-gray-600 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToToday}
                  className="h-8 px-3 text-xs font-medium text-[#0A0A0F] hover:bg-gray-50 transition-colors border-x border-gray-300"
                >
                  Heute
                </button>
                <button
                  type="button"
                  onClick={goToNextWeek}
                  aria-label="Nächste Woche"
                  className="w-8 h-8 flex items-center justify-center rounded-r-lg hover:bg-gray-100 text-gray-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "week" && (
        <div className="max-w-content-wide mx-auto px-6 py-4">
          <div
            className="grid bg-white rounded-xl border border-gray-200 overflow-hidden"
            style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}
          >
            <div className="border-b border-gray-200" />
            {weekDays.map((day) => (
              <div
                key={day.dateObj.toISOString()}
                className={`border-b border-gray-200 border-r last:border-r-0 px-2 py-2 text-center ${day.isToday ? "bg-[#F5F7FA]" : ""}`}
              >
                <div className="text-[10px] font-medium text-[#6B7280] uppercase">
                  {weekDayLabel(day.dateObj)}
                </div>
                <div
                  className={`text-sm font-semibold ${day.isToday ? "text-[#0A0A0F]" : day.isPast ? "text-[#9CA3AF]" : "text-[#374151]"}`}
                >
                  {day.date}
                </div>
              </div>
            ))}
            {hours.map((hour) => {
              const hourEvents: Event[][] = weekDays.map((day) => {
                const dayEvts: Event[] = eventsByDay[getDateKey(day.dateObj)] || [];
                return dayEvts.filter((e) => Number((e.time || "00").split(":")[0]) === hour);
              });
              return (
                <div key={hour} className="contents">
                  <div className="border-b border-gray-100 border-r px-1 py-1 text-[10px] text-[#9CA3AF] text-right pr-2 leading-none">
                    {String(hour).padStart(2, "0")}:00
                  </div>
                  {weekDays.map((day, dayIdx) => {
                    const events: Event[] = hourEvents[dayIdx] || [];
                    return (
                      <div
                        key={`${getDateKey(day.dateObj)}-${hour}`}
                        className={`border-b border-gray-100 border-r last:border-r-0 min-h-[48px] p-0.5 relative ${day.isToday ? "bg-[#F9FAFB]" : ""}`}
                      >
                        {events.map((event) => (
                          <div
                            key={event.id}
                            className={`text-[10px] px-1.5 py-1 rounded mb-0.5 border-l-[3px] leading-tight cursor-pointer hover:opacity-80 transition-opacity ${statusColors[event.status || ""] || ""}`}
                            title={`${event.title} \u00b7 ${event.time}\u2013${event.endTime}`}
                          >
                            <div className="font-medium truncate">{event.time}</div>
                            <div className="truncate">{event.title}</div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === "agenda" && (
        <>
          <div className="max-w-content-wide mx-auto px-4 py-4 md:hidden">
            <div className="space-y-3">
              {weekDays.map((day) => {
                const dayEvents: Event[] = eventsByDay[getDateKey(day.dateObj)] || [];
                return (
                  <div key={getDateKey(day.dateObj)}>
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className={`text-sm font-semibold ${day.isToday ? "text-[#0A0A0F]" : "text-[#374151]"}`}
                      >
                        {weekDayLabel(day.dateObj)},{" "}
                        {day.dateObj.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}
                      </div>
                      {day.isToday && (
                        <span className="text-[10px] font-semibold text-white bg-[#0A0A0F] px-2 py-0.5 rounded-full">
                          Heute
                        </span>
                      )}
                    </div>
                    {dayEvents.length === 0 ? (
                      <div className="text-xs text-[#9CA3AF] py-3 text-center bg-white rounded-lg border border-gray-200">
                        Keine Termine
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {dayEvents.map((event) => (
                          <div
                            key={event.id}
                            className="bg-white rounded-lg border border-gray-200 p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-block w-2 h-2 rounded-full ${event.status === "completed" ? "bg-gray-400" : event.status === "in-progress" ? "bg-green-500" : event.status === "missed" ? "bg-red-500" : "bg-blue-500"}`}
                                  />
                                  <p className="text-sm font-semibold text-[#0A0A0F] truncate">
                                    {event.title}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 mt-1.5 text-xs text-[#6B7280]">
                                  <Clock className="w-3 h-3" />{" "}
                                  <span>
                                    {event.time} \u2013 {event.endTime}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 mt-1 text-xs text-[#6B7280]">
                                  <MapPin className="w-3 h-3" />{" "}
                                  <span className="truncate">{event.location}</span>
                                </div>
                                <div className="flex items-center gap-1 mt-1 text-xs text-[#6B7280]">
                                  <User className="w-3 h-3" />{" "}
                                  <span className="truncate">{event.client}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                aria-label="Mehr Optionen"
                                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 shrink-0"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hidden lg:block max-w-content-wide mx-auto px-6 py-4">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {weekDays.map((day) => {
                const dayEvents: Event[] = eventsByDay[getDateKey(day.dateObj)] || [];
                return (
                  <div
                    key={getDateKey(day.dateObj)}
                    className="border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-center gap-3 px-4 py-2 bg-gray-50">
                      <span className="text-xs font-semibold text-[#6B7280] uppercase">
                        {weekDayLabel(day.dateObj)}
                      </span>
                      <span className="text-sm font-semibold text-[#0A0A0F]">{day.date}</span>
                      {day.isToday && (
                        <span className="text-[10px] font-semibold text-white bg-[#0A0A0F] px-2 py-0.5 rounded-full">
                          Heute
                        </span>
                      )}
                      <span className="text-xs text-[#9CA3AF] ml-auto">
                        {dayEvents.length} Termine
                      </span>
                    </div>
                    {dayEvents.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#9CA3AF]">Keine Termine</div>
                    ) : (
                      dayEvents.map((event) => (
                        <div
                          key={event.id}
                          className="flex items-center gap-4 px-4 py-2.5 hover:bg-gray-50 transition-colors border-t border-gray-50"
                        >
                          <div className="w-14 shrink-0 text-right">
                            <div className="text-xs font-semibold text-[#0A0A0F]">{event.time}</div>
                            <div className="text-[10px] text-[#9CA3AF]">{event.endTime}</div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block w-1.5 h-1.5 rounded-full ${event.status === "completed" ? "bg-gray-400" : event.status === "in-progress" ? "bg-green-500" : event.status === "missed" ? "bg-red-500" : "bg-blue-500"}`}
                              />
                              <p className="text-sm font-medium text-[#0A0A0F] truncate">
                                {event.title}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 mt-0.5">
                              <span className="text-xs text-[#6B7280]">{event.client}</span>
                              <span className="text-xs text-[#9CA3AF]">{event.location}</span>
                            </div>
                          </div>
                          <div className="shrink-0">
                            <span className="text-[10px] font-medium text-[#6B7280] bg-gray-100 px-2 py-0.5 rounded-full">
                              {statusLabels[event.status || ""] || ""}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

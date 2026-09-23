"use client";

import { useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Calendar,
  Clock,
  MapPin,
  User,
  Plus,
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
type ViewMode = "week" | "month";

interface FilterChip {
  id: string;
  label: string;
  active: boolean;
}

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

const SHIFT_NAMES: Record<string, string> = {
  "2026-09-21": "Frühdienst",
  "2026-09-22": "Bürodienst",
  "2026-09-23": "Frühdienst",
  "2026-09-24": "Spätdienst",
  "2026-09-25": "Frühdienst",
  "2026-09-26": "Wochenende",
  "2026-09-27": "Wochenende",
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
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [filters, setFilters] = useState<FilterChip[]>([
    { id: "dienste", label: "Dienste", active: true },
    { id: "termine", label: "Termine aus Orai care", active: true },
    { id: "persoenlich", label: "Persönlich (Google)", active: true },
  ]);
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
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

  const goToToday = () => setCurrentDate(new Date());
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

  const toggleFilter = (id: string) => {
    setFilters((prev) => prev.map((f) => (f.id === id ? { ...f, active: !f.active } : f)));
  };

  const selectDay = (day: DayData) => {
    setSelectedDay(day.dateObj);
    if (window.innerWidth < 768) {
      setViewMode("month");
    }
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

  const selectedDayEvents = eventsByDay[getDateKey(selectedDay)] || [];
  const selectedDayData = weekDays.find((d) => getDateKey(d.dateObj) === getDateKey(selectedDay));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with navigation + actions */}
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
                  className={`h-8 min-h-[44px] px-3 text-xs font-medium transition-colors ${viewMode === "week" ? "bg-[#0A0A0F] text-white" : "bg-white text-[#6B7280] hover:text-[#0A0A0F]"}`}
                >
                  <CalendarDays className="w-3.5 h-3.5 inline-block mr-1.5" />
                  Woche
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("month")}
                  className={`h-8 min-h-[44px] px-3 text-xs font-medium transition-colors ${viewMode === "month" ? "bg-[#0A0A0F] text-white" : "bg-white text-[#6B7280] hover:text-[#0A0A0F]"}`}
                >
                  <Calendar className="w-3.5 h-3.5 inline-block mr-1.5" />
                  Monat
                </button>
              </div>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  type="button"
                  onClick={goToPreviousWeek}
                  aria-label="Vorherige Woche"
                  className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-l-lg hover:bg-gray-100 text-gray-600 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToToday}
                  className="h-8 min-h-[44px] px-3 text-xs font-medium text-[#0A0A0F] hover:bg-gray-50 transition-colors border-x border-gray-300"
                >
                  Heute
                </button>
                <button
                  type="button"
                  onClick={goToNextWeek}
                  aria-label="Nächste Woche"
                  className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-r-lg hover:bg-gray-100 text-gray-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                className="inline-flex items-center h-8 px-3 rounded-lg bg-[#0A0A0F] text-white text-xs font-semibold hover:bg-[#1A1A2E] transition-colors"
              >
                <Plus className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                Termin
              </button>
              <button
                type="button"
                className="inline-flex items-center h-8 px-3 rounded-lg border border-gray-300 bg-white text-[#0A0A0F] text-xs font-semibold hover:bg-[#F5F7FA] transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                Google Kalender verbunden
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter-Chips (Desktop + Mobile) */}
      <div className="max-w-content-wide mx-auto px-6 py-2">
        <div className="flex flex-wrap gap-2">
          {filters.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => toggleFilter(chip.id)}
              className={`inline-flex items-center h-[28px] px-3 rounded-full text-xs font-medium transition-colors ${
                chip.active
                  ? "bg-[#0A0A0F] text-white"
                  : "bg-white border border-gray-300 text-[#6B7280] hover:text-[#0A0A0F]"
              }`}
            >
              {chip.label}
              {chip.active && <span className="ml-1.5 text-white/70 text-[10px]">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Week View (Desktop) */}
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
                {/* Schichtbezeichnung */}
                <div className="text-[9px] font-medium text-[#16A34A] mt-[2px] leading-tight">
                  {SHIFT_NAMES[getDateKey(day.dateObj)] || ""}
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

      {/* Month View / Mobile Day List */}
      {viewMode === "month" && (
        <div className="max-w-content-wide mx-auto px-4 py-4">
          {/* Week Picker (mobile — always visible in month view) */}
          <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-1">
            {weekDays.map((day) => {
              const isSelected = getDateKey(day.dateObj) === getDateKey(selectedDay);
              return (
                <button
                  key={getDateKey(day.dateObj)}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`flex flex-col items-center min-w-[46px] py-2 px-2 rounded-lg transition-colors ${
                    isSelected
                      ? "bg-[#0A0A0F] text-white"
                      : "bg-white border border-gray-200 text-[#6B7280] hover:text-[#0A0A0F]"
                  }`}
                >
                  <span className="text-[9px] font-medium uppercase">
                    {weekDayLabel(day.dateObj)}
                  </span>
                  <span
                    className={`text-sm font-semibold ${isSelected ? "text-white" : day.isToday ? "text-[#0A0A0F]" : ""}`}
                  >
                    {day.date}
                  </span>
                  {SHIFT_NAMES[getDateKey(day.dateObj)] && (
                    <span className="text-[8px] text-[#16A34A] mt-[1px] leading-none">
                      {SHIFT_NAMES[getDateKey(day.dateObj)]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Events (Tages-Listenansicht) */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="text-sm font-semibold text-[#0A0A0F]">
                {selectedDayData
                  ? `${weekDayLabel(selectedDayData.dateObj)}, ${selectedDayData.dateObj.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}`
                  : selectedDay.toLocaleDateString("de-DE", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
              </div>
              {selectedDayData?.isToday && (
                <span className="text-[10px] font-semibold text-white bg-[#0A0A0F] px-2 py-0.5 rounded-full">
                  Heute
                </span>
              )}
            </div>
            {selectedDayEvents.length === 0 ? (
              <div className="text-xs text-[#9CA3AF] py-6 text-center bg-white rounded-lg border border-gray-200">
                Keine Termine
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.map((event) => (
                  <div
                    key={event.id}
                    className="grid gap-3"
                    style={{ gridTemplateColumns: "56px 1fr", gap: "12px" }}
                  >
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-[#0A0A0F]">{event.time}</div>
                      <div className="text-[10px] text-[#9CA3AF]">{event.endTime}</div>
                    </div>
                    <div className="bg-white rounded-lg border border-gray-200 p-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${event.status === "completed" ? "bg-gray-400" : event.status === "in-progress" ? "bg-green-500" : event.status === "missed" ? "bg-red-500" : "bg-blue-500"}`}
                        />
                        <p className="text-sm font-semibold text-[#0A0A0F] truncate">
                          {event.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 mt-1.5 text-xs text-[#6B7280]">
                        <MapPin className="w-3 h-3" />{" "}
                        <span className="truncate">{event.location}</span>
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-xs text-[#6B7280]">
                        <User className="w-3 h-3" />{" "}
                        <span className="truncate">{event.client}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

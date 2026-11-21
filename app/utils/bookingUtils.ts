import type React from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import { Organization } from "@/types/Organization";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { getDayName, getScheduleForDay } from "@/utils/scheduleUtils";

// How many days ahead a visit can be booked
export const BOOKING_DAYS_AHEAD = 14;
export const MAX_VISITORS = 5;

export interface BookingDay {
  key: string; // Local date as "YYYY-MM-DD"
  date: Date; // Local midnight
  enabled: boolean;
}

export interface TimeSlot {
  start: string; // "HH:mm"
  end: string; // "HH:mm"
  available: boolean;
}

const pad = (value: number) => String(value).padStart(2, "0");

// Local calendar date as "YYYY-MM-DD" (toISOString would use UTC and can shift the day)
export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// Days from today that can be booked, marking the ones the organization is closed
export const getBookingDays = (
  organization: Organization | undefined,
  daysAhead: number = BOOKING_DAYS_AHEAD
): BookingDay[] => {
  const today = new Date();
  return Array.from({ length: daysAhead + 1 }, (_, offset) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return {
      key: toDateKey(date),
      date,
      enabled:
        !!organization && !!getScheduleForDay(organization, getDayName(date)),
    };
  });
};

// Back-to-back slots of the route's duration within the opening hours of the day.
// Slots that already started today are marked unavailable.
export const getTimeSlots = (
  organization: Organization | undefined,
  day: BookingDay | undefined,
  routeMinutes: number
): TimeSlot[] => {
  if (!organization || !day || routeMinutes <= 0) return [];
  const schedule = getScheduleForDay(organization, getDayName(day.date));
  if (!schedule) return [];

  const now = new Date();
  const isToday = day.key === toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const close = toMinutes(schedule.close);

  const slots: TimeSlot[] = [];
  for (let start = toMinutes(schedule.open); start + routeMinutes <= close; start += routeMinutes) {
    slots.push({
      start: toTime(start),
      end: toTime(start + routeMinutes),
      available: !isToday || start > nowMinutes,
    });
  }
  return slots;
};

// Booking date as an ISO instant at local midnight, so the API keeps the chosen day
export const toEventDate = (day: BookingDay) => day.date.toISOString();

export const formatBookingDay = (date: Date) =>
  date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

// Whole days from today to the visit date (0 = today, negative = past)
export const getDaysUntil = (eventDate: string) => {
  const visit = new Date(eventDate);
  const visitDay = new Date(visit.getFullYear(), visit.getMonth(), visit.getDate());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((visitDay.getTime() - today.getTime()) / 86400000);
};

export const formatDaysUntil = (days: number) => {
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
};

// A visit is upcoming while it is pending or confirmed and its day has not passed
export const isUpcomingVisit = (appointment: Appointment) =>
  (appointment.status === AppointmentStatus.PENDING ||
    appointment.status === AppointmentStatus.CONFIRMED) &&
  getDaysUntil(appointment.eventDate) >= 0;

const clock = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export interface VisitTiming {
  // e.g. "Empieza en 2 h 15 min", "Mañana a las 09:00", "En curso · termina a las 12:00"
  label: string;
  inProgress: boolean;
  // Today and not finished yet, to stand out on screen
  isToday: boolean;
}

// How far away a visit is, from the guide's point of view
export const getVisitTiming = (appointment: Appointment, now: Date = new Date()): VisitTiming => {
  const start = new Date(appointment.eventTimeInit);
  const end = new Date(appointment.eventTimeEnd);
  const days = Math.round(
    (new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86400000
  );

  if (now >= end) return { label: "Finalizada", inProgress: false, isToday: false };
  if (now >= start) {
    return { label: `En curso · termina a las ${clock(end)}`, inProgress: true, isToday: true };
  }
  if (days === 0) {
    const minutes = Math.ceil((start.getTime() - now.getTime()) / 60000);
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const wait = hours ? `${hours} h${rest ? ` ${rest} min` : ""}` : `${minutes} min`;
    return { label: `Empieza en ${wait}`, inProgress: false, isToday: true };
  }
  if (days === 1) return { label: `Mañana a las ${clock(start)}`, inProgress: false, isToday: false };
  return { label: `En ${days} días · ${clock(start)}`, inProgress: false, isToday: false };
};

// A guide's upcoming visits, soonest first
export const getGuideUpcomingVisits = (guideId: string, appointments: Appointment[] = []) =>
  appointments
    .filter((appointment) => appointment.touristGuide?.id === guideId && isUpcomingVisit(appointment))
    .sort((a, b) => new Date(a.eventTimeInit).getTime() - new Date(b.eventTimeInit).getTime());

export const getStatusIcon = (
  status: AppointmentStatus | undefined
): React.ComponentProps<typeof MaterialCommunityIcons>["name"] => {
  switch (status) {
    case AppointmentStatus.PENDING:
      return "clock-outline";
    case AppointmentStatus.CONFIRMED:
      return "check-circle";
    case AppointmentStatus.CANCELLED:
      return "close-circle";
    case AppointmentStatus.COMPLETED:
    case AppointmentStatus.FINISHED:
      return "flag-checkered";
    default:
      return "help-circle-outline";
  }
};

export const getStatusColor = (status: AppointmentStatus | undefined) => {
  switch (status) {
    case AppointmentStatus.PENDING:
      return "#B26A00";
    case AppointmentStatus.CONFIRMED:
    case AppointmentStatus.COMPLETED:
    case AppointmentStatus.FINISHED:
      return "#2E7D32";
    case AppointmentStatus.CANCELLED:
      return "#B3261E";
    default:
      return "#6B6B6B";
  }
};

export const getStatusTranslation = (status: AppointmentStatus | undefined) => {
  switch (status) {
    case AppointmentStatus.PENDING:
      return "Pendiente";
    case AppointmentStatus.CONFIRMED:
      return "Confirmado";
    case AppointmentStatus.CANCELLED:
      return "Cancelado";
    case AppointmentStatus.COMPLETED:
      return "Completado";
    case AppointmentStatus.FINISHED:
      return "Finalizado";
    default:
      return "Desconocido";
  }
};

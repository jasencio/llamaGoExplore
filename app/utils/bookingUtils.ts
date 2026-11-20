import { Organization } from "@/types/Organization";
import { AppointmentStatus } from "@/types/Appointment";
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

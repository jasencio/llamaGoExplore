import { Organization } from "@/types/Organization";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// Days of the week in display order, with their Spanish labels
export const WEEK_DAYS = [
  { value: "Monday", label: "Lunes" },
  { value: "Tuesday", label: "Martes" },
  { value: "Wednesday", label: "Miércoles" },
  { value: "Thursday", label: "Jueves" },
  { value: "Friday", label: "Viernes" },
  { value: "Saturday", label: "Sábado" },
  { value: "Sunday", label: "Domingo" },
];

// Canonical day names ("Monday"...) in week order, without duplicates. The API stores
// some days in mixed casing (e.g. both "MONDAY" and "Monday").
export const normalizeDays = (days?: string[] | null): string[] =>
  WEEK_DAYS.map((day) => day.value).filter((value) =>
    (days ?? []).some((day) => day.toLowerCase() === value.toLowerCase())
  );

export interface DaySchedule {
  open: string;
  close: string;
}

export const getDayName = (date: Date = new Date()) => DAY_NAMES[date.getDay()];

// Opening hours of an organization for the given date, or null when closed that day
export const getDaySchedule = (
  organization: Organization,
  date: Date = new Date()
): DaySchedule | null => getScheduleForDay(organization, getDayName(date));

// Opening hours of an organization for a day name ("Monday"...), or null when closed
export const getScheduleForDay = (
  organization: Organization,
  dayName: string
): DaySchedule | null => {
  // The API stores day names with mixed casing (e.g. "MONDAY" and "Monday")
  const isEnabled = organization.daysWeekEnabled?.some(
    (day) => day.toLowerCase() === dayName.toLowerCase()
  );
  if (!isEnabled) {
    return null;
  }

  let open: string | null;
  let close: string | null;
  if (dayName === "Saturday") {
    open = organization.timeOpenSaturday;
    close = organization.timeCloseSaturday;
  } else if (dayName === "Sunday") {
    open = organization.timeOpenSunday;
    close = organization.timeCloseSunday;
  } else {
    open = organization.timeOpenWeek;
    close = organization.timeCloseWeek;
  }

  return open && close ? { open, close } : null;
};

// Whether the organization is open at the given moment (times are "HH:mm")
export const isOpenAt = (schedule: DaySchedule | null, date: Date = new Date()) => {
  if (!schedule) {
    return false;
  }
  const now = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
  return now >= schedule.open && now < schedule.close;
};

const currentTime = (date: Date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export interface ScheduleStatus {
  isOpen: boolean;
  // e.g. "Abierto ahora · cierra a las 18:00" or "Cerrado · abre mañana a las 09:00"
  label: string;
}

// Whether the organization is open now and, when closed, when it opens next
export const getScheduleStatus = (
  organization: Organization,
  now: Date = new Date()
): ScheduleStatus => {
  const today = getDaySchedule(organization, now);
  if (today && isOpenAt(today, now)) {
    return { isOpen: true, label: `Abierto ahora · cierra a las ${today.close}` };
  }
  if (today && currentTime(now) < today.open) {
    return { isOpen: false, label: `Cerrado · abre hoy a las ${today.open}` };
  }

  for (let offset = 1; offset <= 7; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const schedule = getDaySchedule(organization, date);
    if (schedule) {
      const day =
        offset === 1
          ? "mañana"
          : `el ${WEEK_DAYS.find((weekDay) => weekDay.value === getDayName(date))?.label.toLowerCase()}`;
      return { isOpen: false, label: `Cerrado · abre ${day} a las ${schedule.open}` };
    }
  }
  return { isOpen: false, label: "Sin horario de atención" };
};

export interface UpcomingSchedule extends DaySchedule {
  // "Hoy", "Mañana" or the day name, e.g. "Lunes"
  dayLabel: string;
}

// Opening hours that matter now: today's until it closes, otherwise the next open day's
export const getUpcomingSchedule = (
  organization: Organization,
  now: Date = new Date()
): UpcomingSchedule | null => {
  const today = getDaySchedule(organization, now);
  if (today && currentTime(now) < today.close) {
    return { ...today, dayLabel: "Hoy" };
  }
  for (let offset = 1; offset <= 7; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const schedule = getDaySchedule(organization, date);
    if (schedule) {
      const dayLabel =
        offset === 1
          ? "Mañana"
          : WEEK_DAYS.find((weekDay) => weekDay.value === getDayName(date))?.label ?? "";
      return { ...schedule, dayLabel };
    }
  }
  return null;
};

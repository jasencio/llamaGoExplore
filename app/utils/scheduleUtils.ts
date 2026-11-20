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

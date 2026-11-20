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

export interface DaySchedule {
  open: string;
  close: string;
}

// Opening hours of an organization for the given date, or null when closed that day
export const getDaySchedule = (
  organization: Organization,
  date: Date = new Date()
): DaySchedule | null => {
  const dayName = DAY_NAMES[date.getDay()];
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

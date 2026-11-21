import { describe, expect, it } from "@jest/globals";
import { Organization } from "@/types/Organization";
import { getScheduleStatus, getUpcomingSchedule } from "@/utils/scheduleUtils";

// Weekdays 08:00–18:00, Saturday 09:00–14:00, closed on Sunday
const organization = {
  daysWeekEnabled: ["MONDAY", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  timeOpenWeek: "08:00",
  timeCloseWeek: "18:00",
  timeOpenSaturday: "09:00",
  timeCloseSaturday: "14:00",
  timeOpenSunday: "09:00",
  timeCloseSunday: "14:00",
} as Organization;

// 2026-11-16 is a Monday
const at = (day: number, time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2026, 10, day, hours, minutes);
};

describe("getScheduleStatus", () => {
  it("is open during opening hours and says when it closes", () => {
    expect(getScheduleStatus(organization, at(16, "10:30"))).toEqual({
      isOpen: true,
      label: "Abierto ahora · cierra a las 18:00",
    });
  });

  it("says it opens later today before opening time", () => {
    expect(getScheduleStatus(organization, at(16, "06:15")).label).toBe(
      "Cerrado · abre hoy a las 08:00"
    );
  });

  it("says it opens tomorrow after closing time", () => {
    expect(getScheduleStatus(organization, at(20, "19:00")).label).toBe(
      "Cerrado · abre mañana a las 09:00"
    );
  });

  it("names the next open day when tomorrow is closed", () => {
    // Saturday afternoon: Sunday is closed, Monday opens at 08:00
    expect(getScheduleStatus(organization, at(21, "15:00")).label).toBe(
      "Cerrado · abre el lunes a las 08:00"
    );
  });

  it("handles organizations without open days", () => {
    expect(getScheduleStatus({ ...organization, daysWeekEnabled: [] }, at(16, "10:00"))).toEqual({
      isOpen: false,
      label: "Sin horario de atención",
    });
  });
});

describe("getUpcomingSchedule", () => {
  it("shows today's hours while open", () => {
    expect(getUpcomingSchedule(organization, at(16, "10:30"))).toEqual({
      dayLabel: "Hoy",
      open: "08:00",
      close: "18:00",
    });
  });

  it("shows today's hours before opening", () => {
    expect(getUpcomingSchedule(organization, at(16, "06:00"))?.dayLabel).toBe("Hoy");
  });

  it("shows tomorrow's hours after closing", () => {
    expect(getUpcomingSchedule(organization, at(20, "19:00"))).toEqual({
      dayLabel: "Mañana",
      open: "09:00",
      close: "14:00",
    });
  });

  it("shows the next open day by name when tomorrow is closed", () => {
    expect(getUpcomingSchedule(organization, at(21, "15:00"))).toEqual({
      dayLabel: "Lunes",
      open: "08:00",
      close: "18:00",
    });
  });

  it("returns null without open days", () => {
    expect(getUpcomingSchedule({ ...organization, daysWeekEnabled: [] }, at(16, "10:00"))).toBeNull();
  });
});

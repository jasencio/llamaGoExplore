import { describe, expect, it } from "@jest/globals";
import { Appointment } from "@/types/Appointment";
import { getVisitTiming } from "@/utils/bookingUtils";

const at = (day: number, time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2026, 10, day, hours, minutes);
};

// A visit on 2026-11-21 from 09:00 to 12:00 (local time)
const visit = {
  eventDate: at(21, "00:00").toISOString(),
  eventTimeInit: at(21, "09:00").toISOString(),
  eventTimeEnd: at(21, "12:00").toISOString(),
} as Appointment;

describe("getVisitTiming", () => {
  it("counts hours and minutes until a visit later today", () => {
    expect(getVisitTiming(visit, at(21, "06:45"))).toEqual({
      label: "Empieza en 2 h 15 min",
      inProgress: false,
      isToday: true,
    });
  });

  it("counts only minutes when less than an hour is left", () => {
    expect(getVisitTiming(visit, at(21, "08:20")).label).toBe("Empieza en 40 min");
  });

  it("leaves out the minutes on whole hours", () => {
    expect(getVisitTiming(visit, at(21, "07:00")).label).toBe("Empieza en 2 h");
  });

  it("says when an ongoing visit ends", () => {
    expect(getVisitTiming(visit, at(21, "10:00"))).toEqual({
      label: "En curso · termina a las 12:00",
      inProgress: true,
      isToday: true,
    });
  });

  it("says tomorrow with its start time", () => {
    expect(getVisitTiming(visit, at(20, "18:00")).label).toBe("Mañana a las 09:00");
  });

  it("counts days for later visits", () => {
    expect(getVisitTiming(visit, at(17, "18:00")).label).toBe("En 4 días · 09:00");
  });

  it("marks finished visits", () => {
    expect(getVisitTiming(visit, at(21, "12:00")).label).toBe("Finalizada");
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayInZone, monthDays, shiftMonth, validDay } from "../src/lib/calendar.ts";

test("calendar validates dates including leap days", () => {
  assert.equal(validDay("2028-02-29"), true);
  for (const value of ["2026-02-29", "2026-02-30", "2026-13-01", "not-a-date"]) assert.equal(validDay(value), false);
});
test("month cells use Monday-first alignment and cross-year navigation", () => {
  const days = monthDays("2026-11");
  assert.equal(days[6], "2026-11-01");
  assert.equal(days.filter(Boolean).length, 30);
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
});
test("activity dates respect Sydney midnight and daylight saving", () => {
  const date = new Date("2026-11-03T13:30:00Z");
  assert.equal(dayInZone(date, "UTC"), "2026-11-03");
  assert.equal(dayInZone(date, "Australia/Sydney"), "2026-11-04");
  assert.equal(dayInZone(new Date("2026-10-03T16:30:00Z"), "Australia/Sydney"), "2026-10-04");
});
test("tomorrow crosses month and year boundaries", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2026-10-03", 1), "2026-10-04");
});

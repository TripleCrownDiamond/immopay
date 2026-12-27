import {describe, expect, it} from "vitest";
import {generateRentDues} from "../../src/lib/rent/generate-dues";

const lease = (startsOn: string, more = {}) => ({id: "lease", rentAmount: 50000, recurringCharges: 0, frequency: "monthly" as const, dueDay: 5, startsOn, ...more});
const nextDay = (date: string) => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);

describe("monthly dues", () => {
  it.each(["2026-01-01", "2026-01-15", "2026-01-28", "2026-01-29", "2026-01-30", "2026-01-31", "2027-08-31"])("one due per month, without gap or overlap, from %s", startsOn => {
    const dues = generateRentDues(lease(startsOn), 36);
    const first = Number(startsOn.slice(0, 4)) * 12 + Number(startsOn.slice(5, 7)) - 1;
    const month = (i: number) => `${Math.floor((first + i) / 12)}-${String((first + i) % 12 + 1).padStart(2, "0")}`;
    expect(dues.map(d => d.periodStart.slice(0, 7))).toEqual(dues.map((_, i) => month(i)));
    expect(dues.map(d => d.dueOn)).toEqual(dues.map((_, i) => `${month(i)}-05`));
    expect(dues.length).toBeGreaterThanOrEqual(36);
    for (let i = 1; i < dues.length; i++) expect(dues[i].periodStart).toBe(nextDay(dues[i - 1].periodEnd));
  });

  it("a lease started on the 31st uses the last day of shorter months", () => {
    expect(generateRentDues(lease("2026-01-31"), 4).map(d => [d.periodStart, d.periodEnd])).toEqual([
      ["2026-01-31", "2026-02-27"], ["2026-02-28", "2026-03-30"], ["2026-03-31", "2026-04-29"], ["2026-04-30", "2026-05-30"], ["2026-05-31", "2026-06-29"],
    ]);
  });

  it("continuing a lease from a short month comes back to its own day", () => {
    expect(generateRentDues(lease("2027-02-28", {anchorDay: 31}), 2).map(d => d.periodStart)).toEqual(["2027-02-28", "2027-03-31"]);
  });
});

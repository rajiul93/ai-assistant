import { describe, expect, it } from "vitest";
import { perMonth, planName, savingPct } from "./pricing";

const plans = [
  { days: 30, priceBdt: 300 },
  { days: 90, priceBdt: 810 },
  { days: 180, priceBdt: 1440 },
];

describe("track plan prices", () => {
  it("spreads a price over 30-day months", () => {
    expect(perMonth({ days: 30, priceBdt: 300 })).toBe(300);
    expect(perMonth({ days: 90, priceBdt: 810 })).toBe(270);
    expect(perMonth({ days: 180, priceBdt: 1499 })).toBe(250);
  });

  it("compares longer plans with the shortest one", () => {
    expect(savingPct(plans[0], plans)).toBe(0);
    expect(savingPct(plans[1], plans)).toBe(10);
    expect(savingPct(plans[2], plans)).toBe(20);
    // Dearer than the monthly plan: no saving shown.
    expect(savingPct({ days: 90, priceBdt: 1000 }, plans)).toBe(0);
    expect(savingPct({ days: 90, priceBdt: 500 }, [])).toBe(0);
  });

  it("names a plan by track and length", () => {
    expect(planName({ track: "ADMISSION", label: "৩ মাস" })).toBe("অ্যাডমিশন · ৩ মাস");
    expect(planName({ track: "JOB", label: "১ মাস" })).toBe("চাকরি · ১ মাস");
  });
});

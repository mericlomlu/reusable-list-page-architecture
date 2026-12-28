import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { formatRelativeTime } from "./format-relative-time.ts";

// Close to midnight UTC, when other time zones are on another calendar day.
const TIMES = ["2026-12-28T00:30:00Z", "2026-12-28T23:30:00Z"];
const originalTimeZone = process.env.TZ;

describe("formatRelativeTime", () => {
  afterEach(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  for (const timeZone of ["UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
    test(`gives the same label in ${timeZone}`, () => {
      process.env.TZ = timeZone;
      for (const time of TIMES) {
        const now = new Date(time);
        assert.equal(formatRelativeTime("2026-12-28", "en", now), "today");
        assert.equal(formatRelativeTime("2026-12-22", "en", now), "6d ago");
      }
    });
  }
});

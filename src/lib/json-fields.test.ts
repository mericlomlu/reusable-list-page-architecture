import assert from "node:assert/strict";
import { test } from "node:test";
import { isCalendarDate, isOneOf, isText } from "./json-fields.ts";

test("isCalendarDate accepts days that exist", () => {
  for (const day of ["2026-01-31", "2024-02-29", "2000-02-29", "2026-12-31"]) {
    assert.equal(isCalendarDate(day), true, day);
  }
});

test("isCalendarDate rejects rollover days, other formats and types", () => {
  for (const value of [
    "2026-02-31",
    "2026-02-29",
    "1900-02-29",
    "2026-04-31",
    "2026-02-00",
    "2026-00-10",
    "2026-13-01",
    "2026-01-32",
    "2026-8-2",
    "2026-08-20T00:00:00Z",
    " 2026-08-20",
    "2026-08-20\n",
    "",
    20260820,
    ["2026-08-20"],
    null,
    undefined,
  ]) {
    assert.equal(isCalendarDate(value), false, String(value));
  }
});

test("isText and isOneOf accept strings only", () => {
  assert.equal(isText("a"), true);
  assert.equal(isOneOf("a", ["a", "b"]), true);
  for (const value of ["", 1, null, undefined, ["a"]]) {
    assert.equal(isText(value), false);
    assert.equal(isOneOf(value, ["a", "1", "null"]), false);
  }
  assert.equal(isOneOf("A", ["a"]), false);
});

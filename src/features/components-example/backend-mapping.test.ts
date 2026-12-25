import assert from "node:assert/strict";
import { test } from "node:test";
import { toComponentRecord } from "./backend-mapping.ts";

type Response = Parameters<typeof toComponentRecord>[0];

const RESPONSE: Response = {
  id: "tab-group",
  name: "Tab Group",
  description: "Roving-tabindex tab list.",
  category: "navigation",
  framework: "vue",
  status: "beta",
  updatedAt: "2026-08-20",
};

test("copies exactly the known fields", () => {
  const extended = { ...RESPONSE, sourceOrder: 5 };
  assert.deepEqual(toComponentRecord(extended), RESPONSE);
});

test("accepts a leap day", () => {
  const leapDay = { ...RESPONSE, updatedAt: "2024-02-29" };
  assert.deepEqual(toComponentRecord(leapDay), leapDay);
});

test("rejects missing, mistyped and unknown values in every field", () => {
  const bad: [keyof Response, unknown[]][] = [
    ["id", [undefined, null, "", 1]],
    ["name", [undefined, null, "", 1]],
    ["description", [undefined, null, "", 1]],
    ["category", [undefined, null, "Forms", "other", ["forms"]]],
    ["framework", [undefined, null, "solid"]],
    ["status", [undefined, null, "STABLE"]],
    [
      "updatedAt",
      [
        undefined,
        null,
        "2026-8-2",
        "2026-13-01",
        "2026-02-31",
        "2026-02-29",
        20260820,
      ],
    ],
  ];
  for (const [field, values] of bad) {
    for (const value of values) {
      const response: Response = Object.assign(
        { ...RESPONSE },
        {
          [field]: value,
        },
      );
      assert.throws(
        () => toComponentRecord(response),
        { message: "The backend returned a malformed component." },
        `${field}: ${value}`,
      );
    }
  }
  assert.throws(() => toComponentRecord(JSON.parse("null")));
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { toIssueRecord } from "./backend-mapping.ts";

type Response = Parameters<typeof toIssueRecord>[0];

const ASSIGNEE = { id: "nora-vance", name: "Nora Vance", initials: "NV" };
const RESPONSE: Response = {
  id: "issue-201",
  number: 201,
  title: "Pagination controls jump to page 1",
  status: "in_progress",
  priority: "high",
  label: "bug",
  assignee: ASSIGNEE,
  createdAt: "2024-02-29",
  updatedAt: "2026-08-31",
};

test("copies exactly the known fields, also inside the assignee", () => {
  const extended = {
    ...RESPONSE,
    sourceOrder: 5,
    assignee: { ...ASSIGNEE, email: "nora@example.com" },
  };
  assert.deepEqual(toIssueRecord(extended), RESPONSE);
});

test("keeps an unassigned issue as an explicit null", () => {
  const unassigned = { ...RESPONSE, assignee: null };
  assert.deepEqual(toIssueRecord(unassigned), unassigned);
});

test("rejects missing, mistyped and unknown values in every field", () => {
  const badDates = [undefined, null, "", "2026-8-2", "2026-02-31", 20260831];
  const bad: [keyof Response, unknown[]][] = [
    ["id", [undefined, null, "", 1]],
    ["number", [undefined, null, "201", 0, -1, 1.5, 2 ** 53]],
    ["title", [undefined, null, "", 1]],
    ["status", [undefined, null, "OPEN", "done", ["open"]]],
    ["priority", [undefined, null, "urgent"]],
    ["label", [undefined, null, "Bug"]],
    [
      "assignee",
      [
        undefined,
        "",
        "nora-vance",
        [],
        {},
        ...["id", "name", "initials"].flatMap((field) =>
          [undefined, null, "", 1].map((value) => ({
            ...ASSIGNEE,
            [field]: value,
          })),
        ),
      ],
    ],
    ["createdAt", [...badDates, "2026-02-29"]],
    ["updatedAt", [...badDates, "2026-02-29"]],
  ];
  for (const [field, values] of bad) {
    for (const value of values) {
      const response: Response = Object.assign(
        { ...RESPONSE },
        { [field]: value },
      );
      assert.throws(
        () => toIssueRecord(response),
        { message: "The backend returned a malformed issue." },
        `${field}: ${JSON.stringify(value)}`,
      );
    }
  }
  assert.throws(() => toIssueRecord(JSON.parse("null")));
});

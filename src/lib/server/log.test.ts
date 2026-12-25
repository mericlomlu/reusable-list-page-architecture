import assert from "node:assert/strict";
import { test } from "node:test";
import { logRequest, type RequestLogEntry } from "./log.ts";

const ENTRY: RequestLogEntry = {
  requestId: "id-1",
  method: "GET",
  routeTemplate: "/api/v1/components",
  status: 200,
  durationMs: 12,
};

function capture(entry: RequestLogEntry): [string, string][] {
  const lines: [string, string][] = [];
  logRequest(entry, (line, level) => lines.push([line, level]));
  return lines;
}

test("writes one JSON line with exactly the permitted keys", () => {
  assert.deepEqual(capture(ENTRY), [[`${JSON.stringify(ENTRY)}\n`, "info"]]);
});

test("a failure adds its code and goes to the error stream", () => {
  const failure: RequestLogEntry = {
    ...ENTRY,
    status: null,
    errorCode: "BACKEND_TIMEOUT",
  };
  assert.deepEqual(capture(failure), [
    [`${JSON.stringify(failure)}\n`, "error"],
  ]);
});

test("drops everything a caller adds", () => {
  const entry = {
    ...ENTRY,
    search: "search-marker-91c2",
    url: "http://db/?password=password-marker-91c2",
    headers: { authorization: "header-marker-91c2" },
    error: new Error("error-marker-91c2"),
  };
  const [[line]] = capture(entry);
  assert.equal(line.includes("marker-91c2"), false);
  assert.deepEqual(Object.keys(JSON.parse(line)), Object.keys(ENTRY));
});

test("writes to the standard streams by default", (t) => {
  const out = t.mock.method(process.stdout, "write", () => true);
  const err = t.mock.method(process.stderr, "write", () => true);
  logRequest(ENTRY);
  logRequest({ ...ENTRY, errorCode: "BACKEND_STATUS" });
  const written = [out, err].map(({ mock }) => mock.callCount());
  t.mock.restoreAll();
  assert.deepEqual(written, [1, 1]);
});

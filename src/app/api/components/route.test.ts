import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

const URL_BASE = "http://localhost/api/components";
const FAILURE = '{"error":"Failed to load components."}';

test("answers a failure with the fixed body, whatever went wrong", async (t) => {
  const marker = "secret-marker-c04e";
  // Every backend request starts with a new ID, so this fails inside the query.
  const newId = t.mock.method(crypto, "randomUUID", () => {
    throw new Error(marker);
  });
  const response = await GET(new Request(`${URL_BASE}?search=${marker}`));
  const calls = newId.mock.callCount();
  newId.mock.restore();

  assert.equal(calls, 1);
  assert.equal(response.status, 500);
  const body = await response.text();
  assert.equal(body, FAILURE);
  assert.equal(body.includes(marker), false);
  for (const [name, value] of response.headers) {
    assert.equal(`${name}: ${value}`.includes(marker), false);
  }
});

test("the error demo answers with the same body", async () => {
  const response = await GET(new Request(`${URL_BASE}?demoState=error`));
  assert.equal(response.status, 500);
  assert.equal(await response.text(), FAILURE);
});

test("answers a result as JSON", async () => {
  const response = await GET(new Request(`${URL_BASE}?demoState=empty`));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { records: [], total: 0, page: 1 });
});

import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, test } from "node:test";
import { BackendError, fetchListPage } from "./fetch-list.ts";

const PAGE = { records: [{ id: "a" }], total: 1, page: 1 };

const PARAMS = new URLSearchParams({ search: "a b", page: "1" });

let server: Server | undefined;
let requests: (string | undefined)[] = [];

/** Answers each request with the next entry; the last one repeats. */
async function startBackend(
  ...answers: { status?: number; body?: unknown; hang?: boolean }[]
) {
  requests = [];
  server = createServer((request, response) => {
    const answer = answers[Math.min(requests.length, answers.length - 1)];
    const { status = 200, body = {}, hang = false } = answer;
    requests.push(request.url);
    response.writeHead(status);
    response.write(" ");
    if (!hang) response.end(JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server?.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  process.env.BACKEND_API_URL = `http://localhost:${port}`;
}

function failsWith(status: number) {
  return (error: unknown) => {
    assert.ok(error instanceof BackendError);
    assert.equal(error.message, "Failed to load issues.");
    assert.equal(error.status, status);
    return true;
  };
}

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
  server = undefined;
  delete process.env.BACKEND_API_URL;
});

describe("fetchListPage", () => {
  test("returns the page", async () => {
    await startBackend({ body: PAGE });
    assert.deepEqual(await fetchListPage("issues", PARAMS), PAGE);
    assert.deepEqual(requests, ["/api/v1/issues?search=a+b&page=1"]);
  });

  test("retries once after a 502", async () => {
    await startBackend({ status: 502 }, { body: PAGE });
    assert.deepEqual(await fetchListPage("issues", PARAMS), PAGE);
    assert.equal(requests.length, 2);
  });

  test("gives up after a second 502", async () => {
    await startBackend({ status: 502 });
    await assert.rejects(fetchListPage("issues", PARAMS), failsWith(502));
    assert.equal(requests.length, 2);
  });

  for (const [status, reported] of [
    [400, 502],
    [500, 502],
    [503, 503],
  ]) {
    test(`reports ${status} as ${reported} without a retry`, async () => {
      await startBackend({ status });
      await assert.rejects(
        fetchListPage("issues", PARAMS),
        failsWith(reported),
      );
      assert.equal(requests.length, 1);
    });
  }

  test("reports 504 when the body does not finish in time", async () => {
    await startBackend({ hang: true });
    await assert.rejects(fetchListPage("issues", PARAMS, 100), failsWith(504));
  });

  test("fails when no backend is configured", async () => {
    await assert.rejects(fetchListPage("issues", PARAMS), failsWith(502));
  });

  for (const body of [null, [], {}, { records: [], total: 3 }]) {
    test(`rejects ${JSON.stringify(body)}`, async () => {
      await startBackend({ body });
      await assert.rejects(fetchListPage("issues", PARAMS), failsWith(502));
    });
  }
});

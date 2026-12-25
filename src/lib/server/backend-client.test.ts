import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  BackendError,
  type ComponentsPageQuery,
  fetchComponentsPage,
  fetchIssuesPage,
} from "./backend-client.ts";

const SEARCH_MARKER = "search-marker-7f3a";
const PASSWORD_MARKER = "password-marker-7f3a";
const PAGE = { records: [], total: 0, page: 1 };

type Send = (request: Request) => Promise<Response>;

interface Outcome {
  readonly result?: unknown;
  readonly error?: unknown;
  readonly requests: readonly Request[];
  readonly lines: readonly string[];
}

async function run(
  send: Send,
  query: ComponentsPageQuery = { search: SEARCH_MARKER },
  timeoutMs?: number,
  toRecord: (response: { id: string }) => unknown = (response) => response,
): Promise<Outcome> {
  const requests: Request[] = [];
  const lines: string[] = [];
  const outcome = await fetchComponentsPage(query, toRecord, {
    getBaseUrl: () => "http://backend.test/base",
    fetch: (request) => {
      requests.push(request);
      return send(request);
    },
    timeoutMs,
    writeLog: (line) => lines.push(line),
  }).then(
    (result) => ({ result }),
    (error: unknown) => ({ error }),
  );
  return { ...outcome, requests, lines };
}

const json = (body: unknown, init?: ResponseInit): Send => {
  return async () => Response.json(body, init);
};

/** Settles only when the client gives up; the timer keeps Node alive. */
function whenAborted(signal: AbortSignal): Promise<never> {
  const keepAlive = setInterval(() => {}, 1000);
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => {
      clearInterval(keepAlive);
      reject(signal.reason);
    });
  });
}

describe("fetchComponentsPage", () => {
  test("returns a valid envelope and logs the request", async () => {
    const page = { records: [{ id: "a" }], total: 9, page: 2 };
    const { result, lines } = await run(json(page));
    assert.deepEqual(result, page);
    assert.equal(lines.length, 1);
    const entry = JSON.parse(lines[0]);
    assert.deepEqual(Object.keys(entry), [
      "requestId",
      "method",
      "routeTemplate",
      "status",
      "durationMs",
    ]);
    assert.equal(entry.method, "GET");
    assert.equal(entry.routeTemplate, "/api/v1/components");
    assert.equal(entry.status, 200);
    assert.ok(Number.isSafeInteger(entry.durationMs));
  });

  test("sends a fresh, well-formed request ID and logs the same one", async () => {
    const outcomes = [await run(json(PAGE)), await run(json(PAGE))];
    const ids = outcomes.map(({ requests, lines }) => {
      const id = requests[0].headers.get("X-Request-Id") ?? "";
      assert.match(id, /^[A-Za-z0-9._-]{1,64}$/);
      assert.equal(JSON.parse(lines[0]).requestId, id);
      return id;
    });
    assert.notEqual(ids[0], ids[1]);
  });

  test("builds the URL with repeated framework parameters", async () => {
    const { requests } = await run(json(PAGE), {
      search: "a&b=%_ ç",
      framework: ["vue", "svelte"],
      page: 2,
      pageSize: 8,
    });
    const url = new URL(requests[0].url);
    assert.equal(requests[0].method, "GET");
    assert.equal(url.origin, "http://backend.test");
    assert.equal(url.pathname, "/base/api/v1/components");
    assert.deepEqual(
      [...url.searchParams],
      [
        ["search", "a&b=%_ ç"],
        ["framework", "vue"],
        ["framework", "svelte"],
        ["page", "2"],
        ["pageSize", "8"],
      ],
    );
  });

  const envelope = (change: object): Send => json({ ...PAGE, ...change });
  const secretBody = `jdbc://db?${PASSWORD_MARKER}`;
  const failures: [string, string, number | null, Send, number?][] = [
    [
      "connection error",
      "BACKEND_UNREACHABLE",
      null,
      async () => {
        throw new TypeError(secretBody, { cause: new Error(secretBody) });
      },
    ],
    [
      "timeout before the response",
      "BACKEND_TIMEOUT",
      null,
      (request) => whenAborted(request.signal),
      1,
    ],
    [
      "timeout while reading the body",
      "BACKEND_TIMEOUT",
      200,
      async (request) =>
        new Response(
          new ReadableStream({
            start: (controller) =>
              whenAborted(request.signal).catch((reason: unknown) =>
                controller.error(reason),
              ),
          }),
        ),
      1,
    ],
    [
      "400",
      "BACKEND_STATUS",
      400,
      json({ detail: secretBody }, { status: 400 }),
    ],
    [
      "500 with a valid envelope",
      "BACKEND_STATUS",
      500,
      json(PAGE, { status: 500 }),
    ],
    [
      "redirect",
      "BACKEND_STATUS",
      302,
      async () => new Response(null, { status: 302 }),
    ],
    [
      "invalid JSON",
      "BACKEND_INVALID_JSON",
      200,
      async () => new Response(`<p>${secretBody}</p>`),
    ],
    [
      "invalid JSON with a length",
      "BACKEND_INVALID_JSON",
      200,
      async () => new Response("<p>", { headers: { "Content-Length": "3" } }),
    ],
    [
      "empty body",
      "BACKEND_INVALID_ENVELOPE",
      204,
      async () => new Response(null, { status: 204 }),
    ],
    ["null", "BACKEND_INVALID_ENVELOPE", 200, json(null)],
    ["array", "BACKEND_INVALID_ENVELOPE", 200, json([])],
    ...[
      { records: undefined },
      { records: {} },
      { total: undefined },
      { total: -1 },
      { total: 1.5 },
      { total: "1" },
      { total: 2 ** 53 },
      { page: undefined },
      { page: 0 },
      { page: 1.5 },
      { page: "1" },
    ].map((change): [string, string, number, Send] => [
      `envelope with ${JSON.stringify(change)}`,
      "BACKEND_INVALID_ENVELOPE",
      200,
      envelope(change),
    ]),
  ];

  for (const [name, code, status, send, timeoutMs] of failures) {
    test(`throws ${code} once and leaks nothing: ${name}`, async () => {
      const { error, result, requests, lines } = await run(
        send,
        undefined,
        timeoutMs,
      );
      assert.equal(result, undefined);
      assert.ok(error instanceof BackendError);
      assert.equal(error.code, code);
      assert.equal(error.cause, undefined);
      assert.equal(requests.length, 1);
      assert.equal(lines.length, 1);
      const entry = JSON.parse(lines[0]);
      assert.equal(entry.errorCode, code);
      assert.equal(entry.status, status);
      for (const text of [lines[0], String(error.stack)]) {
        assert.equal(text.includes(SEARCH_MARKER), false);
        assert.equal(text.includes(PASSWORD_MARKER), false);
        assert.equal(text.includes("backend.test"), false);
      }
    });
  }

  test("a missing configuration fails before any request", async () => {
    const lines: string[] = [];
    let calls = 0;
    await assert.rejects(
      fetchComponentsPage({}, (response) => response, {
        getBaseUrl: () => {
          throw new Error("BACKEND_API_URL is not set.");
        },
        fetch: async () => {
          calls += 1;
          return Response.json(PAGE);
        },
        writeLog: (line) => lines.push(line),
      }),
      { message: "BACKEND_API_URL is not set." },
    );
    assert.equal(calls, 0);
    assert.equal(JSON.parse(lines[0]).errorCode, "BACKEND_NOT_CONFIGURED");
  });

  test("returns the mapped records", async () => {
    const page = { records: [{ id: "a" }, { id: "b" }], total: 9, page: 2 };
    const { result } = await run(json(page), {}, undefined, ({ id }) => id);
    assert.deepEqual(result, { ...page, records: ["a", "b"] });
  });
});

describe("a malformed record after HTTP 200", () => {
  const RECORD_MARKER = "record-marker-7f3a";
  const page = {
    records: [{ id: "good" }, { id: RECORD_MARKER }],
    total: 2,
    page: 1,
  };
  const toRecord = ({ id }: { id: string }): string => {
    if (id === RECORD_MARKER) {
      throw new Error(`malformed ${id}`, { cause: new Error(id) });
    }
    return id;
  };

  for (const [routeTemplate, load] of [
    ["/api/v1/components", fetchComponentsPage<string>],
    ["/api/v1/issues", fetchIssuesPage<string>],
  ] as const) {
    test(`is logged once as an error and thrown: ${routeTemplate}`, async () => {
      const written: [string, string][] = [];
      let requestId: string | null = null;
      const error: unknown = await load({ search: SEARCH_MARKER }, toRecord, {
        getBaseUrl: () => "http://backend.test",
        fetch: async (request) => {
          requestId = request.headers.get("X-Request-Id");
          return Response.json(page);
        },
        writeLog: (line, level) => written.push([line, level]),
      }).then(
        () => undefined,
        (reason: unknown) => reason,
      );

      assert.ok(error instanceof BackendError);
      assert.equal(error.code, "BACKEND_INVALID_RECORD");
      assert.equal(error.cause, undefined);
      assert.equal(written.length, 1);
      const [[line, level]] = written;
      assert.equal(level, "error");
      const { durationMs, ...entry } = JSON.parse(line);
      assert.ok(Number.isSafeInteger(durationMs));
      assert.deepEqual(entry, {
        requestId,
        method: "GET",
        routeTemplate,
        status: 200,
        errorCode: "BACKEND_INVALID_RECORD",
      });
      for (const text of [line, String(error.stack)]) {
        assert.equal(text.includes(RECORD_MARKER), false);
        assert.equal(text.includes(SEARCH_MARKER), false);
      }
    });
  }
});

describe("fetchIssuesPage", () => {
  const options = (send: Send, lines: string[]) => ({
    getBaseUrl: () => "http://backend.test/base",
    fetch: send,
    writeLog: (line: string) => lines.push(line),
  });

  test("requests the issues route with every parameter", async () => {
    const lines: string[] = [];
    let url = new URL("http://unset.test");
    const result = await fetchIssuesPage(
      {
        search: "a&b=%_ ç",
        status: "in_progress",
        priority: "low",
        label: "ux",
        assignee: "unassigned",
        sort: "created",
        page: 2,
        pageSize: 8,
      },
      (response) => response,
      options(async (request) => {
        url = new URL(request.url);
        return Response.json(PAGE);
      }, lines),
    );
    assert.deepEqual(result, PAGE);
    assert.equal(url.pathname, "/base/api/v1/issues");
    assert.deepEqual(
      [...url.searchParams],
      [
        ["search", "a&b=%_ ç"],
        ["status", "in_progress"],
        ["priority", "low"],
        ["label", "ux"],
        ["assignee", "unassigned"],
        ["sort", "created"],
        ["page", "2"],
        ["pageSize", "8"],
      ],
    );
    assert.equal(lines.length, 1);
    const entry = JSON.parse(lines[0]);
    assert.equal(entry.routeTemplate, "/api/v1/issues");
    assert.equal(entry.status, 200);
    assert.equal(entry.errorCode, undefined);
  });

  test("shares the failure handling", async () => {
    const lines: string[] = [];
    await assert.rejects(
      fetchIssuesPage(
        {},
        (response) => response,
        options(json(PAGE, { status: 503 }), lines),
      ),
      { code: "BACKEND_STATUS" },
    );
    assert.equal(JSON.parse(lines[0]).status, 503);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DemoState } from "../list-page/demo-state.ts";
import { parseListQuery } from "../list-page/query-state.ts";
import { COMPONENT_LIST_QUERY_CONFIG } from "./config.ts";
import { queryComponents, queryComponentsWith } from "./query-service.ts";

type Query = Parameters<typeof queryComponents>[0];
type FetchPage = Parameters<typeof queryComponentsWith>[0]["fetchPage"];
type ComponentResponse = Parameters<Parameters<FetchPage>[1]>[0];
interface ComponentsPage {
  readonly records: readonly ComponentResponse[];
  readonly total: number;
  readonly page: number;
}
type ComponentsPageQuery = Parameters<FetchPage>[0];

const EMPTY = { records: [], total: 0, page: 1 };
const PAGE: ComponentsPage = {
  records: [
    {
      id: "tab-group",
      name: "Tab Group",
      description: "Roving-tabindex tab list.",
      category: "navigation",
      framework: "vue",
      status: "beta",
      updatedAt: "2026-08-20",
    },
  ],
  total: 9,
  page: 2,
};

function parse(url: string): Query {
  return parseListQuery(new URLSearchParams(url), COMPONENT_LIST_QUERY_CONFIG);
}

/** Runs one query and records, in order, each wait and backend call. */
async function run(
  query: Query,
  demoState: DemoState = "default",
  respond: () => Promise<ComponentsPage> = async () => PAGE,
) {
  const steps: (number | ComponentsPageQuery)[] = [];
  const result = await queryComponentsWith(
    {
      fetchPage: async (sent, toRecord) => {
        steps.push(sent);
        const { records, total, page } = await respond();
        return { records: records.map(toRecord), total, page };
      },
      wait: async (ms) => {
        steps.push(ms);
      },
    },
    query,
    demoState,
  );
  return { result, steps };
}

const DEFAULTS = { sort: "updated", page: 1, pageSize: 8 };

describe("queryComponents demo states", () => {
  test("error and empty never call the backend", async () => {
    await assert.rejects(queryComponents(parse(""), "error"), {
      message: "Failed to load components.",
    });
    const { result, steps } = await run(parse("page=3"), "empty");
    assert.deepEqual(result, EMPTY);
    assert.deepEqual(steps, []);
  });

  test("loading waits, then loads; default does not wait", async () => {
    const loading = await run(parse(""), "loading");
    assert.deepEqual(loading.steps, [1600, DEFAULTS]);
    assert.deepEqual(loading.result, PAGE);
    assert.deepEqual((await run(parse(""))).steps, [DEFAULTS]);
  });
});

describe("queryComponents backend query", () => {
  test("sends every active input, and never view or demoState", async () => {
    const { result, steps } = await run(
      parse(
        "search=tab&category=forms&category=overlays&framework=vue&framework=svelte&framework=vue&framework=solid&status=beta&sort=name&view=grid&page=2&demoState=default",
      ),
    );
    assert.deepEqual(steps, [
      {
        search: "tab",
        category: "forms",
        framework: ["vue", "svelte"],
        status: "beta",
        sort: "name",
        page: 2,
        pageSize: 8,
      },
    ]);
    assert.deepEqual(result, PAGE);
  });

  test("trims the search and omits a blank one", async () => {
    const search = (text: string): Query => ({ ...parse(""), search: text });
    assert.deepEqual((await run(search("  tab group\t"))).steps, [
      { search: "tab group", ...DEFAULTS },
    ]);
    assert.deepEqual((await run(search(" \n "))).steps, [DEFAULTS]);
  });

  test("bounds the page and the framework list", async () => {
    const pages: [number, number][] = [
      [0, 1],
      [1_000_000, 1_000_000],
      [1_000_001, 1_000_000],
      [1e21, 1_000_000],
    ];
    for (const [page, expected] of pages) {
      const { steps } = await run({ ...parse(""), page });
      assert.deepEqual(steps, [{ ...DEFAULTS, page: expected }]);
    }
    const framework = Array.from({ length: 25 }, (_, index) => `f${index}`);
    const query = parse("");
    const { steps } = await run({
      ...query,
      filters: { ...query.filters, framework: [...framework, "f0"] },
    });
    assert.deepEqual(steps, [
      { framework: framework.slice(0, 20), ...DEFAULTS },
    ]);
  });

  test("a search that cannot match is empty without a call", async () => {
    for (const search of [
      "a".repeat(201),
      "\0",
      "tab\0group",
      "\u001f",
      "tab\u001c",
    ]) {
      const query = { ...parse("page=4"), search };
      const { result, steps } = await run(query);
      assert.deepEqual(result, EMPTY);
      assert.deepEqual(steps, []);
    }
    const longest = ` ${"a".repeat(200)} `;
    const { steps } = await run({ ...parse(""), search: longest });
    assert.equal(steps.length, 1);
  });
});

describe("queryComponents failures", () => {
  test("a backend error propagates unchanged, with one call", async () => {
    const failure = new Error("backend down");
    let calls = 0;
    await assert.rejects(
      run(parse(""), "default", async () => {
        calls += 1;
        throw failure;
      }),
      (error) => error === failure,
    );
    assert.equal(calls, 1);
  });

  test("one malformed record fails the whole page", async () => {
    const records = [...PAGE.records, { ...PAGE.records[0], name: "" }];
    await assert.rejects(
      run(parse(""), "default", async () => ({ ...PAGE, records })),
      { message: "The backend returned a malformed component." },
    );
  });
});

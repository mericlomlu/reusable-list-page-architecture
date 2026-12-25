import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DemoState } from "../list-page/demo-state.ts";
import { parseListQuery } from "../list-page/query-state.ts";
import { ASSIGNEE_FILTER_VALUES, ISSUE_LIST_QUERY_CONFIG } from "./config.ts";
import { queryIssues, queryIssuesWith } from "./query-service.ts";

type Query = Parameters<typeof queryIssues>[0];
type FetchPage = Parameters<typeof queryIssuesWith>[0]["fetchPage"];
type IssuesPageQuery = Parameters<FetchPage>[0];
type IssueResponse = Parameters<Parameters<FetchPage>[1]>[0];
interface IssuesPage {
  readonly records: readonly IssueResponse[];
  readonly total: number;
  readonly page: number;
}

const EMPTY = { records: [], total: 0, page: 1 };
const PAGE: IssuesPage = {
  records: [
    {
      id: "issue-197",
      number: 197,
      title: "Empty state copy",
      status: "closed",
      priority: "low",
      label: "content",
      assignee: null,
      createdAt: "2026-08-20",
      updatedAt: "2026-08-28",
    },
  ],
  total: 9,
  page: 2,
};

function parse(url: string): Query {
  return parseListQuery(new URLSearchParams(url), ISSUE_LIST_QUERY_CONFIG);
}

/** Runs one query and records, in order, each wait and backend call. */
async function run(
  query: Query,
  demoState: DemoState = "default",
  respond: () => Promise<IssuesPage> = async () => PAGE,
) {
  const steps: (number | IssuesPageQuery)[] = [];
  const result = await queryIssuesWith(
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

describe("queryIssues demo states", () => {
  test("error and empty never call the backend", async () => {
    await assert.rejects(queryIssues(parse(""), "error"), {
      message: "Failed to load issues.",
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

describe("queryIssues backend query", () => {
  test("sends every active input once, and never view or demoState", async () => {
    const { result, steps } = await run(
      parse(
        "search=20&status=open&status=closed&priority=high&priority=low&label=bug&label=ux&assignee=priya-shah&assignee=unassigned&sort=created&view=grid&page=2&demoState=default",
      ),
    );
    assert.deepEqual(steps, [
      {
        search: "20",
        status: "open",
        priority: "high",
        label: "bug",
        assignee: "priya-shah",
        sort: "created",
        page: 2,
        pageSize: 8,
      },
    ]);
    assert.deepEqual(result, PAGE);
  });

  test("sends every assignee value as it is, unassigned included", async () => {
    assert.ok(ASSIGNEE_FILTER_VALUES.includes("unassigned"));
    for (const assignee of ASSIGNEE_FILTER_VALUES) {
      const { steps } = await run(parse(`assignee=${assignee}`));
      assert.deepEqual(steps, [{ assignee, ...DEFAULTS }]);
    }
  });

  test("trims the search and omits a blank one", async () => {
    const search = (text: string): Query => ({ ...parse(""), search: text });
    assert.deepEqual((await run(search("  select all\t"))).steps, [
      { search: "select all", ...DEFAULTS },
    ]);
    assert.deepEqual((await run(search(" \n "))).steps, [DEFAULTS]);
  });

  test("bounds the page", async () => {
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
  });

  test("a search that cannot match is empty without a call", async () => {
    for (const search of [
      "a".repeat(201),
      "\0",
      "20\x001",
      "\u001c",
      "\u001d",
      "\u001e",
      "\u001f",
      "filter\u001f",
      "a\tb",
    ]) {
      const { result, steps } = await run({ ...parse("page=4"), search });
      assert.deepEqual(result, EMPTY);
      assert.deepEqual(steps, []);
    }
    const longest = ` ${"a".repeat(200)} `;
    const { steps } = await run({ ...parse(""), search: longest });
    assert.equal(steps.length, 1);
  });
});

describe("queryIssues failures", () => {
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
    const records = [...PAGE.records, { ...PAGE.records[0], title: "" }];
    await assert.rejects(
      run(parse(""), "default", async () => ({ ...PAGE, records })),
      { message: "The backend returned a malformed issue." },
    );
  });
});

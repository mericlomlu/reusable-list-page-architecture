import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  buildListQueryString,
  emptyFilterValues,
  MAX_SEARCH_LENGTH,
  parseListQuery,
  toSearchParams,
} from "./query-state.ts";
import type { ListQueryConfig, ParsedListQuery } from "./types.ts";

type SortKey = "updated" | "created";
type FilterKey = "status" | "tag";

const CONFIG: ListQueryConfig<SortKey, FilterKey> = {
  defaultSort: "updated",
  sortValues: ["updated", "created"],
  defaultView: "list",
  filterKeys: ["status", "tag"],
  filterValues: {
    status: ["open", "in_progress", "closed"],
    tag: ["a", "b", "x y", "z"],
  },
  singleValueFilterKeys: ["status"],
  pageSize: 10,
};

const GRID_DEFAULT_CONFIG: ListQueryConfig<SortKey, FilterKey> = {
  ...CONFIG,
  defaultView: "grid",
};

function parse(
  queryString: string,
  config: ListQueryConfig<SortKey, FilterKey> = CONFIG,
): ParsedListQuery<SortKey, FilterKey> {
  return parseListQuery(new URLSearchParams(queryString), config);
}

describe("parseListQuery", () => {
  test("falls back to config defaults for an empty URL", () => {
    assert.deepEqual(parse(""), {
      search: "",
      filters: { status: [], tag: [] },
      sort: "updated",
      view: "list",
      page: 1,
    });
  });

  test("trims search", () => {
    assert.equal(parse("search=%20%20button%20").search, "button");
  });

  test("removes NUL characters from search", () => {
    assert.equal(parse("search=but%00ton").search, "button");
    assert.equal(parse("search=%00%20button%20%00").search, "button");
    assert.equal(parse("search=%00").search, "");
  });

  test("cuts search to the longest text the API accepts", () => {
    const longest = "a".repeat(MAX_SEARCH_LENGTH);
    assert.equal(parse(`search=${longest}`).search, longest);
    assert.equal(parse(`search=${longest}b`).search, longest);
    const spaced = `${"a".repeat(MAX_SEARCH_LENGTH - 1)} b`;
    assert.equal(
      parse(`search=${spaced}`).search,
      "a".repeat(MAX_SEARCH_LENGTH - 1),
    );
  });

  test("accepts known sort values and rejects unknown ones", () => {
    assert.equal(parse("sort=created").sort, "created");
    assert.equal(parse("sort=price").sort, "updated");
    assert.equal(parse("sort=").sort, "updated");
  });

  test("accepts both explicit view modes", () => {
    assert.equal(parse("view=grid").view, "grid");
    assert.equal(parse("view=list").view, "list");
    assert.equal(parse("view=table").view, "list");
  });

  test("keeps list view reachable when grid is the default", () => {
    assert.equal(parse("", GRID_DEFAULT_CONFIG).view, "grid");
    assert.equal(parse("view=list", GRID_DEFAULT_CONFIG).view, "list");
    assert.equal(parse("view=table", GRID_DEFAULT_CONFIG).view, "grid");
  });

  test("normalizes invalid page numbers to 1", () => {
    for (const value of ["", "0", "-3", "abc", "2abc", "2.5", "1"]) {
      assert.equal(parse(`page=${value}`).page, 1, `page=${value}`);
    }
    assert.equal(parse("page=4").page, 4);
  });

  test("reads repeated multi-value filters in URL order", () => {
    assert.deepEqual(parse("tag=b&tag=a").filters.tag, ["b", "a"]);
  });

  test("keeps only the first value for single-value filters", () => {
    assert.deepEqual(parse("status=open&status=closed").filters.status, [
      "open",
    ]);
  });

  test("drops filter values that are not allowed", () => {
    const query = parse("status=bogus&tag=a&tag=nope");
    assert.deepEqual(query.filters, { status: [], tag: ["a"] });
  });

  test("removes duplicate filter values", () => {
    assert.deepEqual(parse("tag=a&tag=b&tag=a").filters.tag, ["a", "b"]);
  });

  test("keeps the first allowed value for single-value filters", () => {
    assert.deepEqual(parse("status=bogus&status=closed").filters.status, [
      "closed",
    ]);
  });

  test("ignores keys that are not configured filters", () => {
    const query = parse("owner=nora&demoState=error");
    assert.deepEqual(query.filters, { status: [], tag: [] });
  });
});

describe("buildListQueryString", () => {
  test("returns an empty string when everything is default", () => {
    assert.equal(buildListQueryString(parse(""), CONFIG), "");
  });

  test("omits default sort, view, and page 1", () => {
    const query = parse("sort=updated&view=list&page=1");
    assert.equal(buildListQueryString(query, CONFIG), "");
  });

  test("serializes non-default state in a stable order", () => {
    const query: ParsedListQuery<SortKey, FilterKey> = {
      search: "card",
      filters: { status: ["open"], tag: ["a", "b"] },
      sort: "created",
      view: "grid",
      page: 3,
    };
    assert.equal(
      buildListQueryString(query, CONFIG),
      "?search=card&status=open&tag=a&tag=b&sort=created&view=grid&page=3",
    );
  });

  test("writes view=list when grid is the default", () => {
    const query = { ...parse("", GRID_DEFAULT_CONFIG), view: "list" as const };
    assert.equal(
      buildListQueryString(query, GRID_DEFAULT_CONFIG),
      "?view=list",
    );
  });
});

describe("round trip", () => {
  const cases: ReadonlyArray<
    [
      string,
      ListQueryConfig<SortKey, FilterKey>,
      ParsedListQuery<SortKey, FilterKey>,
    ]
  > = [
    ["defaults", CONFIG, parse("")],
    [
      "full state",
      CONFIG,
      {
        search: "a & b",
        filters: { status: ["in_progress"], tag: ["x y", "z"] },
        sort: "created",
        view: "grid",
        page: 2,
      },
    ],
    [
      "list view under a grid default",
      GRID_DEFAULT_CONFIG,
      { ...parse("", GRID_DEFAULT_CONFIG), view: "list" },
    ],
  ];

  for (const [name, config, query] of cases) {
    test(`parse(build(query)) equals query: ${name}`, () => {
      const queryString = buildListQueryString(query, config);
      assert.deepEqual(
        parseListQuery(new URLSearchParams(queryString), config),
        query,
      );
    });
  }
});

describe("toSearchParams", () => {
  test("flattens arrays and skips undefined values", () => {
    const params = toSearchParams({
      search: "x",
      tag: ["a", "b"],
      missing: undefined,
    });
    assert.equal(params.toString(), "search=x&tag=a&tag=b");
  });

  test("feeds the server searchParams shape into the shared parser", () => {
    const query = parseListQuery(
      toSearchParams({ status: ["open", "closed"], tag: "a", page: "2" }),
      CONFIG,
    );
    assert.deepEqual(query.filters, { status: ["open"], tag: ["a"] });
    assert.equal(query.page, 2);
  });
});

describe("emptyFilterValues", () => {
  test("creates an empty array for every filter key", () => {
    assert.deepEqual(emptyFilterValues(CONFIG.filterKeys), {
      status: [],
      tag: [],
    });
  });
});

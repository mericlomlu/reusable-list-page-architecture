import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildFilterLinks } from "./filter-links.ts";
import { parseListQuery } from "./query-state.ts";
import type { ListQueryConfig } from "./types.ts";

type SortKey = "updated" | "name";
type FilterKey = "status" | "tag";

const CONFIG: ListQueryConfig<SortKey, FilterKey> = {
  defaultSort: "updated",
  sortValues: ["updated", "name"],
  defaultView: "list",
  filterKeys: ["status", "tag"],
  filterValues: { status: ["open", "closed"], tag: ["a", "b"] },
  singleValueFilterKeys: ["status"],
  pageSize: 10,
};

function links(queryString: string) {
  return buildFilterLinks({
    path: "/items",
    query: parseListQuery(new URLSearchParams(queryString), CONFIG),
    config: CONFIG,
    resolveLabel: (key, value) => `${key}=${value}`,
  });
}

describe("buildFilterLinks", () => {
  test("returns no pills and is not filtered for a clean URL", () => {
    assert.deepEqual(links(""), {
      pills: [],
      clearFiltersHref: "/items",
      resetAllHref: "/items",
      isFiltered: false,
    });
  });

  test("builds one pill per value, in config key order", () => {
    const { pills } = links("tag=b&status=open&tag=a");
    assert.deepEqual(
      pills.map((pill) => [pill.key, pill.label]),
      [
        ["status:open", "status=open"],
        ["tag:b", "tag=b"],
        ["tag:a", "tag=a"],
      ],
    );
  });

  test("removing a pill keeps other state and returns to page 1", () => {
    const { pills } = links(
      "search=x&status=open&tag=a&tag=b&sort=name&page=3",
    );
    const tagA = pills.find((pill) => pill.key === "tag:a");
    assert.equal(tagA?.href, "/items?search=x&status=open&tag=b&sort=name");
  });

  test("clear filters keeps search, sort, and view", () => {
    const result = links("search=x&status=open&sort=name&view=grid&page=2");
    assert.equal(
      result.clearFiltersHref,
      "/items?search=x&sort=name&view=grid",
    );
  });

  test("reset all also clears search", () => {
    const result = links("search=x&status=open&sort=name");
    assert.equal(result.resetAllHref, "/items?sort=name");
  });

  test("search alone counts as filtered", () => {
    assert.equal(links("search=x").isFiltered, true);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { paginate } from "./paginate.ts";

const ITEMS = Array.from({ length: 23 }, (_, index) => index + 1);

describe("paginate", () => {
  test("returns the requested page and the full total", () => {
    assert.deepEqual(paginate(ITEMS, 2, 10), {
      records: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      total: 23,
      page: 2,
    });
  });

  test("returns a partial last page", () => {
    assert.deepEqual(paginate(ITEMS, 3, 10).records, [21, 22, 23]);
  });

  test("clamps a page past the end to the last page", () => {
    const result = paginate(ITEMS, 99, 10);
    assert.equal(result.page, 3);
    assert.deepEqual(result.records, [21, 22, 23]);
  });

  test("clamps a page below 1 to the first page", () => {
    assert.equal(paginate(ITEMS, 0, 10).page, 1);
  });

  test("serves page 1 for an empty result set", () => {
    assert.deepEqual(paginate([], 5, 10), { records: [], total: 0, page: 1 });
  });

  test("handles an exact multiple of the page size", () => {
    assert.equal(paginate(ITEMS.slice(0, 20), 3, 10).page, 2);
  });
});

import assert from "node:assert/strict";
import { describe, type TestContext, test } from "node:test";
import {
  downloadJson,
  selectVisibleRecords,
  serializeRecords,
} from "./export-json.ts";

const RECORDS = [
  { id: "c", owner: null, title: 'Quote " and ç' },
  { id: "a", owner: { id: "x" }, title: "Second" },
  { id: "b", owner: null, title: "Third" },
];

describe("selectVisibleRecords", () => {
  test("keeps display order, whatever the selection order", () => {
    const selected = selectVisibleRecords(RECORDS, new Set(["b", "c"]));
    assert.deepEqual(selected, [RECORDS[0], RECORDS[2]]);
  });

  test("leaves out selected IDs that are not visible", () => {
    const selected = selectVisibleRecords(RECORDS, new Set(["a", "gone"]));
    assert.deepEqual(selected, [RECORDS[1]]);
    assert.deepEqual(selectVisibleRecords(RECORDS, new Set()), []);
  });
});

test("serializeRecords round-trips every field, null included", () => {
  const json = serializeRecords(RECORDS);
  assert.deepEqual(JSON.parse(json), RECORDS);
  assert.ok(json.startsWith('[\n  {\n    "id": "c",\n    "owner": null,'));
  assert.ok(json.endsWith("]\n"));
  assert.equal(serializeRecords([]), "[]\n");
});

describe("downloadJson", () => {
  const URL_TEXT = "blob:fixture";

  function setUp(t: TestContext, click: () => void) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const create = t.mock.method(URL, "createObjectURL", () => URL_TEXT);
    const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
    const link = { href: "", download: "", click: t.mock.fn(click) };
    const page = { createElement: () => link } as unknown as Document;
    return { create, revoke, link, page };
  }

  test("clicks a link to the JSON, then revokes its URL", async (t) => {
    const { create, revoke, link, page } = setUp(t, () => {});
    downloadJson("[1]\n", "a.json", page);

    assert.equal(link.href, URL_TEXT);
    assert.equal(link.download, "a.json");
    assert.equal(link.click.mock.callCount(), 1);
    const blob = create.mock.calls[0].arguments[0] as Blob;
    assert.equal(blob.type, "application/json");
    assert.equal(await blob.text(), "[1]\n");

    assert.equal(revoke.mock.callCount(), 0);
    t.mock.timers.tick(0);
    assert.deepEqual(
      revoke.mock.calls.map((call) => call.arguments),
      [[URL_TEXT]],
    );
  });

  test("revokes the URL when the download fails, and reports it", (t) => {
    const failure = new Error("blocked");
    const { revoke, page } = setUp(t, () => {
      throw failure;
    });
    assert.throws(
      () => downloadJson("[]", "a.json", page),
      (error) => error === failure,
    );
    t.mock.timers.tick(0);
    assert.equal(revoke.mock.callCount(), 1);
  });
});

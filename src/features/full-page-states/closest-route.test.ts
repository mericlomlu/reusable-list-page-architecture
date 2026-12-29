import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { findClosestRoute, splitAtMismatch } from "./closest-route.ts";

const ROUTES = [
  { href: "/" },
  { href: "/examples/components" },
  { href: "/examples/issues" },
  { href: "/reference/templates" },
];

const closest = (path: string) => findClosestRoute(path, ROUTES)?.href ?? null;

describe("findClosestRoute", () => {
  test("finds a route one or two edits away", () => {
    assert.equal(closest("/examples/isues"), "/examples/issues");
    assert.equal(closest("/examples/isuess"), "/examples/issues");
    assert.equal(closest("/exmples/issues"), "/examples/issues");
  });

  test("rejects a route three edits away", () => {
    assert.equal(closest("/examples/isu"), null);
  });

  test("returns null when nothing is close", () => {
    assert.equal(closest("/changelog"), null);
    assert.equal(findClosestRoute("/examples/isues", []), null);
  });

  test("prefers the smaller distance over the earlier route", () => {
    const routes = [{ href: "/abcd" }, { href: "/abxx" }];
    assert.equal(findClosestRoute("/abx", routes)?.href, "/abxx");
  });

  test("never suggests the path itself", () => {
    assert.equal(closest("/examples/issues"), null);
  });

  test("never suggests the overview for a short path", () => {
    assert.equal(closest("/ab"), null);
  });
});

describe("splitAtMismatch", () => {
  test("marks the last segment when there is no match", () => {
    assert.deepEqual(splitAtMismatch("/unknown/deep"), {
      before: "/unknown/",
      mismatch: "deep",
      after: "",
    });
    assert.deepEqual(splitAtMismatch("/changelog"), {
      before: "/",
      mismatch: "changelog",
      after: "",
    });
  });

  test("marks the segment that differs from the match", () => {
    assert.deepEqual(splitAtMismatch("/exmples/issues", "/examples/issues"), {
      before: "/",
      mismatch: "exmples",
      after: "/issues",
    });
  });

  test("marks everything between two differing segments", () => {
    assert.deepEqual(splitAtMismatch("/exmples/isues", "/examples/issues"), {
      before: "/",
      mismatch: "exmples/isues",
      after: "",
    });
  });

  test("marks the last segment when the match is shorter", () => {
    assert.deepEqual(
      splitAtMismatch("/examples/issues/x", "/examples/issues"),
      {
        before: "/examples/issues/",
        mismatch: "x",
        after: "",
      },
    );
  });

  test("marks a segment that was split in two", () => {
    assert.deepEqual(splitAtMismatch("/examples/is/ues", "/examples/issues"), {
      before: "/examples/",
      mismatch: "is/ues",
      after: "",
    });
    assert.deepEqual(splitAtMismatch("/exam/ples/issues", "/examples/issues"), {
      before: "/",
      mismatch: "exam/ples",
      after: "/issues",
    });
  });

  test("marks two segments that were joined", () => {
    assert.deepEqual(splitAtMismatch("/examplesissues", "/examples/issues"), {
      before: "/",
      mismatch: "examplesissues",
      after: "",
    });
  });

  test("marks the slash when no text is left to mark", () => {
    assert.deepEqual(splitAtMismatch("/examples//issues", "/examples/issues"), {
      before: "/examples",
      mismatch: "/",
      after: "/issues",
    });
    assert.deepEqual(splitAtMismatch("/examples/issues/", "/examples/issues"), {
      before: "/examples/issues",
      mismatch: "/",
      after: "",
    });
    assert.deepEqual(splitAtMismatch("/issues", "/a/issues"), {
      before: "",
      mismatch: "/",
      after: "issues",
    });
    assert.deepEqual(splitAtMismatch("/"), {
      before: "",
      mismatch: "/",
      after: "",
    });
  });
});

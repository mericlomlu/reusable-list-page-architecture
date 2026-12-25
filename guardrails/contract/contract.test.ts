import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import { readRepositoryFile, readRepositoryJson } from "../repository.ts";
import { frozenParityProblems } from "./frozen-parity.ts";
import { FROZEN_PARITY } from "./parity-capture.ts";
import {
  type ParityCase,
  type ParityCoverage,
  type ParityFixture,
  parityCoverageProblems,
  parityFixtureProblems,
  parseParityFixture,
} from "./parity-fixture.ts";
import { contractSourceProblems } from "./source.ts";

function committed(domain: string): ParityFixture {
  return parseParityFixture(
    readRepositoryJson(`contract/parity/${domain}.json`),
  );
}

function findCase(fixture: ParityFixture, id: string): ParityCase {
  const found = fixture.cases.find((entry) => entry.id === id);
  assert.ok(found, id);
  return found;
}

describe("API-04 contract source", () => {
  const openapi = new TextEncoder().encode("{}");
  const source = {
    repository: "mericlomlu/reusable-list-page-backend",
    commit: "0".repeat(40),
    openapiPath: "openapi/openapi.json",
    sha256: createHash("sha256").update(openapi).digest("hex"),
  };

  test("accepts matching bytes", () => {
    assert.deepEqual(contractSourceProblems(source, openapi), []);
  });

  test("rejects edited bytes and malformed fields", () => {
    const edited = new TextEncoder().encode("{ }");
    assert.equal(contractSourceProblems(source, edited).length, 1);
    for (const change of [
      { repository: "someone/else" },
      { commit: "main" },
      { openapiPath: "openapi.json" },
      { extra: "x" },
    ]) {
      const changed = { ...source, ...change };
      assert.equal(contractSourceProblems(changed, openapi).length, 1);
    }
    assert.ok(contractSourceProblems(null, openapi).length > 0);
  });
});

describe("TEST-03 parity captures", () => {
  const coverage: ParityCoverage = {
    pageSize: 8,
    sortValues: ["updated", "name", "status"],
    filterValues: { status: ["stable", "beta", "deprecated"] },
    searchFields: ["name", "description"],
  };
  const fixture = committed("components");

  test("accepts the committed capture", () => {
    assert.deepEqual(parityFixtureProblems(fixture, "components", 8), []);
    assert.deepEqual(parityCoverageProblems(fixture, coverage), []);
  });

  test("rejects malformed and inconsistent captures", () => {
    assert.throws(() => parseParityFixture({ ...fixture, extra: 1 }));
    assert.throws(() => parseParityFixture({ ...fixture, cases: [{}] }));
    const [first, ...rest] = fixture.cases;
    for (const change of [
      { total: first.total + 8 * 9, page: 2 },
      { recordIds: first.recordIds.slice(1) },
      { recordIds: [...first.recordIds.slice(1), "unknown"] },
      { recordIds: first.recordIds.map(() => first.recordIds[0]) },
    ]) {
      const cases = [{ ...first, ...change }, ...rest];
      const problems = parityFixtureProblems(
        { ...fixture, cases },
        "components",
        8,
      );
      assert.equal(problems.length, 1, JSON.stringify(change));
    }
    assert.ok(parityFixtureProblems(fixture, "issues", 8).length > 0);
    assert.ok(
      parityFixtureProblems(
        { ...fixture, cases: [...fixture.cases, first] },
        "components",
        8,
      ).length > 0,
    );
  });

  test("names each mandatory case that is missing", () => {
    for (const [ids, problem] of [
      [/^sort-status-page-4$/, "sort status page 4"],
      [/^filter-status-beta$/, "filter status=beta"],
      [/^search-name-only$/, "search only through name"],
      [/^search-description-only$/, "search only through description"],
      [/^search-percent$/, "search %"],
      [/^search-underscore$/, "search _"],
      [/^search-mixed-case$/, "mixed-case search with results"],
      [/^search-without-match-overflow$/, "page overflow on an empty result"],
    ] as const) {
      const cases = fixture.cases.filter(({ id }) => !ids.test(id));
      assert.deepEqual(
        parityCoverageProblems({ ...fixture, cases }, coverage),
        [`missing case: ${problem}`],
      );
    }
  });

  test("a frozen capture is still checked, and every edit fails", () => {
    const text = readRepositoryFile("contract/parity/components.json");
    const [frozen] = FROZEN_PARITY;
    assert.equal(frozen.domain, "components");
    assert.deepEqual(frozenParityProblems(frozen, text), []);

    const renamed = text.replace("Toast Stack", "Toast Stock");
    assert.equal(frozenParityProblems(frozen, renamed).length, 1);
    assert.equal(frozenParityProblems(frozen, `${text}\n`).length, 1);
    const cases = fixture.cases.filter(({ id }) => id !== "search-percent");
    assert.ok(
      frozenParityProblems(
        frozen,
        JSON.stringify({ ...fixture, cases }),
      ).includes("missing case: search %"),
    );
    assert.throws(() => frozenParityProblems(frozen, "{}"));
  });

  test("the frozen Issues capture passes, and an edited record fails", () => {
    const text = readRepositoryFile("contract/parity/issues.json");
    const frozen = FROZEN_PARITY.find(({ domain }) => domain === "issues");
    assert.ok(frozen);
    assert.deepEqual(frozenParityProblems(frozen, text), []);
    const edited = text.replace('"assignee": null', '"assignee": "none"');
    assert.notEqual(edited, text);
    assert.equal(frozenParityProblems(frozen, edited).length, 1);
  });

  test("Issues keeps the source order of its updatedAt tie", () => {
    const { recordIds } = findCase(committed("issues"), "sort-updated-page-1");
    assert.deepEqual(recordIds.slice(1, 3), ["issue-200", "issue-199"]);
  });

  test("Packages keeps the source order of its version ties", () => {
    const packages = committed("packages");
    const ordered = [1, 2, 3].flatMap(
      (page) => findCase(packages, `sort-version-page-${page}`).recordIds,
    );
    for (const [first, second] of [
      ["react", "react-dom"],
      ["types-react", "types-react-dom"],
      ["tailwindcss-postcss", "tailwindcss"],
    ]) {
      assert.equal(ordered.indexOf(second), ordered.indexOf(first) + 1);
    }
  });

  test("the 24-hour-old deployment is outside 24h and inside 7d", () => {
    const { records, cases } = committed("deployments");
    const boundary = records.filter(({ ageMinutes }) => ageMinutes === 1440);
    assert.deepEqual(
      boundary.map(({ id }) => id),
      ["deploy-215"],
    );
    const served = (range: string): Set<string> =>
      new Set(
        cases
          .filter(({ query }) => query.filters.dateRange.includes(range))
          .flatMap(({ recordIds }) => recordIds),
      );
    assert.equal(served("24h").has("deploy-215"), false);
    assert.equal(served("7d").has("deploy-215"), true);
  });
});

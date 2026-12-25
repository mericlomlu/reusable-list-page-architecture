import { mock } from "node:test";
import { COMPONENT_LIST_QUERY_CONFIG } from "../../src/features/components-example/config.ts";
import type { PaginatedResult } from "../../src/features/list-page/paginate.ts";
import { parseListQuery } from "../../src/features/list-page/query-state.ts";
import type {
  ListQueryConfig,
  ParsedListQuery,
} from "../../src/features/list-page/types.ts";
import type { FrozenParity } from "./frozen-parity.ts";
import { registerMockModuleHooks } from "./mock-module-hooks.ts";
import {
  PARITY_SOURCE_COMMIT,
  type ParityCase,
  type ParityCoverage,
  type ParityFixture,
  type ParityRecord,
} from "./parity-fixture.ts";
import { DOMAIN_QUERIES, type NamedQuery } from "./parity-queries.ts";

export interface ParityCapture {
  readonly fixture: ParityFixture;
  readonly coverage: ParityCoverage;
}

/** Domains that read the backend, which replays their captures (TEST-03). */
export const FROZEN_PARITY: readonly FrozenParity[] = [
  {
    domain: "components",
    sha256: "6144cdcfb7a5d6b2e7a0bfb4b17b141fca0539a43a6adfda50d40fade92bb5f6",
    coverage: {
      pageSize: COMPONENT_LIST_QUERY_CONFIG.pageSize,
      sortValues: COMPONENT_LIST_QUERY_CONFIG.sortValues,
      filterValues: COMPONENT_LIST_QUERY_CONFIG.filterValues,
      searchFields: ["name", "description"],
    },
  },
];

interface MockDomain<S extends string, F extends string> {
  readonly domain: string;
  readonly config: ListQueryConfig<S, F>;
  readonly records: readonly ParityRecord[];
  readonly searchFields: readonly string[];
  readonly run: (
    query: ParsedListQuery<S, F>,
  ) => Promise<PaginatedResult<{ readonly id: string }>>;
}

const MOCK_NOW = Date.UTC(2026, 8, 1);
const MINUTE_MS = 60_000;
/** The query services' simulated latency; it also moves the clock. */
const LATENCY_MS = 250;

function generatedQueries(
  config: ListQueryConfig<string, string>,
  recordCount: number,
): NamedQuery[] {
  const pageCount = Math.ceil(recordCount / config.pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  return [
    ...config.sortValues.flatMap((sort) =>
      pages.map((page) => ({
        id: `sort-${sort}-page-${page}`,
        url: `sort=${sort}&page=${page}`,
      })),
    ),
    ...config.filterKeys.flatMap((key) =>
      config.filterValues[key].map((value) => ({
        id: `filter-${key}-${value}`,
        url: `${key}=${value}`,
      })),
    ),
    { id: "search-percent", url: "search=%25" },
    { id: "search-underscore", url: "search=_" },
    { id: "search-without-match", url: "search=zzz-no-match" },
    { id: "search-without-match-overflow", url: "search=zzz-no-match&page=5" },
    { id: "overflow-by-one", url: `page=${pageCount + 1}` },
    { id: "overflow-far", url: "page=1000000" },
  ];
}

/** Guards against a typo that `parseListQuery` would silently drop. */
function assertFullyParsed(
  { id, url }: NamedQuery,
  query: ParsedListQuery<string, string>,
): void {
  for (const [key, value] of new URLSearchParams(url)) {
    const parsed = Object.hasOwn(query.filters, key)
      ? query.filters[key]
      : [String(Object.entries(query).find(([name]) => name === key)?.[1])];
    if (!parsed.includes(value)) {
      throw new Error(`case ${id}: ${key}=${value} was not understood`);
    }
  }
}

async function capture<S extends string, F extends string>(
  target: MockDomain<S, F>,
): Promise<ParityCapture> {
  const { config, domain, records } = target;
  const cases: ParityCase[] = [];
  for (const named of [
    ...generatedQueries(config, records.length),
    ...DOMAIN_QUERIES[domain],
  ]) {
    const query = parseListQuery(new URLSearchParams(named.url), config);
    assertFullyParsed(named, query);
    const pending = target.run(query);
    mock.timers.tick(LATENCY_MS);
    const result = await pending;
    cases.push({
      id: named.id,
      query: {
        search: query.search,
        filters: query.filters,
        sort: query.sort,
        page: query.page,
      },
      recordIds: result.records.map((record) => record.id),
      total: result.total,
      page: result.page,
    });
  }
  return {
    fixture: { domain, sourceCommit: PARITY_SOURCE_COMMIT, records, cases },
    coverage: {
      pageSize: config.pageSize,
      sortValues: config.sortValues,
      filterValues: config.filterValues,
      searchFields: target.searchFields,
    },
  };
}

/**
 * Runs every case against the remaining mock-backed query services. Date and
 * setTimeout are virtual from before the mocks load, so the relative
 * deployment times are exact: the 24-hour-old record is 250 ms past the cutoff
 * on every machine, and `ageMinutes` replaces the wall-clock `deployedAt`.
 */
export async function captureParity(): Promise<ParityCapture[]> {
  registerMockModuleHooks();
  mock.timers.enable({ apis: ["Date", "setTimeout"], now: MOCK_NOW });
  try {
    const issues = {
      ...(await import("../../src/features/issues-example/config.ts")),
      ...(await import("../../src/features/issues-example/mock-data.ts")),
      ...(await import("../../src/features/issues-example/query-service.ts")),
    };
    const deployments = {
      ...(await import("../../src/features/deployments-example/config.ts")),
      ...(await import("../../src/features/deployments-example/mock-data.ts")),
      ...(await import(
        "../../src/features/deployments-example/query-service.ts"
      )),
    };
    const packages = {
      ...(await import("../../src/features/packages-example/config.ts")),
      ...(await import("../../src/features/packages-example/mock-data.ts")),
      ...(await import("../../src/features/packages-example/query-service.ts")),
    };

    return [
      await capture({
        domain: "issues",
        config: issues.ISSUE_LIST_QUERY_CONFIG,
        records: issues.ISSUE_MOCK_RECORDS.map((r) => ({ ...r })),
        searchFields: ["title", "number"],
        run: (query) => issues.queryIssues(query, "default"),
      }),
      await capture({
        domain: "deployments",
        config: deployments.DEPLOYMENT_LIST_QUERY_CONFIG,
        records: deployments.DEPLOYMENT_MOCK_RECORDS.map(
          ({ deployedAt, ...record }) => ({
            ...record,
            ageMinutes: (MOCK_NOW - Date.parse(deployedAt)) / MINUTE_MS,
          }),
        ),
        searchFields: ["branch", "commitMessage"],
        run: (query) => deployments.queryDeployments(query, "default"),
      }),
      await capture({
        domain: "packages",
        config: packages.PACKAGE_LIST_QUERY_CONFIG,
        records: packages.PACKAGE_MOCK_RECORDS.map((r) => ({ ...r })),
        searchFields: ["name", "description"],
        run: (query) => packages.queryPackages(query, "default"),
      }),
    ];
  } finally {
    mock.timers.reset();
  }
}

export function parityPath(domain: string): string {
  return `contract/parity/${domain}.json`;
}

export function serializeFixture(fixture: ParityFixture): string {
  return `${JSON.stringify(fixture, null, 2)}\n`;
}

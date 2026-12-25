export interface ParityQuery {
  readonly search: string;
  readonly filters: Readonly<Record<string, readonly string[]>>;
  readonly sort: string;
  readonly page: number;
}

export interface ParityCase {
  readonly id: string;
  readonly query: ParityQuery;
  readonly recordIds: readonly string[];
  readonly total: number;
  readonly page: number;
}

export type ParityRecord = Readonly<Record<string, unknown>> & {
  readonly id: string;
};

export interface ParityFixture {
  readonly domain: string;
  readonly sourceCommit: string;
  readonly records: readonly ParityRecord[];
  readonly cases: readonly ParityCase[];
}

/** What a domain's capture must cover (TEST-03). */
export interface ParityCoverage {
  readonly pageSize: number;
  readonly sortValues: readonly string[];
  readonly filterValues: Readonly<Record<string, readonly string[]>>;
  /** Fields the search box matches, as in SQL-05. */
  readonly searchFields: readonly string[];
}

export const PARITY_SOURCE_COMMIT = "deb9724ae99332fef1cc8e32fa9ad3daac410de8";

const FIXTURE_FIELDS = ["domain", "sourceCommit", "records", "cases"];
const CASE_FIELDS = ["id", "query", "recordIds", "total", "page"];
const QUERY_FIELDS = ["search", "filters", "sort", "page"];

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactly(value: unknown, fields: readonly string[]): boolean {
  return (
    isObject(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field))
  );
}

function isStringArray(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === "string")
  );
}

function isParityRecord(value: unknown): value is ParityRecord {
  return isObject(value) && typeof value.id === "string";
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 1;
}

function isParityQuery(value: unknown): value is ParityQuery {
  return (
    isObject(value) &&
    hasExactly(value, QUERY_FIELDS) &&
    typeof value.search === "string" &&
    isObject(value.filters) &&
    Object.values(value.filters).every(isStringArray) &&
    typeof value.sort === "string" &&
    isPositiveInteger(value.page)
  );
}

function isParityCase(value: unknown): value is ParityCase {
  return (
    isObject(value) &&
    hasExactly(value, CASE_FIELDS) &&
    typeof value.id === "string" &&
    isParityQuery(value.query) &&
    isStringArray(value.recordIds) &&
    Number.isSafeInteger(value.total) &&
    isPositiveInteger(value.page)
  );
}

function isParityFixture(value: unknown): value is ParityFixture {
  return (
    isObject(value) &&
    hasExactly(value, FIXTURE_FIELDS) &&
    typeof value.domain === "string" &&
    typeof value.sourceCommit === "string" &&
    Array.isArray(value.records) &&
    value.records.every(isParityRecord) &&
    Array.isArray(value.cases) &&
    value.cases.every(isParityCase)
  );
}

export function parseParityFixture(value: unknown): ParityFixture {
  if (!isParityFixture(value)) throw new Error("malformed parity fixture");
  return value;
}

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

function caseProblems(
  entry: ParityCase,
  recordIds: ReadonlySet<string>,
  pageSize: number,
): string[] {
  const pageCount = Math.max(1, Math.ceil(entry.total / pageSize));
  const page = Math.min(entry.query.page, pageCount);
  const served = Math.min(pageSize, entry.total - (page - 1) * pageSize);
  return [
    ...(entry.page === page ? [] : ["page is not the clamped page"]),
    ...(entry.recordIds.length === served ? [] : ["wrong record count"]),
    ...(entry.recordIds.every((id) => recordIds.has(id))
      ? []
      : ["unknown record id"]),
    ...(duplicates(entry.recordIds).length === 0 ? [] : ["repeated record id"]),
  ].map((problem) => `case ${entry.id}: ${problem}`);
}

/** Internal consistency that needs no query service, so it outlives the mocks. */
export function parityFixtureProblems(
  fixture: ParityFixture,
  domain: string,
  pageSize: number,
): string[] {
  const ids = fixture.records.map((record) => record.id);
  return [
    ...(fixture.domain === domain ? [] : ["wrong domain"]),
    ...(fixture.sourceCommit === PARITY_SOURCE_COMMIT
      ? []
      : ["wrong sourceCommit"]),
    ...duplicates(ids).map((id) => `duplicate record ${id}`),
    ...duplicates(fixture.cases.map((entry) => entry.id)).map(
      (id) => `duplicate case ${id}`,
    ),
    ...fixture.cases.flatMap((entry) =>
      caseProblems(entry, new Set(ids), pageSize),
    ),
  ];
}

function activeFilters(query: ParityQuery): string[] {
  return Object.entries(query.filters).flatMap(([key, values]) =>
    values.map((value) => `${key}=${value}`),
  );
}

function fieldMatches(
  record: ParityRecord,
  field: string,
  term: string,
): boolean {
  return String(record[field]).toLowerCase().includes(term.toLowerCase());
}

/** True when the term finds records, and all of them through `field` alone. */
function matchesOnlyThrough(
  field: string,
  term: string,
  records: readonly ParityRecord[],
  searchFields: readonly string[],
): boolean {
  if (term === "") return false;
  const hits = records.filter((record) =>
    searchFields.some((name) => fieldMatches(record, name, term)),
  );
  return (
    hits.length > 0 &&
    hits.every((record) =>
      searchFields.every(
        (name) => fieldMatches(record, name, term) === (name === field),
      ),
    )
  );
}

/** TEST-03: names every mandatory case group that the capture misses. */
export function parityCoverageProblems(
  fixture: ParityFixture,
  coverage: ParityCoverage,
): string[] {
  const { cases, records } = fixture;
  const plain = cases.filter(
    ({ query }) => query.search === "" && activeFilters(query).length === 0,
  );
  const searches = cases.filter(
    ({ query }) => query.search !== "" && activeFilters(query).length === 0,
  );
  const terms = searches.map(({ query }) => query.search);
  const pageCount = Math.ceil(records.length / coverage.pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  const required: [string, boolean][] = [
    ...coverage.sortValues.flatMap((sort) =>
      pages.map((page): [string, boolean] => [
        `sort ${sort} page ${page}`,
        plain.some(({ query }) => query.sort === sort && query.page === page),
      ]),
    ),
    ...Object.entries(coverage.filterValues).flatMap(([key, values]) =>
      values.map((value): [string, boolean] => [
        `filter ${key}=${value}`,
        cases.some(
          ({ query }) =>
            query.search === "" &&
            activeFilters(query).join() === `${key}=${value}`,
        ),
      ]),
    ),
    ...coverage.searchFields.map((field): [string, boolean] => [
      `search only through ${field}`,
      terms.some((term) =>
        matchesOnlyThrough(field, term, records, coverage.searchFields),
      ),
    ]),
    ["search %", terms.includes("%")],
    ["search _", terms.includes("_")],
    [
      "mixed-case search with results",
      searches.some(
        ({ query: { search }, total }) =>
          /[a-z]/.test(search) && /[A-Z]/.test(search) && total > 0,
      ),
    ],
    [
      "combined filters with results",
      cases.some(
        ({ query, total }) =>
          Object.values(query.filters).filter((values) => values.length > 0)
            .length > 1 && total > 0,
      ),
    ],
    ["empty result", cases.some(({ total }) => total === 0)],
    [
      "page overflow",
      cases.some(({ query, page, total }) => total > 0 && query.page > page),
    ],
    [
      "page overflow on an empty result",
      cases.some(({ query, total }) => total === 0 && query.page > 1),
    ],
  ];
  return required
    .filter(([, covered]) => !covered)
    .map(([name]) => `missing case: ${name}`);
}

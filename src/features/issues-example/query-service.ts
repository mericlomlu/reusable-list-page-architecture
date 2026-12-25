import "server-only";
import {
  fetchIssuesPage,
  type IssuesPageQuery,
} from "../../lib/server/backend-client.ts";
import { boundPage, cannotMatch } from "../../lib/server/query-bounds.ts";
import { type DemoState, simulateLatency } from "../list-page/demo-state.ts";
import type { PaginatedResult } from "../list-page/paginate.ts";
import type { ParsedListQuery } from "../list-page/types.ts";
import { toIssueRecord } from "./backend-mapping.ts";
import { ISSUE_LIST_QUERY_CONFIG } from "./config.ts";
import type {
  IssueFilterKey,
  IssueLabel,
  IssuePriority,
  IssueRecord,
  IssueSortKey,
  IssueStatus,
} from "./types.ts";

export type IssuesQueryResult = PaginatedResult<IssueRecord>;

type IssuesQuery = ParsedListQuery<IssueSortKey, IssueFilterKey>;
type BackendAssignee = NonNullable<IssuesPageQuery["assignee"]>;

const LOADING_DEMO_LATENCY_MS = 1600;

const EMPTY_RESULT: IssuesQueryResult = { records: [], total: 0, page: 1 };

/** Replaceable in unit tests; `queryIssues` uses the real ones. */
export interface IssuesQueryDependencies {
  readonly fetchPage: typeof fetchIssuesPage<IssueRecord>;
  readonly wait: (ms: number) => Promise<void>;
}

const DEPENDENCIES: IssuesQueryDependencies = {
  fetchPage: fetchIssuesPage,
  wait: simulateLatency,
};

/** `parseListQuery` keeps allowed filter values only, hence the assertions. */
function toBackendQuery(query: IssuesQuery, search: string): IssuesPageQuery {
  const [status] = query.filters.status as readonly IssueStatus[];
  const [priority] = query.filters.priority as readonly IssuePriority[];
  const [label] = query.filters.label as readonly IssueLabel[];
  const [assignee] = query.filters.assignee as readonly BackendAssignee[];
  return {
    ...(search === "" ? {} : { search }),
    ...(status === undefined ? {} : { status }),
    ...(priority === undefined ? {} : { priority }),
    ...(label === undefined ? {} : { label }),
    ...(assignee === undefined ? {} : { assignee }),
    sort: query.sort,
    page: boundPage(query.page),
    pageSize: ISSUE_LIST_QUERY_CONFIG.pageSize,
  };
}

export async function queryIssuesWith(
  { fetchPage, wait }: IssuesQueryDependencies,
  query: IssuesQuery,
  demoState: DemoState,
): Promise<IssuesQueryResult> {
  if (demoState === "error") throw new Error("Failed to load issues.");
  if (demoState === "empty") return EMPTY_RESULT;
  if (demoState === "loading") await wait(LOADING_DEMO_LATENCY_MS);

  const search = query.search.trim();
  if (cannotMatch(search)) return EMPTY_RESULT;

  return fetchPage(toBackendQuery(query, search), toIssueRecord);
}

/**
 * The Issues BFF seam (ARCH-04): turns an already-parsed list query into one
 * backend request. Shared by the `/api/issues` Route Handler and the
 * `/examples/issues` Server Component, so the page never fetches its own API
 * route. A backend failure is thrown, never replaced (API-07); the demo states
 * are handled here and never reach the backend.
 */
export function queryIssues(
  query: IssuesQuery,
  demoState: DemoState,
): Promise<IssuesQueryResult> {
  return queryIssuesWith(DEPENDENCIES, query, demoState);
}

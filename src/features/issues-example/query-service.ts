import { ISSUE_LIST_QUERY_CONFIG } from "@/features/issues-example/config";
import type {
  IssueFilterKey,
  IssueRecord,
  IssueSortKey,
} from "@/features/issues-example/types";
import type { DemoState } from "@/features/list-page/demo-state";
import type {
  PaginatedResult,
  ParsedListQuery,
} from "@/features/list-page/types";
import { queryBackendList } from "@/lib/backend/client";

export type IssuesQueryResult = PaginatedResult<IssueRecord>;

/**
 * Loads one page of issues for an already-parsed list query. Shared by the
 * `/api/issues` Route Handler and the `/examples/issues` Server Component so
 * both call the same function instead of the page fetching its own API route.
 */
export function queryIssues(
  query: ParsedListQuery<IssueSortKey, IssueFilterKey>,
  demoState: DemoState,
): Promise<IssuesQueryResult> {
  return queryBackendList(
    "issues",
    query,
    ISSUE_LIST_QUERY_CONFIG.pageSize,
    demoState,
  );
}

import { COMPONENT_LIST_QUERY_CONFIG } from "@/features/components-example/config";
import type {
  ComponentFilterKey,
  ComponentRecord,
  ComponentSortKey,
} from "@/features/components-example/types";
import type { DemoState } from "@/features/list-page/demo-state";
import type {
  PaginatedResult,
  ParsedListQuery,
} from "@/features/list-page/types";
import { queryBackendList } from "@/lib/backend/client";

export type ComponentsQueryResult = PaginatedResult<ComponentRecord>;

/**
 * Loads one page of components for an already-parsed list query. Shared by the
 * `/api/components` Route Handler and the `/examples/components` Server Component so
 * both call the same function instead of the page fetching its own API route.
 */
export function queryComponents(
  query: ParsedListQuery<ComponentSortKey, ComponentFilterKey>,
  demoState: DemoState,
): Promise<ComponentsQueryResult> {
  return queryBackendList(
    "components",
    query,
    COMPONENT_LIST_QUERY_CONFIG.pageSize,
    demoState,
  );
}

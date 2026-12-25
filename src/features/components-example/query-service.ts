import "server-only";
import {
  type ComponentsPageQuery,
  fetchComponentsPage,
} from "../../lib/server/backend-client.ts";
import { boundPage, cannotMatch } from "../../lib/server/query-bounds.ts";
import { type DemoState, simulateLatency } from "../list-page/demo-state.ts";
import type { PaginatedResult } from "../list-page/paginate.ts";
import type { ParsedListQuery } from "../list-page/types.ts";
import { toComponentRecord } from "./backend-mapping.ts";
import { COMPONENT_LIST_QUERY_CONFIG } from "./config.ts";
import type {
  ComponentCategory,
  ComponentFilterKey,
  ComponentFramework,
  ComponentRecord,
  ComponentSortKey,
  ComponentStatus,
} from "./types.ts";

export type ComponentsQueryResult = PaginatedResult<ComponentRecord>;

type ComponentsQuery = ParsedListQuery<ComponentSortKey, ComponentFilterKey>;

const LOADING_DEMO_LATENCY_MS = 1600;
/** The backend's own limit (API-05); beyond it the answer is 400. */
const MAX_FRAMEWORKS = 20;

const EMPTY_RESULT: ComponentsQueryResult = { records: [], total: 0, page: 1 };

/** Replaceable in unit tests; `queryComponents` uses the real ones. */
export interface ComponentsQueryDependencies {
  readonly fetchPage: typeof fetchComponentsPage<ComponentRecord>;
  readonly wait: (ms: number) => Promise<void>;
}

const DEPENDENCIES: ComponentsQueryDependencies = {
  fetchPage: fetchComponentsPage,
  wait: simulateLatency,
};

/** `parseListQuery` keeps allowed filter values only, hence the assertions. */
function toBackendQuery(
  query: ComponentsQuery,
  search: string,
): ComponentsPageQuery {
  const [category] = query.filters.category as readonly ComponentCategory[];
  const [status] = query.filters.status as readonly ComponentStatus[];
  const framework = [
    ...new Set(query.filters.framework as readonly ComponentFramework[]),
  ].slice(0, MAX_FRAMEWORKS);
  return {
    ...(search === "" ? {} : { search }),
    ...(category === undefined ? {} : { category }),
    ...(framework.length === 0 ? {} : { framework }),
    ...(status === undefined ? {} : { status }),
    sort: query.sort,
    page: boundPage(query.page),
    pageSize: COMPONENT_LIST_QUERY_CONFIG.pageSize,
  };
}

export async function queryComponentsWith(
  { fetchPage, wait }: ComponentsQueryDependencies,
  query: ComponentsQuery,
  demoState: DemoState,
): Promise<ComponentsQueryResult> {
  if (demoState === "error") throw new Error("Failed to load components.");
  if (demoState === "empty") return EMPTY_RESULT;
  if (demoState === "loading") await wait(LOADING_DEMO_LATENCY_MS);

  const search = query.search.trim();
  if (cannotMatch(search)) return EMPTY_RESULT;

  return fetchPage(toBackendQuery(query, search), toComponentRecord);
}

/**
 * The Components BFF seam (ARCH-04): turns an already-parsed list query into
 * one backend request. Shared by the `/api/components` Route Handler and the
 * `/examples/components` Server Component, so the page never fetches its own
 * API route. A backend failure is thrown, never replaced (API-07); the demo
 * states are handled here and never reach the backend.
 */
export function queryComponents(
  query: ComponentsQuery,
  demoState: DemoState,
): Promise<ComponentsQueryResult> {
  return queryComponentsWith(DEPENDENCIES, query, demoState);
}

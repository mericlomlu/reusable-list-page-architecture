import "server-only";

import {
  type DemoState,
  simulateLatency,
} from "@/features/list-page/demo-state";
import type {
  PaginatedResult,
  ParsedListQuery,
} from "@/features/list-page/types";
import { fetchListPage } from "@/lib/backend/fetch-list";
import type { components, paths } from "@/lib/backend/schema";

export type BackendSchemas = components["schemas"];

type ListName = keyof paths extends `/api/v1/${infer TName}` ? TName : never;

export type ListParams<TName extends ListName> = NonNullable<
  paths[`/api/v1/${TName}`]["get"]["parameters"]["query"]
>;

type ListRecord<TName extends ListName> =
  paths[`/api/v1/${TName}`]["get"]["responses"][200]["content"]["application/json"]["records"][number];

const LOADING_DEMO_LATENCY_MS = 1600;
const MAX_REQUESTED_PAGE = 1_000_000;

/**
 * Loads one page of a list from the backend. Filter keys are sent under the
 * same names the URL uses, so the parsed query maps straight onto the API.
 * Any failure throws a generic message (the API routes echo it to clients);
 * the reason stays in `cause` for the server log. There is no fallback data.
 */
export async function queryBackendList<
  TName extends ListName,
  TSortKey extends NonNullable<ListParams<TName>["sort"]>,
  TFilterKey extends keyof ListParams<TName> & string,
>(
  name: TName,
  query: ParsedListQuery<TSortKey, TFilterKey>,
  pageSize: number,
  demoState: DemoState,
): Promise<PaginatedResult<ListRecord<TName>>> {
  if (demoState === "loading") {
    await simulateLatency(LOADING_DEMO_LATENCY_MS);
  }
  if (demoState === "error") {
    throw new Error(`Failed to load ${name}.`);
  }
  if (demoState === "empty") {
    return { records: [], total: 0, page: query.page };
  }

  const params = new URLSearchParams({
    search: query.search,
    sort: query.sort,
    page: String(Math.min(query.page, MAX_REQUESTED_PAGE)),
    pageSize: String(pageSize),
  });
  for (const [key, values] of Object.entries<readonly string[]>(
    query.filters,
  )) {
    for (const value of values) params.append(key, value);
  }

  const page = await fetchListPage(name, params);
  return page as PaginatedResult<ListRecord<TName>>;
}

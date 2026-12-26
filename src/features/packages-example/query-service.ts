import type { DemoState } from "@/features/list-page/demo-state";
import type {
  PaginatedResult,
  ParsedListQuery,
} from "@/features/list-page/types";
import { PACKAGE_LIST_QUERY_CONFIG } from "@/features/packages-example/config";
import type {
  PackageFilterKey,
  PackageRecord,
  PackageSortKey,
} from "@/features/packages-example/types";
import { queryBackendList } from "@/lib/backend/client";

export type PackagesQueryResult = PaginatedResult<PackageRecord>;

/**
 * Loads one page of packages for an already-parsed list query. Shared by the
 * `/api/packages` Route Handler and the `/examples/packages` Server Component so
 * both call the same function instead of the page fetching its own API route.
 */
export function queryPackages(
  query: ParsedListQuery<PackageSortKey, PackageFilterKey>,
  demoState: DemoState,
): Promise<PackagesQueryResult> {
  return queryBackendList(
    "packages",
    query,
    PACKAGE_LIST_QUERY_CONFIG.pageSize,
    demoState,
  );
}

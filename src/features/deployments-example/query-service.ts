import { DEPLOYMENT_LIST_QUERY_CONFIG } from "@/features/deployments-example/config";
import type {
  DeploymentFilterKey,
  DeploymentRecord,
  DeploymentSortKey,
} from "@/features/deployments-example/types";
import type { DemoState } from "@/features/list-page/demo-state";
import type {
  PaginatedResult,
  ParsedListQuery,
} from "@/features/list-page/types";
import { queryBackendList } from "@/lib/backend/client";

export type DeploymentsQueryResult = PaginatedResult<DeploymentRecord>;

/**
 * Loads one page of deployments for an already-parsed list query. Shared by the
 * `/api/deployments` Route Handler and the `/examples/deployments` Server Component so
 * both call the same function instead of the page fetching its own API route.
 */
export function queryDeployments(
  query: ParsedListQuery<DeploymentSortKey, DeploymentFilterKey>,
  demoState: DemoState,
): Promise<DeploymentsQueryResult> {
  return queryBackendList(
    "deployments",
    query,
    DEPLOYMENT_LIST_QUERY_CONFIG.pageSize,
    demoState,
  );
}

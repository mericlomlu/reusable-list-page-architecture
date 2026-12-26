import type { BackendSchemas } from "@/lib/backend/client";

/** `deployedAt` is an ISO datetime: deployments need minute/hour precision. */
export type DeploymentRecord = Readonly<BackendSchemas["DeploymentRecord"]>;

export type DeploymentStatus = DeploymentRecord["status"];

export type DeploymentEnvironment = DeploymentRecord["environment"];

export type DeploymentDateRange = "24h" | "7d" | "30d";

export type DeploymentSortKey = "newest" | "oldest";

export type DeploymentFilterKey =
  | "status"
  | "environment"
  | "branch"
  | "dateRange";

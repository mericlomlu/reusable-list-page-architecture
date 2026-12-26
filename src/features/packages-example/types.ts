import type { BackendSchemas } from "@/lib/backend/client";

/** `latestVersion` is present only when it is ahead of `version`. */
export type PackageRecord = Readonly<BackendSchemas["PackageRecord"]>;

export type PackageDependencyType = PackageRecord["dependencyType"];

export type PackageUpdateStatus = PackageRecord["updateStatus"];

export type PackageSortKey = "version" | "name" | "updateStatus";

export type PackageFilterKey = "dependencyType" | "updateStatus";

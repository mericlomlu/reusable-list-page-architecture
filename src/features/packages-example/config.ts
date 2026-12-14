import type {
  ListQueryConfig,
  ListRowLayout,
} from "@/features/list-page/types";
import type {
  PackageDependencyType,
  PackageFilterKey,
  PackageSortKey,
  PackageUpdateStatus,
} from "@/features/packages-example/types";

export const PACKAGE_PAGE_SIZE = 8;

export const PACKAGE_LIST_ROW_LAYOUT: ListRowLayout = {
  areas: ["package version dependency status"],
  columns: "minmax(0,1fr) 90px 130px 150px",
  compactAreas: ["package version", "dependency status"],
  compactColumns: "minmax(0,1fr) auto",
};

/**
 * Filter/sort values, kept separate from their display labels: labels are
 * locale-dependent and resolved at render time via the "packagesExample"
 * message namespace, while these value lists stay stable for query-string
 * matching and `ListQueryConfig`.
 */
export const DEPENDENCY_TYPE_VALUES: readonly PackageDependencyType[] = [
  "dependency",
  "devDependency",
];

export const UPDATE_STATUS_VALUES: readonly PackageUpdateStatus[] = [
  "up-to-date",
  "minor-update",
  "outdated",
];

export const SORT_VALUES: readonly PackageSortKey[] = [
  "version",
  "name",
  "updateStatus",
];

export const PACKAGE_LIST_QUERY_CONFIG: ListQueryConfig<
  PackageSortKey,
  PackageFilterKey
> = {
  defaultSort: "version",
  sortValues: SORT_VALUES,
  defaultView: "list",
  filterKeys: ["dependencyType", "updateStatus"],
  filterValues: {
    dependencyType: DEPENDENCY_TYPE_VALUES,
    updateStatus: UPDATE_STATUS_VALUES,
  },
  singleValueFilterKeys: ["dependencyType", "updateStatus"],
  pageSize: PACKAGE_PAGE_SIZE,
};

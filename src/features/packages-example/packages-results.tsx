import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { ActiveFilters } from "@/features/list-page/active-filters";
import { buildFilterLinks } from "@/features/list-page/filter-links";
import { ListEmptyState } from "@/features/list-page/list-states";
import { ResultsView } from "@/features/list-page/results-view";
import type { ParsedListQuery } from "@/features/list-page/types";
import { PACKAGE_LIST_QUERY_CONFIG } from "@/features/packages-example/config";
import { PackageGridCard } from "@/features/packages-example/package-grid-card";
import { PackageListRow } from "@/features/packages-example/package-list-row";
import type {
  PackageFilterKey,
  PackageRecord,
  PackageSortKey,
} from "@/features/packages-example/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const PACKAGES_PATH = "/examples/packages";

interface PackagesResultsProps {
  records: readonly PackageRecord[];
  query: ParsedListQuery<PackageSortKey, PackageFilterKey>;
}

export function PackagesResults({ records, query }: PackagesResultsProps) {
  const t = useTranslations("packagesExample");
  const { pills, clearFiltersHref, resetAllHref, isFiltered } =
    buildFilterLinks({
      path: PACKAGES_PATH,
      query,
      config: PACKAGE_LIST_QUERY_CONFIG,
      resolveLabel: (key, value) => t(`filters.${key}.${value}`),
    });

  return (
    <>
      <ActiveFilters pills={pills} clearHref={clearFiltersHref} />
      {records.length === 0 ? (
        <ListEmptyState
          title={
            isFiltered
              ? t("results.emptyFiltered.title")
              : t("results.emptyDefault.title")
          }
          description={
            isFiltered
              ? t("results.emptyFiltered.description")
              : t("results.emptyDefault.description")
          }
          action={
            isFiltered ? (
              <Link
                href={resetAllHref}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                {t("results.clearAllFilters")}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ResultsView
          view={query.view}
          items={records}
          getItemKey={(record) => record.id}
          renderListItem={(record) => <PackageListRow record={record} />}
          renderGridItem={(record) => <PackageGridCard record={record} />}
          listAriaLabel={t("results.listAriaLabel")}
        />
      )}
    </>
  );
}

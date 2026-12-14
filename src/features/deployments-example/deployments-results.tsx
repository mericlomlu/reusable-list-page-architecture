import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { DEPLOYMENT_LIST_QUERY_CONFIG } from "@/features/deployments-example/config";
import { DeploymentGridCard } from "@/features/deployments-example/deployment-grid-card";
import { DeploymentListRow } from "@/features/deployments-example/deployment-list-row";
import type {
  DeploymentFilterKey,
  DeploymentRecord,
  DeploymentSortKey,
} from "@/features/deployments-example/types";
import { ActiveFilters } from "@/features/list-page/active-filters";
import { buildFilterLinks } from "@/features/list-page/filter-links";
import { ListEmptyState } from "@/features/list-page/list-states";
import { ResultsView } from "@/features/list-page/results-view";
import type { ParsedListQuery } from "@/features/list-page/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const DEPLOYMENTS_PATH = "/examples/deployments";

interface DeploymentsResultsProps {
  records: readonly DeploymentRecord[];
  query: ParsedListQuery<DeploymentSortKey, DeploymentFilterKey>;
}

export function DeploymentsResults({
  records,
  query,
}: DeploymentsResultsProps) {
  const t = useTranslations("deploymentsExample");

  function resolveFilterLabel(key: DeploymentFilterKey, value: string): string {
    // Branch names are technical identifiers, shown untranslated.
    return key === "branch" ? value : t(`filters.${key}.${value}`);
  }

  const { pills, clearFiltersHref, resetAllHref, isFiltered } =
    buildFilterLinks({
      path: DEPLOYMENTS_PATH,
      query,
      config: DEPLOYMENT_LIST_QUERY_CONFIG,
      resolveLabel: resolveFilterLabel,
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
          renderListItem={(record) => <DeploymentListRow record={record} />}
          renderGridItem={(record) => <DeploymentGridCard record={record} />}
          listAriaLabel={t("results.listAriaLabel")}
        />
      )}
    </>
  );
}

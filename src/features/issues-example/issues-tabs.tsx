import { useTranslations } from "next-intl";
import { ISSUE_LIST_QUERY_CONFIG } from "@/features/issues-example/config";
import type {
  IssueFilterKey,
  IssueSortKey,
} from "@/features/issues-example/types";
import { buildTabLinks } from "@/features/list-page/filter-links";
import { ListTabs } from "@/features/list-page/list-tabs";
import type { ParsedListQuery } from "@/features/list-page/types";

export const ISSUES_PATH = "/examples/issues";

/** Issue status is presented as tabs rather than a toolbar dropdown. */
export const ISSUE_TAB_FILTER_KEY: IssueFilterKey = "status";

interface IssuesTabsProps {
  query: ParsedListQuery<IssueSortKey, IssueFilterKey>;
}

export function IssuesTabs({ query }: IssuesTabsProps) {
  const t = useTranslations("issuesExample");

  return (
    <ListTabs
      ariaLabel={t("tabs.ariaLabel")}
      tabs={buildTabLinks({
        path: ISSUES_PATH,
        query,
        config: ISSUE_LIST_QUERY_CONFIG,
        filterKey: ISSUE_TAB_FILTER_KEY,
        allLabel: t("tabs.all"),
        resolveLabel: (value) => t(`filters.status.${value}`),
      })}
    />
  );
}

/** Same footprint as {@link IssuesTabs}, for loading and error shells. */
export function IssuesTabsPlaceholder() {
  return <div aria-hidden="true" className="h-9 border-b border-border" />;
}

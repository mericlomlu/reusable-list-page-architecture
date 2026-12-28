import { useTranslations } from "next-intl";
import {
  ISSUE_LIST_SKELETON_COLUMN_COUNT,
  ISSUE_LIST_SKELETON_GRID_COLUMNS,
} from "@/features/issues-example/config";
import { IssuesTabsPlaceholder } from "@/features/issues-example/issues-tabs";
import { ListPageLoading } from "@/features/list-page/list-page-loading";

export default function IssuesLoading() {
  const tMeta = useTranslations("metadata.issuesPage");
  const t = useTranslations("issuesExample");

  return (
    <ListPageLoading
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      tabs={<IssuesTabsPlaceholder />}
      label={t("loadingLabel")}
      skeleton={{
        gridTemplateColumns: ISSUE_LIST_SKELETON_GRID_COLUMNS,
        columnCount: ISSUE_LIST_SKELETON_COLUMN_COUNT,
      }}
    />
  );
}

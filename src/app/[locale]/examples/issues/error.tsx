"use client";

import { useTranslations } from "next-intl";
import { IssuesTabsPlaceholder } from "@/features/issues-example/issues-tabs";
import {
  type ErrorBoundaryProps,
  ListPageError,
} from "@/features/list-page/list-page-error";

export default function IssuesError({ reset, retry }: ErrorBoundaryProps) {
  const tMeta = useTranslations("metadata.issuesPage");
  const t = useTranslations("issuesExample");

  return (
    <ListPageError
      reset={reset}
      retry={retry}
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      tabs={<IssuesTabsPlaceholder />}
      errorTitle={t("error.title")}
      errorDescription={t("error.description")}
      retryLabel={t("error.retry")}
    />
  );
}

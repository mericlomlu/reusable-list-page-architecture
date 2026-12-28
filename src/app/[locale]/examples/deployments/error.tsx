"use client";

import { useTranslations } from "next-intl";
import {
  type ErrorBoundaryProps,
  ListPageError,
} from "@/features/list-page/list-page-error";

export default function DeploymentsError({ reset, retry }: ErrorBoundaryProps) {
  const tMeta = useTranslations("metadata.deploymentsPage");
  const t = useTranslations("deploymentsExample");

  return (
    <ListPageError
      reset={reset}
      retry={retry}
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      errorTitle={t("error.title")}
      errorDescription={t("error.description")}
      retryLabel={t("error.retry")}
    />
  );
}

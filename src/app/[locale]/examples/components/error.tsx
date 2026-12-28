"use client";

import { useTranslations } from "next-intl";
import {
  type ErrorBoundaryProps,
  ListPageError,
} from "@/features/list-page/list-page-error";

export default function ComponentsError({ reset, retry }: ErrorBoundaryProps) {
  const tMeta = useTranslations("metadata.componentsPage");
  const t = useTranslations("componentsExample");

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

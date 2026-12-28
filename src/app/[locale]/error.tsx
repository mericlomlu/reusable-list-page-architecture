"use client";

import { useTranslations } from "next-intl";
import { RefreshIcon } from "@/components/icons/list-icons";
import { StatusPage } from "@/components/layout/status-page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function UnexpectedError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("errors.unexpected");

  return (
    <div role="alert">
      <StatusPage
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        code={
          error.digest ? t("reference", { digest: error.digest }) : undefined
        }
        actions={
          <>
            <Button onClick={() => retry()}>
              <RefreshIcon aria-hidden="true" />
              {t("retry")}
            </Button>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {t("home")}
            </Link>
          </>
        }
      />
    </div>
  );
}

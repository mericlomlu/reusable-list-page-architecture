"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { ErrorTrace } from "@/features/full-page-states/error-trace";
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
    <ErrorTrace
      error={error}
      retry={retry}
      homeLink={
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("home")}
        </Link>
      }
    />
  );
}

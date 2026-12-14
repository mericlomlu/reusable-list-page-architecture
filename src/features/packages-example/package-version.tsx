import { useTranslations } from "next-intl";
import type { PackageRecord } from "@/features/packages-example/types";
import { cn } from "@/lib/utils";

/** "1.7.0 → 2.0.0": the installed version, then the latest when it is ahead. */
export function PackageVersion({
  record,
  className,
}: {
  record: PackageRecord;
  className?: string;
}) {
  const t = useTranslations("packagesExample.card");

  return (
    <span
      className={cn(
        "font-mono text-meta whitespace-nowrap text-foreground tabular-nums",
        className,
      )}
    >
      <span className="sr-only">{t("versionSrOnly")} </span>
      {record.version}
      {record.latestVersion ? (
        <span className="text-muted-foreground">
          <span aria-hidden="true"> → </span>
          <span className="sr-only">, {t("latestVersionSrOnly")} </span>
          {record.latestVersion}
        </span>
      ) : null}
    </span>
  );
}

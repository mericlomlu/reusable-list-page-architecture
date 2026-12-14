import { useTranslations } from "next-intl";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
} from "@/features/list-page/results-view";
import { PACKAGE_LIST_ROW_LAYOUT } from "@/features/packages-example/config";
import { PackageStatusDot } from "@/features/packages-example/package-status-dot";
import type { PackageRecord } from "@/features/packages-example/types";

export function PackageListRow({ record }: { record: PackageRecord }) {
  const t = useTranslations("packagesExample.card");
  return (
    <li
      className={LIST_ROW_CLASS_NAME}
      style={listRowStyle(PACKAGE_LIST_ROW_LAYOUT)}
    >
      <div className="min-w-0 [grid-area:package]">
        <p className="truncate font-mono text-record-title font-bold text-foreground">
          {record.name}
        </p>
        <p className="mt-0.5 truncate text-body-sm text-muted-foreground">
          {record.description}
        </p>
      </div>
      <p className="self-start font-mono text-meta text-muted-foreground [grid-area:version] @3xl:self-center">
        <span className="sr-only">{t("versionSrOnly")} </span>
        {record.version}
      </p>
      <p className="text-body-sm text-muted-foreground [grid-area:dependency]">
        {t(`dependencyType.${record.dependencyType}`)}
      </p>
      <span className="[grid-area:status]">
        <PackageStatusDot status={record.updateStatus} />
      </span>
    </li>
  );
}

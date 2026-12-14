import { useTranslations } from "next-intl";
import { PackagesIcon } from "@/components/icons/nav-icons";
import { Tag } from "@/components/ui/tag";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
  RECORD_ROW_LAYOUT,
  ROW_CELL,
} from "@/features/list-page/results-view";
import { PackageStatusDot } from "@/features/packages-example/package-status-dot";
import { PackageVersion } from "@/features/packages-example/package-version";
import type { PackageRecord } from "@/features/packages-example/types";

export function PackageListRow({ record }: { record: PackageRecord }) {
  const t = useTranslations("packagesExample.card");

  return (
    <li className={LIST_ROW_CLASS_NAME} style={listRowStyle(RECORD_ROW_LAYOUT)}>
      <span className={`${ROW_CELL.leading} text-muted-foreground`}>
        <PackagesIcon className="size-4" />
      </span>
      <p
        className={`${ROW_CELL.title} truncate font-mono text-record-title text-foreground`}
      >
        {record.name}
      </p>
      <div className={ROW_CELL.meta}>
        <span className="hidden min-w-0 truncate text-caption @2xl:inline">
          {record.description}
        </span>
        <Tag title={t(`dependencyType.${record.dependencyType}`)}>
          {record.dependencyType}
        </Tag>
        <PackageVersion record={record} className="@2xl:hidden" />
      </div>
      <div className={ROW_CELL.trailing}>
        <PackageVersion record={record} className="hidden @2xl:inline" />
        <PackageStatusDot
          status={record.updateStatus}
          className="@2xl:min-w-28"
          labelClassName="sr-only @2xl:not-sr-only"
        />
      </div>
    </li>
  );
}

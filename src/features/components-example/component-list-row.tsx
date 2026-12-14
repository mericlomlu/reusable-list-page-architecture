import { useLocale, useTranslations } from "next-intl";
import { COMPONENT_LIST_ROW_LAYOUT } from "@/features/components-example/config";
import { StatusDot } from "@/features/components-example/status-dot";
import type { ComponentRecord } from "@/features/components-example/types";
import { formatRelativeTime } from "@/features/list-page/format-relative-time";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
} from "@/features/list-page/results-view";

export function ComponentListRow({ record }: { record: ComponentRecord }) {
  const locale = useLocale();
  const t = useTranslations("componentsExample");
  return (
    <li
      className={LIST_ROW_CLASS_NAME}
      style={listRowStyle(COMPONENT_LIST_ROW_LAYOUT)}
    >
      <p className="min-w-0 text-record-title font-bold text-foreground [grid-area:name]">
        {record.name}
      </p>
      <p className="line-clamp-2 text-body-sm text-muted-foreground [grid-area:description] @3xl:line-clamp-1">
        {record.description}
      </p>
      <span className="[grid-area:status]">
        <StatusDot status={record.status} />
      </span>
      <p className="font-mono text-xs text-muted-foreground [grid-area:framework]">
        <span className="sr-only">{t("card.frameworkSrOnly")} </span>
        {t(`filters.framework.${record.framework}`)}
      </p>
      <p className="font-mono text-xs text-muted-foreground [grid-area:updated]">
        <span className="sr-only">{t("card.updatedSrOnly")} </span>
        {formatRelativeTime(record.updatedAt, locale)}
      </p>
    </li>
  );
}

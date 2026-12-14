import { useLocale, useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import { StatusDot } from "@/features/components-example/status-dot";
import type { ComponentRecord } from "@/features/components-example/types";
import {
  formatFullDate,
  formatShortDate,
} from "@/features/list-page/format-date";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
  RECORD_ROW_LAYOUT,
  ROW_CELL,
} from "@/features/list-page/results-view";

export function ComponentListRow({ record }: { record: ComponentRecord }) {
  const locale = useLocale();
  const t = useTranslations("componentsExample.card");

  return (
    <li className={LIST_ROW_CLASS_NAME} style={listRowStyle(RECORD_ROW_LAYOUT)}>
      <span className={ROW_CELL.leading}>
        <StatusDot status={record.status} compact />
      </span>
      <p
        className={`${ROW_CELL.title} truncate text-record-title text-foreground`}
      >
        {record.name}
      </p>
      <div className={ROW_CELL.meta}>
        <span className="truncate font-mono text-meta">
          {record.category}/{record.id}
        </span>
        <span className="hidden gap-1.5 @xl:inline-flex">
          <Tag>
            <span className="sr-only">{t("frameworkSrOnly")} </span>
            {record.framework}
          </Tag>
          <Tag>
            <span className="sr-only">{t("categorySrOnly")} </span>
            {record.category}
          </Tag>
        </span>
      </div>
      <div className={ROW_CELL.trailing}>
        {/* The leading glyph already names the status for screen readers. */}
        <span aria-hidden="true" className="hidden @xl:inline-flex">
          <StatusDot status={record.status} />
        </span>
        <time
          dateTime={record.updatedAt}
          title={formatFullDate(record.updatedAt, locale)}
          className="font-mono text-meta whitespace-nowrap text-muted-foreground tabular-nums"
        >
          <span className="sr-only">{t("updatedSrOnly")} </span>
          {formatShortDate(record.updatedAt, locale)}
        </time>
      </div>
    </li>
  );
}

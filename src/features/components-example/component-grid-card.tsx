import { useLocale, useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import { StatusDot } from "@/features/components-example/status-dot";
import type { ComponentRecord } from "@/features/components-example/types";
import { formatShortDate } from "@/features/list-page/format-date";
import { GridCard } from "@/features/list-page/grid-card";
import { RecordTime } from "@/features/list-page/record-time";

export function ComponentGridCard({ record }: { record: ComponentRecord }) {
  const locale = useLocale();
  const t = useTranslations("componentsExample.card");

  return (
    <GridCard
      eyebrow={`${record.category}/${record.id}`}
      status={<StatusDot status={record.status} compact />}
      title={record.name}
      description={record.description}
      footer={
        <>
          <span className="flex min-w-0 flex-wrap gap-1.5">
            <Tag>
              <span className="sr-only">{t("frameworkSrOnly")} </span>
              {record.framework}
            </Tag>
            <Tag>
              <span className="sr-only">{t("categorySrOnly")} </span>
              {record.category}
            </Tag>
          </span>
          <RecordTime dateTime={record.updatedAt} label={t("updatedSrOnly")}>
            {formatShortDate(record.updatedAt, locale)}
          </RecordTime>
        </>
      }
    />
  );
}

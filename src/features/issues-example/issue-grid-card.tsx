"use client";

import { useLocale, useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Tag } from "@/components/ui/tag";
import { AssigneeAvatar } from "@/features/issues-example/assignee-avatar";
import { PriorityLabel } from "@/features/issues-example/priority-label";
import { StatusBadge } from "@/features/issues-example/status-badge";
import type { IssueRecord } from "@/features/issues-example/types";
import { formatFullDate } from "@/features/list-page/format-date";
import { formatRelativeTime } from "@/features/list-page/format-relative-time";
import { GridCard } from "@/features/list-page/grid-card";

interface IssueGridCardProps {
  record: IssueRecord;
  now: Date;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function IssueGridCard({
  record,
  now,
  selected,
  onToggle,
  disabled = false,
}: IssueGridCardProps) {
  const locale = useLocale();
  const t = useTranslations("issuesExample");

  return (
    <GridCard
      selected={selected}
      eyebrow={`#${record.number}`}
      status={
        <Checkbox
          checked={selected}
          onCheckedChange={onToggle}
          disabled={disabled}
          aria-label={t("card.selectIssue", {
            number: record.number,
            title: record.title,
          })}
        />
      }
      title={record.title}
      footer={
        <>
          <span className="flex min-w-0 items-center gap-2">
            <Tag>{record.label}</Tag>
            <AssigneeAvatar assignee={record.assignee} size="sm" />
          </span>
          <time
            dateTime={record.updatedAt}
            title={formatFullDate(record.updatedAt, locale)}
            className="font-mono text-meta whitespace-nowrap text-muted-foreground tabular-nums"
          >
            <span className="sr-only">{t("card.updatedSrOnly")} </span>
            {formatRelativeTime(record.updatedAt, locale, now)}
          </time>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge status={record.status} />
        <PriorityLabel priority={record.priority} />
      </div>
    </GridCard>
  );
}

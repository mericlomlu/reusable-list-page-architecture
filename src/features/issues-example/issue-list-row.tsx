"use client";

import { useLocale, useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { AssigneeAvatar } from "@/features/issues-example/assignee-avatar";
import { PriorityLabel } from "@/features/issues-example/priority-label";
import { StatusBadge } from "@/features/issues-example/status-badge";
import type { IssueRecord } from "@/features/issues-example/types";
import { formatFullDate } from "@/features/list-page/format-date";
import { formatRelativeTime } from "@/features/list-page/format-relative-time";
import {
  LIST_ROW_CLASS_NAME,
  listRowStyle,
  ROW_CELL,
} from "@/features/list-page/results-view";
import type { ListRowLayout } from "@/features/list-page/types";

// No trailing column: on phones the status and priority join the meta line.
const ISSUE_ROW_LAYOUT: ListRowLayout = {
  areas: ["leading title", "leading meta"],
  columns: "auto minmax(0,1fr)",
  compactAreas: ["leading title", "leading meta"],
  compactColumns: "auto minmax(0,1fr)",
};

interface IssueListRowProps {
  record: IssueRecord;
  now: Date;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

/** The Issues table as a ListRow, for screens below 768px. */
export function IssueListRow({
  record,
  now,
  selected,
  onToggle,
  disabled = false,
}: IssueListRowProps) {
  const locale = useLocale();
  const t = useTranslations("issuesExample");

  return (
    <li
      data-selected={selected || undefined}
      className={`${LIST_ROW_CLASS_NAME} py-2.5`}
      style={listRowStyle(ISSUE_ROW_LAYOUT)}
    >
      <span className={`${ROW_CELL.leading} self-start pt-0.5`}>
        <Checkbox
          checked={selected}
          onCheckedChange={onToggle}
          disabled={disabled}
          aria-label={t("card.selectIssue", {
            number: record.number,
            title: record.title,
          })}
        />
      </span>
      <p className={`${ROW_CELL.title} text-record-title text-foreground`}>
        {record.title}
      </p>
      <div className={`${ROW_CELL.meta} mt-1`}>
        <span className="font-mono text-meta tabular-nums">
          #{record.number}
        </span>
        <StatusBadge status={record.status} />
        <PriorityLabel priority={record.priority} />
        <AssigneeAvatar assignee={record.assignee} size="sm" />
        <time
          dateTime={record.updatedAt}
          title={formatFullDate(record.updatedAt, locale)}
          className="font-mono text-meta tabular-nums"
        >
          <span className="sr-only">{t("card.updatedSrOnly")} </span>
          {formatRelativeTime(record.updatedAt, locale, now)}
        </time>
      </div>
    </li>
  );
}

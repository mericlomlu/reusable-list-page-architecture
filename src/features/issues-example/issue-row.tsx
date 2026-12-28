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
import { cn } from "@/lib/utils";

interface IssueRowProps {
  record: IssueRecord;
  now: Date;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

// 32px rows on hairlines. Grounds sit on the cells (not the row) so the
// last row's rounded corners clip them inside the panel border.
const CELL_CLASS =
  "h-8 border-b border-border bg-card px-3 align-middle whitespace-nowrap transition-colors duration-80 ease-in-out group-last/row:border-b-0 group-hover/row:bg-muted/55 group-data-[selected=true]/row:bg-accent";

/**
 * A table row. Selection adds the `accent` ground and a 2px `primary` bar on
 * the leading edge, so it reads without color too.
 */
export function IssueRow({
  record,
  now,
  selected,
  onToggle,
  disabled = false,
}: IssueRowProps) {
  const locale = useLocale();
  const t = useTranslations("issuesExample");

  return (
    <tr
      aria-selected={selected}
      data-selected={selected || undefined}
      className="group/row"
    >
      <td
        className={cn(
          CELL_CLASS,
          "w-4 pr-0 group-last/row:rounded-bl-[5px] group-data-[selected=true]/row:shadow-[inset_2px_0_0_var(--primary)]",
        )}
      >
        <span className="flex items-center">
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
      </td>
      <td
        className={cn(
          CELL_CLASS,
          "font-mono text-meta text-muted-foreground tabular-nums",
        )}
      >
        #{record.number}
      </td>
      <td
        title={record.title}
        className={cn(
          CELL_CLASS,
          "w-full max-w-0 truncate text-record-title text-foreground",
        )}
      >
        {record.title}
      </td>
      <td className={CELL_CLASS}>
        <StatusBadge status={record.status} />
      </td>
      <td className={CELL_CLASS}>
        <PriorityLabel priority={record.priority} />
      </td>
      <td className={cn(CELL_CLASS, "hidden lg:table-cell")}>
        <Tag>{record.label}</Tag>
      </td>
      <td className={CELL_CLASS}>
        <AssigneeAvatar
          assignee={record.assignee}
          size="sm"
          nameClassName="hidden lg:inline"
        />
      </td>
      <td
        className={cn(
          CELL_CLASS,
          "font-mono text-meta text-muted-foreground tabular-nums group-last/row:rounded-br-[5px]",
        )}
      >
        <time
          dateTime={record.updatedAt}
          title={formatFullDate(record.updatedAt, locale)}
        >
          <span className="sr-only">{t("card.updatedSrOnly")} </span>
          {formatRelativeTime(record.updatedAt, locale, now)}
        </time>
      </td>
    </tr>
  );
}

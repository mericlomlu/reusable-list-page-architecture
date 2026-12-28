"use client";

import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { IssueRow } from "@/features/issues-example/issue-row";
import type { IssueRecord } from "@/features/issues-example/types";
import { cn } from "@/lib/utils";

interface IssueTableProps {
  records: readonly IssueRecord[];
  now: Date;
  isSelected: (id: string) => boolean;
  onToggle: (id: string) => void;
  allSelected: boolean;
  someSelected: boolean;
  onToggleAll: () => void;
  disabled?: boolean;
  className?: string;
}

const HEADER_CELL_CLASS =
  "sticky top-0 z-10 h-8 border-b border-border bg-muted px-3 text-left align-middle text-caption font-medium whitespace-nowrap text-muted-foreground first:rounded-tl-[5px] last:rounded-tr-[5px]";

/**
 * The Datum Issues table: sticky `muted` header, 32px rows, a title column
 * that takes the remaining width and truncates. Shown from 768px up; below
 * that the board renders list rows instead of scrolling a table sideways.
 */
export function IssueTable({
  records,
  now,
  isSelected,
  onToggle,
  allSelected,
  someSelected,
  onToggleAll,
  disabled = false,
  className,
}: IssueTableProps) {
  const t = useTranslations("issuesExample");

  return (
    <div className={cn("rounded-lg border border-border bg-card", className)}>
      <table className="w-full border-separate border-spacing-0 text-left text-body-sm">
        <caption className="sr-only">{t("results.listAriaLabel")}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(HEADER_CELL_CLASS, "w-4 pr-0")}>
              <span className="flex items-center">
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onCheckedChange={onToggleAll}
                  disabled={disabled}
                  aria-label={
                    allSelected
                      ? t("table.deselectAllOnPage")
                      : t("table.selectAllOnPage")
                  }
                />
              </span>
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {t("table.columns.number")}
            </th>
            <th scope="col" className={cn(HEADER_CELL_CLASS, "w-full")}>
              {t("table.columns.title")}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {t("table.columns.status")}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {t("table.columns.priority")}
            </th>
            <th
              scope="col"
              className={cn(HEADER_CELL_CLASS, "hidden lg:table-cell")}
            >
              {t("table.columns.label")}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {t("table.columns.assignee")}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {t("table.columns.updated")}
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <IssueRow
              key={record.id}
              record={record}
              now={now}
              selected={isSelected(record.id)}
              onToggle={() => onToggle(record.id)}
              disabled={disabled}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

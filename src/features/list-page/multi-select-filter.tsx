"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FilterTriggerContent,
  filterTriggerClassName,
} from "@/features/list-page/filter-trigger";
import type { FilterOption } from "@/features/list-page/types";

interface MultiSelectFilterProps {
  label: string;
  options: readonly FilterOption[];
  selectedValues: readonly string[];
  onToggle: (value: string) => void;
}

export function MultiSelectFilter({
  label,
  options,
  selectedValues,
  onToggle,
}: MultiSelectFilterProps) {
  const t = useTranslations("listPage.multiSelectFilter");
  const id = useId();
  const selectedCount = selectedValues.length;
  const singleValueLabel =
    selectedCount === 1
      ? options.find((option) => option.value === selectedValues[0])?.label
      : undefined;
  const appliedLabel =
    selectedCount === 0
      ? undefined
      : (singleValueLabel ?? t("selectedCount", { count: selectedCount }));

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={filterTriggerClassName(selectedCount > 0)}
            aria-label={
              appliedLabel === undefined
                ? t("ariaLabelEmpty", { label })
                : t("ariaLabelApplied", { label, value: appliedLabel })
            }
          >
            <FilterTriggerContent
              label={label}
              value={singleValueLabel}
              count={selectedCount}
            />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-60 gap-0 p-1">
        <p className="px-2 pt-1.5 pb-1 font-mono text-eyebrow text-muted-foreground uppercase">
          {label}
        </p>
        <div className="flex flex-col">
          {options.map((option) => {
            const checkboxId = `${id}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={checkboxId}
                className="flex min-h-8 items-center gap-2 rounded-sm px-2 py-1 text-body-sm text-foreground [overflow-wrap:anywhere] hover:bg-accent"
              >
                <Checkbox
                  id={checkboxId}
                  checked={selectedValues.includes(option.value)}
                  onCheckedChange={() => onToggle(option.value)}
                />
                {option.label}
              </label>
            );
          })}
        </div>
        {selectedCount > 0 ? (
          <p className="mt-1 border-t border-border px-2 pt-1.5 pb-1 font-mono text-meta text-muted-foreground tabular-nums">
            {t("selectedCount", { count: selectedCount })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

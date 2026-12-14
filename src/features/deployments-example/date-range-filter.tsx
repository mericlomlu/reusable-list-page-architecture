"use client";

import { useTranslations } from "next-intl";
import { CalendarIcon } from "@/components/icons/list-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DATE_RANGE_VALUES } from "@/features/deployments-example/config";
import type { DeploymentDateRange } from "@/features/deployments-example/types";
import {
  FilterTriggerContent,
  filterTriggerClassName,
} from "@/features/list-page/filter-trigger";

interface DateRangeFilterProps {
  value: string | undefined;
  onChange: (value: DeploymentDateRange | undefined) => void;
}

/**
 * The Deployments date-range popover: a calendar trigger, a "Date range"
 * heading, radio rows with the raw range (`24h`, `7d`, `30d`) in mono on
 * the right, and Clear. Ranges stay the presets the URL already accepts.
 */
export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const t = useTranslations("deploymentsExample.filters");
  const selected = DATE_RANGE_VALUES.find((range) => range === value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={filterTriggerClassName(selected !== undefined)}
          >
            <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <FilterTriggerContent
              label={t("dateLabel")}
              value={selected ? t(`dateRange.${selected}`) : undefined}
            />
          </Button>
        }
      />
      <DropdownMenuContent className="min-w-[max(var(--anchor-width),15rem)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("dateRangeHeading")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected ?? ""}
            onValueChange={(next) =>
              onChange(next === "" ? undefined : (next as DeploymentDateRange))
            }
          >
            {DATE_RANGE_VALUES.map((range) => (
              <DropdownMenuRadioItem
                key={range}
                value={range}
                closeOnClick
                className="group/range pr-2 [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
              >
                <span
                  aria-hidden="true"
                  className="flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-input bg-card group-data-checked/range:border-primary"
                >
                  <span className="size-2 rounded-full bg-primary opacity-0 group-data-checked/range:opacity-100" />
                </span>
                <span className="min-w-0 flex-1">
                  {t(`dateRange.${range}`)}
                </span>
                <span className="font-mono text-meta text-muted-foreground">
                  {range}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={selected === undefined}
          onClick={() => onChange(undefined)}
        >
          {t("clearDateRange")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

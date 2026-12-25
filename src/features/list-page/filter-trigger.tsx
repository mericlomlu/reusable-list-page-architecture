import { ChevronDownIcon } from "@/components/icons/list-icons";
import { cn } from "@/lib/utils";

/**
 * Datum filter trigger chrome, layered on the outline Button. An applied
 * filter gets a 2px cobalt edge (border plus 1px inset) so it reads as
 * active without reading the label. The sort trigger never uses `active`.
 */
export function filterTriggerClassName(active: boolean) {
  return cn(
    "max-w-full gap-1.5 pr-2 pl-3 text-label font-medium text-foreground",
    active && "border-primary shadow-[inset_0_0_0_1px_var(--primary)]",
  );
}

interface FilterTriggerContentProps {
  label: string;
  /** One applied value, shown inline after the label. */
  value?: string;
  /** Two or more applied values, shown as a count badge instead. */
  count?: number;
}

/**
 * "Label", "Label: Value" or "Label [n]". The label never truncates
 * (Turkish runs longer); only an inline value may.
 */
export function FilterTriggerContent({
  label,
  value,
  count,
}: FilterTriggerContentProps) {
  return (
    <>
      <span className="shrink-0">
        {label}
        {value ? ":" : null}
      </span>
      {value ? (
        <span className="min-w-0 truncate text-primary-text">{value}</span>
      ) : null}
      {count && count > 1 ? (
        <span className="min-w-4 rounded-xs bg-primary px-1 text-center font-mono text-[11px] leading-4 text-primary-foreground tabular-nums">
          {/* Collapsed on screen; keeps "Framework" and "2" two words of one label. */}{" "}
          {count}
        </span>
      ) : null}
      <ChevronDownIcon
        aria-hidden="true"
        className="ml-auto size-3.5 shrink-0 text-muted-foreground"
      />
    </>
  );
}

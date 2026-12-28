import { useLocale } from "next-intl";
import { formatFullDate } from "@/features/list-page/format-date";
import { cn } from "@/lib/utils";

interface RecordTimeProps {
  dateTime: string;
  /** Names the date for screen readers, e.g. "Updated". */
  label: string;
  /** The short form; the full date is in the tooltip. */
  children: string;
  className?: string;
}

export function RecordTime({
  dateTime,
  label,
  children,
  className,
}: RecordTimeProps) {
  const locale = useLocale();

  return (
    <time
      dateTime={dateTime}
      title={formatFullDate(dateTime, locale)}
      className={cn(
        "font-mono text-meta whitespace-nowrap text-muted-foreground tabular-nums",
        className,
      )}
    >
      <span className="sr-only">{label} </span>
      {children}
    </time>
  );
}

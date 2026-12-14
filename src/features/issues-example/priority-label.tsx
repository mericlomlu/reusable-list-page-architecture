import { useTranslations } from "next-intl";
import {
  PriorityBars,
  type PriorityLevel,
} from "@/components/status/priority-bars";
import type { StatusTone } from "@/components/status/status-glyph";
import type { IssuePriority } from "@/features/issues-example/types";

const PRIORITY_BARS: Record<IssuePriority, [PriorityLevel, StatusTone]> = {
  high: [3, "destructive"],
  medium: [2, "warning"],
  low: [1, "muted"],
};

export function PriorityLabel({ priority }: { priority: IssuePriority }) {
  const t = useTranslations("issuesExample.filters.priority");
  const [level, tone] = PRIORITY_BARS[priority];

  return <PriorityBars level={level} tone={tone} label={t(priority)} />;
}

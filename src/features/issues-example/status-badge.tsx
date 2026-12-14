import { useTranslations } from "next-intl";
import {
  StatusGlyph,
  type StatusGlyphProps,
  type StatusShape,
  type StatusTone,
} from "@/components/status/status-glyph";
import type { IssueStatus } from "@/features/issues-example/types";

type GlyphDisplayProps = Pick<
  StatusGlyphProps,
  "compact" | "labelClassName" | "className"
>;

const STATUS_GLYPH: Record<IssueStatus, [StatusShape, StatusTone]> = {
  open: ["open", "primary"],
  in_progress: ["progress", "warning"],
  closed: ["done", "success"],
};

export function StatusBadge({
  status,
  ...props
}: { status: IssueStatus } & GlyphDisplayProps) {
  const t = useTranslations("issuesExample.filters.status");
  const [shape, tone] = STATUS_GLYPH[status];

  return <StatusGlyph shape={shape} tone={tone} label={t(status)} {...props} />;
}

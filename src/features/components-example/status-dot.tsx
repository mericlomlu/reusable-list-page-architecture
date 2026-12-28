import { useTranslations } from "next-intl";
import {
  StatusGlyph,
  type StatusGlyphDisplayProps,
  type StatusShape,
  type StatusTone,
} from "@/components/status/status-glyph";
import type { ComponentStatus } from "@/features/components-example/types";

const STATUS_GLYPH: Record<ComponentStatus, [StatusShape, StatusTone]> = {
  stable: ["done", "success"],
  beta: ["progress", "warning"],
  deprecated: ["canceled", "destructive"],
};

export function StatusDot({
  status,
  ...props
}: { status: ComponentStatus } & StatusGlyphDisplayProps) {
  const t = useTranslations("componentsExample.filters.status");
  const [shape, tone] = STATUS_GLYPH[status];

  return <StatusGlyph shape={shape} tone={tone} label={t(status)} {...props} />;
}

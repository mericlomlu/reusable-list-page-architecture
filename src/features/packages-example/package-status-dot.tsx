import { useTranslations } from "next-intl";
import {
  StatusGlyph,
  type StatusGlyphProps,
  type StatusShape,
  type StatusTone,
} from "@/components/status/status-glyph";
import type { PackageUpdateStatus } from "@/features/packages-example/types";

type GlyphDisplayProps = Pick<
  StatusGlyphProps,
  "compact" | "labelClassName" | "className"
>;

const STATUS_GLYPH: Record<PackageUpdateStatus, [StatusShape, StatusTone]> = {
  "up-to-date": ["done", "success"],
  "minor-update": ["minor", "warning"],
  outdated: ["major", "destructive"],
};

export function PackageStatusDot({
  status,
  ...props
}: { status: PackageUpdateStatus } & GlyphDisplayProps) {
  const t = useTranslations("packagesExample.filters.updateStatus");
  const [shape, tone] = STATUS_GLYPH[status];

  return <StatusGlyph shape={shape} tone={tone} label={t(status)} {...props} />;
}

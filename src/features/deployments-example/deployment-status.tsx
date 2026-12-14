import { useTranslations } from "next-intl";
import {
  StatusGlyph,
  type StatusGlyphProps,
  type StatusShape,
  type StatusTone,
} from "@/components/status/status-glyph";
import type { DeploymentStatus } from "@/features/deployments-example/types";

type GlyphDisplayProps = Pick<
  StatusGlyphProps,
  "compact" | "labelClassName" | "className"
>;

// "building" stays a static clock hand: tables never animate status.
const STATUS_GLYPH: Record<DeploymentStatus, [StatusShape, StatusTone]> = {
  queued: ["queued", "muted"],
  building: ["building", "warning"],
  ready: ["done", "success"],
  failed: ["error", "destructive"],
  canceled: ["canceled", "muted"],
};

export function DeploymentStatusBadge({
  status,
  ...props
}: { status: DeploymentStatus } & GlyphDisplayProps) {
  const t = useTranslations("deploymentsExample.filters.status");
  const [shape, tone] = STATUS_GLYPH[status];

  return <StatusGlyph shape={shape} tone={tone} label={t(status)} {...props} />;
}

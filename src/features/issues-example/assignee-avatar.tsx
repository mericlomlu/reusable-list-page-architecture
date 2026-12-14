import { useTranslations } from "next-intl";
import { UserIcon } from "@/components/icons/list-icons";
import type { IssueAssignee } from "@/features/issues-example/types";
import { cn } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg";

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: "size-5 text-[9px]",
  md: "size-6 text-[10px]",
  lg: "size-8 text-xs",
};

const ICON_SIZE_CLASS: Record<AvatarSize, string> = {
  sm: "size-3",
  md: "size-3.5",
  lg: "size-4",
};

interface AssigneeAvatarProps {
  assignee: IssueAssignee | null;
  size?: AvatarSize;
  /**
   * Show the first name (or "Unassigned") next to the avatar. Pass a
   * responsive class string to show it only from some width up.
   */
  nameClassName?: string;
}

/**
 * Datum Avatar: mono initials in `primary-text` on `accent`, the same for
 * everyone (the demo is about structure, not identity colors). No assignee
 * renders a dashed `input` ring with a person icon.
 */
export function AssigneeAvatar({
  assignee,
  size = "md",
  nameClassName,
}: AssigneeAvatarProps) {
  const t = useTranslations("issuesExample");
  const name = assignee ? assignee.name : t("filters.unassigned");
  const firstName = assignee ? assignee.name.split(" ")[0] : name;

  return (
    <span
      title={name}
      className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap"
    >
      {assignee ? (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full border border-primary-text/25 bg-accent font-mono font-semibold tracking-tight text-primary-text",
            SIZE_CLASS[size],
          )}
        >
          {assignee.initials}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-input text-muted-foreground",
            SIZE_CLASS[size],
          )}
        >
          <UserIcon className={ICON_SIZE_CLASS[size]} />
        </span>
      )}
      <span className="sr-only">
        {assignee
          ? `${t("assignee.assigneeSrOnly")} ${name}`
          : t("assignee.unassignedSrOnly")}
      </span>
      {nameClassName ? (
        <span
          aria-hidden="true"
          className={cn("text-body-sm text-foreground", nameClassName)}
        >
          {firstName}
        </span>
      ) : null}
    </span>
  );
}

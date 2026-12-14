import { useTranslations } from "next-intl";
import { DEPLOYMENT_LIST_ROW_LAYOUT } from "@/features/deployments-example/config";
import { ListPageShell } from "@/features/list-page/list-page-shell";
import { ListSkeleton } from "@/features/list-page/list-states";

export default function DeploymentsLoading() {
  const tMeta = useTranslations("metadata.deploymentsPage");
  const t = useTranslations("deploymentsExample");

  return (
    <ListPageShell
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      toolbar={
        <div
          aria-hidden="true"
          className="h-9 w-full rounded-md bg-muted motion-safe:animate-pulse"
        />
      }
    >
      <ListSkeleton
        layout={DEPLOYMENT_LIST_ROW_LAYOUT}
        label={t("loadingLabel")}
      />
    </ListPageShell>
  );
}

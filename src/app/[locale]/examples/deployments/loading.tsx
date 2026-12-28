import { useTranslations } from "next-intl";
import { DEPLOYMENT_LIST_ROW_LAYOUT } from "@/features/deployments-example/config";
import { ListPageLoading } from "@/features/list-page/list-page-loading";

export default function DeploymentsLoading() {
  const tMeta = useTranslations("metadata.deploymentsPage");
  const t = useTranslations("deploymentsExample");

  return (
    <ListPageLoading
      eyebrow={tMeta("eyebrow")}
      title={tMeta("title")}
      description={tMeta("description")}
      label={t("loadingLabel")}
      skeleton={{ layout: DEPLOYMENT_LIST_ROW_LAYOUT }}
    />
  );
}

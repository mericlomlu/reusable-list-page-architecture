import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { StatusPage } from "@/components/layout/status-page";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("errors.notFound");
  // Clears the overview's canonical URL and "index, follow" from the layout.
  // Next.js adds noindex to every 404.
  return { title: t("metaTitle"), alternates: null, robots: null };
}

export default function NotFound() {
  const t = useTranslations("errors.notFound");

  return (
    <StatusPage
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
      actions={
        <Link href="/" className={cn(buttonVariants())}>
          {t("home")}
        </Link>
      }
    />
  );
}

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotFoundContent } from "@/features/full-page-states/not-found-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("errors.notFound");
  // Clears the overview's canonical URL and "index, follow" from the layout.
  // Next.js adds noindex to every 404.
  return { title: t("metaTitle"), alternates: null, robots: null };
}

export default function NotFound() {
  return <NotFoundContent />;
}

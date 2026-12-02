import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { routing } from "@/i18n/routing";
import { loadRange, type SearchParams } from "@/lib/releases/load-range";
import type { UiLocale } from "@/lib/tmdb/to-movie";

// Says in plain words what the list is, for readers and search engines: the home has no other
// sentence, only the brand and film titles. It names the country shown, so it waits for it.
async function Tagline({
  locale,
  searchParams,
}: {
  readonly locale: UiLocale;
  readonly searchParams: SearchParams;
}) {
  const { country } = await loadRange(locale, searchParams);
  const name = new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country;
  const t = await getTranslations({ locale, namespace: "Releases" });

  return <p data-part="footer-tagline">{t("tagline", { country, name })}</p>;
}

/**
 * Footer slot of the home: the layout owns the footer but cannot read the country, which comes
 * from searchParams; this slot page receives them like the home page does.
 */
export default async function TaglineSlot({ params, searchParams }: PageProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <Tagline locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

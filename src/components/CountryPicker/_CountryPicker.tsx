import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { DatePicker } from "@/components/DatePicker";
import { getPathname } from "@/i18n/navigation";
import { COUNTRIES, type Country, countryQuery } from "@/lib/country";
import "./_CountryPicker.css";

function Flag({ country }: { readonly country: Country }) {
  // SVGs need no resizing, so the optimizer is skipped.
  return (
    <Image src={`/flags/${country.toLowerCase()}.svg`} alt="" width={20} height={14} unoptimized />
  );
}

export function CountryPicker({
  country,
  pathname,
  query,
}: {
  readonly country: Country;
  readonly pathname: string;
  readonly query?: Readonly<Record<string, string>>;
}) {
  const t = useTranslations("Country");
  const locale = useLocale();
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const name = (code: Country) => names.of(code) ?? code;
  const byName = [...COUNTRIES].sort((a, b) => name(a).localeCompare(name(b), locale));

  return (
    <DatePicker
      key={country}
      part="country-picker"
      summaryLabel={t("label", { country: name(country) })}
      summary={
        <>
          <Flag country={country} />
          <span data-part="country-name">{name(country)}</span>
        </>
      }
    >
      <div data-part="country-menu">
        <p id="country-menu-title">{t("menuTitle")}</p>
        <ul aria-labelledby="country-menu-title">
          {byName.map((code) => (
            <li key={code}>
              {/* A plain link loads the page: the proxy remembers a country only on a page load,
                  since a router navigation looks the same to it as a prefetch of these links. */}
              <a
                href={getPathname({
                  href: { pathname, query: { ...countryQuery(code), ...query } },
                  locale,
                })}
                aria-current={code === country ? "true" : undefined}
              >
                <Flag country={code} />
                {name(code)}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </DatePicker>
  );
}

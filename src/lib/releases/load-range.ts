import { headers } from "next/headers";
import { connection } from "next/server";
import { defaultCountry, parseCountry, visitorCountry } from "@/lib/country";
import { parsePeriod } from "@/lib/releases/period";
import { defaultRange, mondayOf, todayInRome } from "@/lib/releases/window";
import type { UiLocale } from "@/lib/tmdb/to-movie";

/** The `searchParams` of the release list, `/[locale]`. */
export type SearchParams = PageProps<"/[locale]">["searchParams"];

const first = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/**
 * Period and country of the release list for this request, shared by the home page and its
 * footer slot. Request-time: reads searchParams, the visitor's country header and the clock.
 * The proxy turns the period of the address (`/it/2026-11-09`) into `week` and `weeks`.
 */
export async function loadRange(locale: UiLocale, searchParams: SearchParams) {
  const params = await searchParams;
  const geo = visitorCountry(await headers());

  // The clock is request data: without this Next flags `new Date()` as unstable at prerender.
  await connection();
  const today = todayInRome(new Date());
  const week = first(params.week);
  const picked = week ? parsePeriod(week, first(params.weeks) ?? null, today) : null;

  return {
    today,
    todayMonday: mondayOf(today),
    range: picked ?? defaultRange(today),
    picked: picked !== null,
    country: parseCountry(first(params.country)) ?? defaultCountry(locale, geo),
  };
}

import { type Country, countryQuery } from "@/lib/country";
import type { PeriodHref } from "./period";

/**
 * Address of a film page opened from a card: the card's release date, so the page shows the same
 * one, and the period the card is listed in, so the page can link back to it.
 */
export function filmHref(id: number, country: Country, date: string, source?: PeriodHref): string {
  const query = new URLSearchParams({ ...countryQuery(country), date });

  if (source) {
    query.set("period", source.pathname.slice(1));

    if (source.query.weeks) {
      query.set("weeks", source.query.weeks);
    }
  }

  return `/film/${id}?${query}`;
}

import { compareReleases, type ListedFilm, type ReferenceFilm, sameTitle } from "./match";

/** One site's release of a film: the date, under the title and page the site lists it by. */
export type SourceDate = { readonly source: string; readonly film: ReferenceFilm };

/** A film we list, with every site that lists it too. */
export type ListedDates = { readonly ours: ListedFilm; readonly dates: readonly SourceDate[] };

/** A film the sites list and we do not, with every site that lists it. */
export type UnlistedDates = { readonly dates: readonly SourceDate[] };

export type Merged = {
  readonly listed: readonly ListedDates[];
  readonly unlisted: readonly UnlistedDates[];
};

/** Whether every site that lists the film gives the same date. */
export function sourcesAgree(dates: readonly SourceDate[]): boolean {
  return dates.every(({ film }) => film.date === dates[0].film.date);
}

/**
 * Compares our releases with each site on its own, then joins the results by film, so a film two
 * sites list is one entry: by our film when a site's release pairs with one, by title otherwise.
 */
export function mergeSources(
  ours: readonly ListedFilm[],
  sources: readonly { readonly source: string; readonly films: readonly ReferenceFilm[] }[],
): Merged {
  const listed = new Map<number, { ours: ListedFilm; dates: SourceDate[] }>();
  const unlisted: { dates: SourceDate[] }[] = [];

  for (const { source, films } of sources) {
    const { sameDate, differentDate, missing } = compareReleases(ours, films);

    for (const pair of [...sameDate, ...differentDate]) {
      const entry = listed.get(pair.ours.id) ?? { ours: pair.ours, dates: [] };

      entry.dates.push({ source, film: pair.reference });
      listed.set(pair.ours.id, entry);
    }

    for (const film of missing) {
      // Another site's entry only: two releases one site tells apart are two films.
      const group = unlisted.find(({ dates }) =>
        dates.every((date) => date.source !== source && sameTitle(date.film.title, film.title)),
      );

      if (group) {
        group.dates.push({ source, film });
      } else {
        unlisted.push({ dates: [{ source, film }] });
      }
    }
  }

  return { listed: [...listed.values()], unlisted };
}

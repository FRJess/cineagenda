import { comingSoonUrl } from "@/lib/comingsoon";
import { type Country, releaseWeekday } from "@/lib/country";
import { addDays, mondayOf } from "@/lib/releases/window";
import { anicaNextPage, parseAnica } from "./anica";
import { comingSoonOriginalTitle, parseComingSoon } from "./comingsoon";
import type { ReferenceFilm } from "./match";
import { offiOriginalTitle, parseOffi } from "./offi";
import { parseSchedule } from "./the-numbers";
import { agendaOriginalTitle, parseAgenda } from "./webedia";

type Source = {
  readonly name: string;
  /** Pages that cover the weeks, given as Mondays. */
  readonly urls: (weeks: readonly string[], today: string) => readonly string[];
  readonly parse: (html: string) => readonly ReferenceFilm[];
  /** Address of the page after this one, for a list split in pages; null on the last one. */
  readonly nextUrl?: (html: string) => string | null;
  /** Reads the original title on a film page; absent when the site has no film pages to read. */
  readonly originalTitle?: (html: string) => string | null;
};

const releaseDayOf = (week: string, country: Country): string =>
  addDays(week, releaseWeekday(country) - 1);

const SOURCES = {
  DE: [
    {
      name: "Filmstarts.de",
      urls: (weeks) =>
        weeks.map(
          (week) => `https://www.filmstarts.de/filme-vorschau/de/week-${releaseDayOf(week, "DE")}/`,
        ),
      parse: parseAgenda,
      originalTitle: agendaOriginalTitle,
    },
  ],
  FR: [
    {
      name: "AlloCine",
      urls: (weeks) =>
        weeks.map((week) => `https://www.allocine.fr/film/agenda/sem-${releaseDayOf(week, "FR")}/`),
      parse: parseAgenda,
      originalTitle: agendaOriginalTitle,
    },
    {
      name: "Offi",
      // One page, about four months ahead.
      urls: () => ["https://www.offi.fr/cinema/prochainement.html"],
      parse: parseOffi,
      originalTitle: offiOriginalTitle,
    },
  ],
  IT: [
    {
      name: "ComingSoon.it",
      // One page lists about five weeks from the one asked; the first and last week cover the span.
      urls: (weeks, today) => [
        ...new Set(
          [weeks[0], weeks[weeks.length - 1]].map((week) => comingSoonUrl(week, mondayOf(today))),
        ),
      ],
      parse: parseComingSoon,
      originalTitle: comingSoonOriginalTitle,
    },
    {
      name: "ANICA",
      // The whole upcoming list, a few pages long; its film pages carry no original title.
      urls: () => ["https://www.appuntamentoalcinema.it/prossimamente"],
      parse: parseAnica,
      nextUrl: anicaNextPage,
    },
  ],
  US: [
    {
      name: "The Numbers",
      // One page, from today to the end of the schedule.
      urls: () => ["https://www.the-numbers.com/movies/release-schedule"],
      parse: parseSchedule,
    },
  ],
} as const satisfies Record<Country, readonly Source[]>;

const HEADERS = { "user-agent": "release-check/1.0" };
// A list that keeps naming a next page would never end.
const MAX_PAGES = 10;

/** What one reference site lists, or why it could not be read. */
export type SourceResult = {
  readonly source: string;
  readonly films: readonly ReferenceFilm[];
  readonly error: string | null;
};

// One request at a time: a site never gets two requests at once.
async function readSource(
  source: Source,
  weeks: readonly string[],
  today: string,
): Promise<readonly ReferenceFilm[]> {
  const films = new Map<string, ReferenceFilm>();
  const urls = [...source.urls(weeks, today)];

  for (let page = 0; page < urls.length && page < MAX_PAGES; page++) {
    const url = urls[page];
    const response = await fetch(url, { headers: HEADERS });

    if (!response.ok) {
      throw new Error(`${source.name} answered ${response.status}`);
    }

    const html = await response.text();
    const next = source.nextUrl?.(html);

    if (next && !urls.includes(new URL(next, url).href)) {
      urls.push(new URL(next, url).href);
    }

    for (const film of source.parse(html)) {
      // Film links are relative to the page they come from.
      films.set(`${film.title}|${film.date}`, {
        ...film,
        url: film.url && new URL(film.url, url).href,
      });
    }
  }

  if (films.size === 0) {
    throw new Error(`${source.name}: no film found, the page layout may have changed`);
  }

  return [...films.values()];
}

/**
 * Releases each reference site of a country lists for the weeks, each title and date once per
 * site. A site whose page does not load, or where no film can be read (the markup may have
 * changed), comes back with its error and no films; the other sites are still read.
 */
export async function fetchReferences(
  country: Country,
  weeks: readonly string[],
  today: string,
): Promise<readonly SourceResult[]> {
  const results: SourceResult[] = [];

  for (const source of SOURCES[country] as readonly Source[]) {
    try {
      results.push({
        source: source.name,
        films: await readSource(source, weeks, today),
        error: null,
      });
    } catch (error) {
      results.push({
        source: source.name,
        films: [],
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}

/**
 * Original title of a reference release, read on its film page: a local title TMDB does not know
 * ("Il Caso Marie-Claire") can then be searched as "L'Affaire Marie-Claire". Null when the site
 * gives no page or no original title, or the page does not load.
 */
export async function fetchOriginalTitle(
  country: Country,
  sourceName: string,
  film: ReferenceFilm,
): Promise<string | null> {
  const source = (SOURCES[country] as readonly Source[]).find(({ name }) => name === sourceName);

  if (!film.url || !source?.originalTitle) {
    return null;
  }

  const response = await fetch(film.url, { headers: HEADERS });

  return response.ok ? source.originalTitle(await response.text()) : null;
}

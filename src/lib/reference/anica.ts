import type { ReferenceFilm } from "./match";
import { htmlText, parseLongDate } from "./text";

const FILM_START = '<div class="film">';
const TITLE = /<a href="(\/film\/[^"]+)">\s*<h3>([\s\S]*?)<\/h3>/;
// The release date, not the "Anno" field: that is the film's year, and a 2026 film can open in 2027.
const RELEASE = /Data di uscita nelle\s+sale:\s*<span>([^<]*)<\/span>/;
const NEXT_PAGE =
  /pagination-current">\d+<\/span><\/li><li class="pagination-item"><a href="([^"]+)"/;

/**
 * Releases on a page of the ANICA upcoming list (appuntamentoalcinema.it): one film after the
 * other, each with its own date. A film whose date has no year is skipped, not guessed.
 */
export function parseAnica(html: string): readonly ReferenceFilm[] {
  return html
    .split(FILM_START)
    .slice(1)
    .flatMap((film): ReferenceFilm[] => {
      const [, url, title] = TITLE.exec(film) ?? [];
      const date = parseLongDate(RELEASE.exec(film)?.[1] ?? "");

      return title && date ? [{ title: htmlText(title), date, url }] : [];
    });
}

/** Address of the page after this one in the ANICA list; null on the last page. */
export function anicaNextPage(html: string): string | null {
  return NEXT_PAGE.exec(html)?.[1] ?? null;
}

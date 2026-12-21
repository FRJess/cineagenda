import type { ReferenceFilm } from "./match";
import { htmlText } from "./text";

const CARD_START = '<div id="minifiche_';
const TITLE = /<a class="text-body font-normal" href="([^"]+)"[^>]*>([^<]*)<\/a>/;
const RELEASE = /Date de sortie :<\/b>\s*(\d{2})\/(\d{2})\/(\d{4})/;
const RERELEASE = /item-info">\s*Réédition\s*</;
const ORIGINAL_TITLE = /<b>Titre original\s*:\s*<\/b>([^<]*)</;

/**
 * Releases on the Offi upcoming page (France), each card with its own release date. Re-releases
 * are left out. "Avant-première" cards stay: the label says previews are scheduled, and the date
 * on the card is still the release date.
 */
export function parseOffi(html: string): readonly ReferenceFilm[] {
  return html
    .split(CARD_START)
    .slice(1)
    .flatMap((card): ReferenceFilm[] => {
      const [, url, title] = TITLE.exec(card) ?? [];
      const [, day, month, year] = RELEASE.exec(card) ?? [];

      return title && year && !RERELEASE.test(card)
        ? [{ title: htmlText(title), date: `${year}-${month}-${day}`, url }]
        : [];
    });
}

/** Original title on an Offi film page; null for a film with no such line. */
export function offiOriginalTitle(html: string): string | null {
  return htmlText(ORIGINAL_TITLE.exec(html)?.[1] ?? "") || null;
}

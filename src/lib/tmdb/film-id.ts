/**
 * Reads the id in a film address: a TMDB movie id, a positive integer of up to nine digits.
 * Null when the value cannot be one; whether a film has that id only TMDB knows.
 */
export function parseFilmId(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

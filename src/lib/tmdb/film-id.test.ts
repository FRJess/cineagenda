import { describe, expect, it } from "vitest";
import { parseFilmId } from "./film-id";

describe("parseFilmId", () => {
  it("reads a TMDB movie id", () => {
    expect(parseFilmId("1514026")).toBe(1514026);
    expect(parseFilmId("7")).toBe(7);
  });

  it("rejects what cannot be an id: zero, a leading zero, letters, too many digits", () => {
    for (const value of ["", "0", "012", "abc", "12a", "-5", "1234567890"]) {
      expect(parseFilmId(value)).toBeNull();
    }
  });
});

import { describe, expect, it } from "vitest";
import { movie } from "@/test/movie";
import { pickFeatured } from "./featured";

// The fixture film comes out on 2026-11-05.
const TODAY = "2026-11-06";

describe("pickFeatured", () => {
  it("picks the most popular theatrical release with a backdrop", () => {
    const picked = pickFeatured(
      [
        movie({ id: 1, popularity: 10 }),
        movie({ id: 2, popularity: 80 }),
        movie({ id: 3, popularity: 30 }),
      ],
      TODAY,
    );

    expect(picked?.id).toBe(2);
  });

  it("skips limited releases", () => {
    const picked = pickFeatured(
      [movie({ id: 1, popularity: 10 }), movie({ id: 2, popularity: 80, releaseType: "limited" })],
      TODAY,
    );

    expect(picked?.id).toBe(1);
  });

  it("skips films without a backdrop", () => {
    const picked = pickFeatured(
      [movie({ id: 1, popularity: 10 }), movie({ id: 2, popularity: 80, backdropPath: null })],
      TODAY,
    );

    expect(picked?.id).toBe(1);
  });

  it("returns null when no film qualifies", () => {
    expect(pickFeatured([], TODAY)).toBeNull();
    expect(
      pickFeatured([movie({ releaseType: "limited" }), movie({ backdropPath: null })], TODAY),
    ).toBeNull();
  });

  it("keeps the first of equally popular films", () => {
    const picked = pickFeatured(
      [movie({ id: 1, popularity: 50 }), movie({ id: 2, popularity: 50 })],
      TODAY,
    );

    expect(picked?.id).toBe(1);
  });

  it("passes over a film already out with few votes: popular in one country only", () => {
    const picked = pickFeatured(
      [movie({ id: 1, popularity: 10 }), movie({ id: 2, popularity: 80, voteCount: 13 })],
      TODAY,
    );

    expect(picked?.id).toBe(1);
  });

  it("does not count the votes of a film that is not out yet", () => {
    const picked = pickFeatured(
      [
        movie({ id: 1, popularity: 10 }),
        movie({ id: 2, popularity: 80, voteCount: 0, releaseDate: "2026-11-07" }),
      ],
      TODAY,
    );

    expect(picked?.id).toBe(2);
  });

  it("passes over a re-release, however popular", () => {
    const picked = pickFeatured(
      [movie({ id: 1, popularity: 10 }), movie({ id: 2, popularity: 80, rerelease: true })],
      TODAY,
    );

    expect(picked?.id).toBe(1);
  });

  it("falls back to the most popular film when only re-releases and unknown films are left", () => {
    const picked = pickFeatured(
      [
        movie({ id: 1, popularity: 10, voteCount: 2 }),
        movie({ id: 2, popularity: 80, rerelease: true }),
      ],
      TODAY,
    );

    expect(picked?.id).toBe(2);
  });
});

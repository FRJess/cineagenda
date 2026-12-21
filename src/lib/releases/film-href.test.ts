import { describe, expect, it } from "vitest";
import { filmHref } from "./film-href";

describe("filmHref", () => {
  it("links to the film page with the country and the date of the card", () => {
    expect(filmHref(62, "FR", "2026-12-04")).toBe("/film/62?country=fr&date=2026-12-04");
    expect(filmHref(62, "IT", "2026-12-04")).toBe("/film/62?country=it&date=2026-12-04");
  });

  it("carries the period the card is listed in, as its address spells it", () => {
    expect(filmHref(62, "US", "2026-12-04", { pathname: "/2026-11-30", query: {} })).toBe(
      "/film/62?country=us&date=2026-12-04&period=2026-11-30",
    );
    expect(
      filmHref(62, "US", "2026-12-04", { pathname: "/2026-11-23", query: { weeks: "3" } }),
    ).toBe("/film/62?country=us&date=2026-12-04&period=2026-11-23&weeks=3");
    expect(filmHref(62, "US", "2026-12-04", { pathname: "/2026-12", query: {} })).toBe(
      "/film/62?country=us&date=2026-12-04&period=2026-12",
    );
  });
});

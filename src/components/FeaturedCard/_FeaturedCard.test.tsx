import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { movie } from "@/test/movie";
import { FeaturedCard } from "./_FeaturedCard";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("FeaturedCard", () => {
  it("links the whole card to the film page, with the country and the date it shows", () => {
    renderWithIntl(<FeaturedCard country="IT" movie={movie({ id: 42 })} />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/film/42?country=it&date=2026-11-05");
  });

  it("hands the period it is listed in to the film page", () => {
    renderWithIntl(
      <FeaturedCard
        country="IT"
        movie={movie({ id: 42 })}
        source={{ pathname: "/2026-11-02", query: { weeks: "2" } }}
      />,
    );

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/film/42?country=it&date=2026-11-05&period=2026-11-02&weeks=2",
    );
  });

  it("prints the eyebrow, then the title, then the date line", () => {
    const { container } = renderWithIntl(<FeaturedCard country="IT" movie={movie()} />);
    const text = [...(container.querySelector("[data-part='card-text']")?.children ?? [])];

    expect(text.map((el) => el.tagName)).toEqual(["P", "H3", "P"]);
    expect(text[0]).toHaveTextContent("Molto atteso");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Il canto della foresta");
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-11-05");
    expect(container.querySelector("time")).toHaveTextContent("Gio 5 nov");
  });

  it("follows the date with at most two genres", () => {
    const { container } = renderWithIntl(
      <FeaturedCard country="IT" movie={movie({ genres: ["Horror", "Drammatico", "Fantasy"] })} />,
    );

    expect(container.querySelector("[data-part='card-meta']")).toHaveTextContent(
      "Gio 5 nov · Horror, Drammatico",
    );
    expect(container.querySelector("[data-part='card-meta']")).not.toHaveTextContent("Fantasy");
  });

  it("prints only the date when the film has no genres", () => {
    const { container } = renderWithIntl(
      <FeaturedCard country="IT" movie={movie({ genres: [] })} />,
    );

    expect(container.querySelector("[data-part='card-meta']")).toHaveTextContent(/^Gio 5 nov$/);
  });

  it("renders the TMDB backdrop in the width of its column, fetched first", () => {
    const { container } = renderWithIntl(<FeaturedCard country="IT" movie={movie()} />);
    const img = container.querySelector("img");

    expect(decodeURIComponent(img?.getAttribute("src") ?? "")).toContain(
      "https://image.tmdb.org/t/p/w1280/backdrop.jpg",
    );
    expect(img).toHaveAttribute("srcset");
    expect(img).toHaveAttribute(
      "sizes",
      "(min-width: 72rem) 36rem, (min-width: 48rem) 60vw, 100vw",
    );
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("renders no image without a backdrop", () => {
    const { container } = renderWithIntl(
      <FeaturedCard country="IT" movie={movie({ backdropPath: null })} />,
    );

    expect(container.querySelector("img")).toBeNull();
  });
});

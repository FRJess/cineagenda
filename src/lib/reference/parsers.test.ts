import { describe, expect, it } from "vitest";
import { anicaNextPage, parseAnica } from "./anica";
import { comingSoonOriginalTitle, parseComingSoon } from "./comingsoon";
import { offiOriginalTitle, parseOffi } from "./offi";
import { parseSchedule } from "./the-numbers";
import { agendaOriginalTitle, parseAgenda } from "./webedia";

// Markup copied from the live pages on 2026-11-18, trimmed to the parts the parsers read.
const COMINGSOON = `
<a href="/film/fjord/67491/scheda/" title="Fjord" class="cards cards-horiz-box box-office min film brd-c">
<div class="titolo h2">Fjord</div>
<div class='p'><b>Anno:</b> <span>2026</span></div>
<div class='p'><b>Uscita:</b> <span>19/11/2026</span></div>
</a>
<a href="/film/senza-data/1/scheda/" title="Senza data" class="cards cards-horiz-box film">
<div class="titolo h2">Senza data</div>
</a>
<ul>
 <li><a href="/film/mustang/69142/scheda/" title="Mustang"><div><span>Mustang</span> <span>23 novembre 2026</span></div></a></li>
 <li><a href="/film/e-andata-cosi/68256/scheda/" title="&#200; Andata Cos&#236;"><div><span>&#200; Andata Cos&#236;</span> <span>26 novembre 2026</span></div></a></li>
</ul>`;

const FILM_URL = "/film/fichefilm_gen_cfilm=1000022995.html";

const card = (title: string, date: string): string => `
<li class="mdl">
<div class="card entity-card entity-card-list cf">
  <h2 class="meta-title">
    <a class="meta-title-link" href="/film/fichefilm_gen_cfilm=1000022995.html">${title}</a>
  </h2>
  <div class="meta-body-item meta-body-info">
    <span class="date">${date}</span>
    <span class="spacer">|</span>
  </div>
</div>
</li>`;

const THE_NUMBERS = `
<table>
<tr><th>Release Date</th><th>Movie</th><th>Distributor</th></tr>
<tr><td colspan=4 style="text-align:left">November 2026</td></tr>
<tr id="2026-11-18">
<td style="padding-left:5px">November 18</td>
<td><b><a href="/movie/Madden-(2026)">Madden</a></b> (Limited)</td>
</tr>
<tr>
<td></td>
<td><b><a href="/movie/Tutu-(2026-United-Kingdom)">TUTU</a></b> (Limited)</td>
</tr>
<tr>
<td colspan=4>&nbsp;</td>
</tr>
<tr class="highlight" id="2026-11-20">
<td style="padding-left:5px">November 20</td>
<td><b><a href="/movie/Hunger-Games">The Hunger Games: Sunrise on the Reaping</a></b> (Wide)</td>
</tr>
<tr class="highlight">
<td></td>
<td><b><a href="/movie/I-Play-Rocky-(2026)">I Play Rocky</a></b> (Expands Wide)</td>
</tr>
<tr>
<td></td>
<td><b><a href="/movie/Moulin-Rouge">Moulin Rouge!</a></b> (Special Engagement, re-release)</td>
</tr>
<tr>
<td></td>
<td><b><a href="/movie/Tangles">Tangles</a></b> (Oscar Qualifying Run)</td>
</tr>
<tr>
<td></td>
<td><b><a href="/movie/Rate-It-X">Rate It X</a></b> (Wide, re-release)</td>
</tr>
</table>`;

// Markup copied from the live pages on 2026-12-21, trimmed to the parts the parsers read.
const ANICA = `
<ul class="pagination-list"><li class="pagination-item"><span class="pagination-link pagination-current">1</span></li><li class="pagination-item"><a href="/prossimamente?pagina=2" class="pagination-link">2</a></li><li class="pagination-item"><a href="/prossimamente?pagina=3" class="pagination-link">3</a></li></ul>
        <div class="film">
            <div class="immagine">
        <a href="/film/bentornati-al-sud" class="overlay-link">
            <i class="icon-docs"></i> VAI ALLA SCHEDA
        </a>
            </div>
            <div class="informazioni">
                <div class="titolo">
                    <a href="/film/bentornati-al-sud">
                        <h3>Bentornati al sud</h3>
                    </a>
                </div>
                <div class="testo">
                    <ul>
                        <li>
                            Anno: <a href="/archivio?anno=2026">2026</a>
                        </li>
                        <li>
                            Distributore: <a href="/biografie/medusa-film-s-p-a">Medusa Film S.p.A.</a>                        </li>
                        <li>
                            Data di uscita nelle
                            sale:
                            <span>25 dicembre 2026</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
                <div class="film">
            <div class="informazioni">
                <div class="titolo">
                    <a href="/film/angry-birds-3-terremoto-in-famiglia">
                        <h3>Angry Birds 3 - Terremoto in famiglia</h3>
                    </a>
                </div>
                <div class="testo">
                    <ul>
                        <li>
                            Data di uscita nelle
                            sale:
                            <span>1 gennaio </span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
                <div class="film">
            <div class="informazioni">
                <div class="titolo">
                    <a href="/film/la-venere-elettrica">
                        <h3>La venere elettrica</h3>
                    </a>
                </div>
                <div class="testo">
                    <ul>
                        <li>
                            Anno: <a href="/archivio?anno=2026">2026</a>
                        </li>
                        <li>
                            Data di uscita nelle
                            sale:
                            <span>1 gennaio 2027</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>`;

const offiCard = (
  id: string,
  slug: string,
  title: string,
  date: string,
  tags: readonly string[],
) => `
<div id="minifiche_${id}" class="column  bg_gr " itemscope itemtype="http://schema.org/Movie">
             <div class="event-title  mb-2 " itemprop="name">
                 <h5 class="mb-0">
                     <a class="text-body font-normal" href="https://www.offi.fr/cinema/evenement/${slug}-${id}.html"  >${title} </a>
                 </h5>
             </div>
               <div class="tags-container">
${tags.map((tag) => `                                <span class="has-border item-info">${tag}</span>`).join("\n")}
</div>
                    <span class=" d-block"><b>Réalisation :</b> John Rice </span>
                    <span class=" d-block"><b>Date de sortie :</b> ${date} </span>
</div>`;

const OFFI = `
<div class="text-divider has-margin-top-20 has-margin-bottom-20 text-uppercase"><span><b>Sorties de la semaine du 23 décembre 2026</b></span></div>
<div class="mini-fiche-container populaire-layout">
${offiCard("108884", "angry-birds-3-la-grande-envolee", "Angry Birds - La Grande Envolée", "23/12/2026", ["Animation", "1h38", "Avant-première"])}
${offiCard("18481", "mysterious-skin", "Mysterious Skin", "23/12/2026", ["Drame", "1h45", "Réédition", "Avant-première"])}
</div>
<div class="text-divider has-margin-top-20 has-margin-bottom-20 text-uppercase"><span><b>Sorties de la semaine du 6 janvier 2027</b></span></div>
<div class="mini-fiche-container populaire-layout">
${offiCard("108901", "how-to-be-normal", "How To Be Normal", "06/01/2027", ["Comédie dramatique"])}
</div>`;

describe("parseAnica", () => {
  it("reads each film with its release date, not its year, and skips a date with no year", () => {
    expect(parseAnica(ANICA)).toEqual([
      { title: "Bentornati al sud", date: "2026-12-25", url: "/film/bentornati-al-sud" },
      { title: "La venere elettrica", date: "2027-01-01", url: "/film/la-venere-elettrica" },
    ]);
  });

  it("finds the page after the current one, and none on the last page", () => {
    const last = ANICA.replace(
      /<ul class="pagination-list">.*<\/ul>/,
      '<ul class="pagination-list"><li class="pagination-item"><a href="/prossimamente?pagina=2" class="pagination-link">2</a></li><li class="pagination-item"><span class="pagination-link pagination-current">3</span></li></ul>',
    );

    expect(anicaNextPage(ANICA)).toBe("/prossimamente?pagina=2");
    expect(anicaNextPage(last)).toBeNull();
  });
});

describe("parseOffi", () => {
  it("reads the release date of each card, keeps previews and leaves out re-releases", () => {
    expect(parseOffi(OFFI)).toEqual([
      {
        title: "Angry Birds - La Grande Envolée",
        date: "2026-12-23",
        url: "https://www.offi.fr/cinema/evenement/angry-birds-3-la-grande-envolee-108884.html",
      },
      {
        title: "How To Be Normal",
        date: "2027-01-06",
        url: "https://www.offi.fr/cinema/evenement/how-to-be-normal-108901.html",
      },
    ]);
  });
});

describe("parseComingSoon", () => {
  it("reads the cards and the week lists, and skips a card with no date", () => {
    expect(parseComingSoon(COMINGSOON)).toEqual([
      { title: "Fjord", date: "2026-11-19", url: "/film/fjord/67491/scheda/" },
      { title: "Mustang", date: "2026-11-23", url: "/film/mustang/69142/scheda/" },
      { title: "È Andata Così", date: "2026-11-26", url: "/film/e-andata-cosi/68256/scheda/" },
    ]);
  });
});

describe("parseAgenda", () => {
  it("reads French and German agenda cards", () => {
    const html =
      card("Jupiter", "18 novembre 2026") + card("Der Regenbogenfisch", "19. November 2026");

    expect(parseAgenda(html)).toEqual([
      { title: "Jupiter", date: "2026-11-18", url: FILM_URL },
      { title: "Der Regenbogenfisch", date: "2026-11-19", url: FILM_URL },
    ]);
  });

  it("skips a card whose date cannot be read", () => {
    expect(parseAgenda(card("Jupiter", "Prochainement"))).toEqual([]);
  });
});

describe("parseSchedule", () => {
  it("keeps wide releases only, each on the day of its row group", () => {
    expect(parseSchedule(THE_NUMBERS)).toEqual([
      { title: "The Hunger Games: Sunrise on the Reaping", date: "2026-11-20" },
    ]);
  });
});

describe("original titles", () => {
  it("reads the ComingSoon.it film page", () => {
    const html = `<div class='p'><b>Titolo:</b> <span>Il Caso Marie-Claire</span></div>
<div class='p'><b>Titolo originale:</b> <span>L'Affaire Marie-Claire</span></div>`;

    expect(comingSoonOriginalTitle(html)).toBe("L'Affaire Marie-Claire");
    expect(comingSoonOriginalTitle("<b>Titolo:</b> <span>Fjord</span>")).toBeNull();
  });

  it("reads the Offi film page", () => {
    const html = `<b>Genre :</b> <span itemprop="genre">Animation</span><br>                        <b>Titre original : </b>The Angry Birds Movie 3<br>                        <b>Nationalité : </b>Etats-Unis, Finlande<br>`;

    expect(offiOriginalTitle(html)).toBe("The Angry Birds Movie 3");
    expect(offiOriginalTitle("<b>Genre :</b> Drame<br>")).toBeNull();
  });

  it("reads the AlloCine and Filmstarts film pages", () => {
    const page = (label: string): string =>
      `<div class="meta-body-item"> <span class="light">${label}</span> <span class="dark-grey">The Weight</span> </div>`;

    expect(agendaOriginalTitle(page("Titre original "))).toBe("The Weight");
    expect(agendaOriginalTitle(page("Originaltitel: "))).toBe("The Weight");
    expect(agendaOriginalTitle('<span class="light">De</span>')).toBeNull();
  });
});

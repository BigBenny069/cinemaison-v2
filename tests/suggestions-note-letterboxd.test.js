// tests/suggestions-note-letterboxd.test.js — notes Letterboxd des suggestions (21/12/2026)
// Lancer : node --test tests/suggestions-note-letterboxd.test.js   (fetch est simulé, aucun accès réseau)
import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

process.env.TMDB_API_KEY = "test";
const { chercherNoteLetterboxd } = await import("../lib/suggestions.js");

const vraiFetch = globalThis.fetch;
const page = (slug, tmdb, note) => `<html><head><title>Letterboxd</title>
<link rel="canonical" href="https://letterboxd.com/film/${slug}/">
<script type="application/ld+json">{"@type":"Movie","aggregateRating":{"ratingValue":${note},"ratingCount":1000}}</script>
</head><body><a href="https://www.themoviedb.org/movie/${tmdb}/">TMDB</a> letterboxd</body></html>`;

function simuler(pagesLb, statutParDefaut = 404) {
  globalThis.fetch = async (url) => {
    url = String(url);
    if (url.includes("api.themoviedb.org")) {
      if (url.includes("alternative_titles")) return { ok: true, json: async () => ({ titles: [] }) };
      return { ok: true, json: async () => ({ title: "Sicario", original_title: "Sicario" }) };
    }
    const m = url.match(/letterboxd\.com\/film\/([^/]+)\//);
    const p = m && pagesLb[m[1]];
    if (p) return { ok: true, status: 200, text: async () => p };
    return { ok: false, status: statutParDefaut, text: async () => "" };
  };
}
afterEach(() => { globalThis.fetch = vraiFetch; });

const sicario = { Titre: "Sicario", Annee: 2015, TMDbID: "273481" };

describe("chercherNoteLetterboxd", () => {
  it("trouve la page avec l'année dans l'adresse et le bon numéro TMDb", async () => {
    simuler({ "sicario-2015": page("sicario-2015", 273481, 3.82) });
    assert.deepEqual(await chercherNoteLetterboxd(sicario, Date.now() + 5000), { note: "3.82" });
  });
  it("ignore une page du même nom mais d'un autre film (autre numéro TMDb)", async () => {
    simuler({ sicario: page("sicario", 999, 2.1), "sicario-2015": page("sicario-2015", 273481, 3.82) });
    assert.deepEqual(await chercherNoteLetterboxd(sicario, Date.now() + 5000), { note: "3.82" });
  });
  it("aucune page ne correspond -> introuvable (à mémoriser)", async () => {
    simuler({});
    assert.deepEqual(await chercherNoteLetterboxd(sicario, Date.now() + 5000), { introuvable: true });
  });
  it("une série (type tv) n'est jamais acceptée", async () => {
    simuler({ sicario: page("sicario", 273481, 3).replace("movie/", "tv/") });
    assert.deepEqual(await chercherNoteLetterboxd(sicario, Date.now() + 5000), { introuvable: true });
  });
  it("temps écoulé -> indécis (null), rien n'est mémorisé", async () => {
    simuler({});
    assert.equal(await chercherNoteLetterboxd(sicario, Date.now() - 1), null);
  });
});

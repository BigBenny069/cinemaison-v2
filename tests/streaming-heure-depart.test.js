// tests/streaming-heure-depart.test.js — heure de départ Paramount+ (21/12/2026)
// Lancer : node --test tests/streaming-heure-depart.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { construireLigne } from "../lib/controle-streaming-handler.js";

// contrôle le 21/12/2026 à 11h Paris (10:00 UTC)
const maintenant = new Date("2026-12-21T10:00:00Z");
const controleLe = "2026-12-21 11:00:00";

describe("construireLigne (générique, DATE_DETECTEE)", () => {
  it("Paramount+ : 17:59 EDT = 23h59 Paris, même jour", () => {
    // départ le 31/12/2026 à 17:59 EST (UTC-5) = 22:59 UTC = 23h59 Paris ; midi local ≈ 10 jours
    const l = construireLigne({ idFilm: "F1", statutControle: "DATE_DETECTEE", joursRestants: 10,
      statutDetecte: "INCLUS", heureRetraitISO: "2026-12-31T22:59:00Z" }, controleLe, maintenant);
    assert.equal(l[2], 10);
    assert.equal(l[3], "2026-12-31");
    assert.equal(l[7], "23h59");
    assert.equal(l.length, 8);
  });
  it("départ passé après minuit à Paris : le jour devient le lendemain", () => {
    // 20:00 EST = 01:00 UTC le lendemain = 02h00 Paris le 01/01
    const l = construireLigne({ idFilm: "F1", statutControle: "DATE_DETECTEE", joursRestants: 10,
      statutDetecte: "INCLUS", heureRetraitISO: "2027-01-01T01:00:00Z" }, controleLe, maintenant);
    assert.equal(l[3], "2027-01-01");
    assert.equal(l[7], "02h00");
  });
  it("sans heure (Netflix, Disney+, Shadowz) : comme avant, colonne vide", () => {
    const l = construireLigne({ idFilm: "F2", statutControle: "DATE_DETECTEE", joursRestants: 10,
      statutDetecte: "INCLUS" }, controleLe, maintenant);
    assert.equal(l[3], "2026-12-31");
    assert.equal(l[7], "");
    assert.equal(l.length, 8);
  });
  it("heure incohérente (écart > 1 jour) : repli sur l'ancien calcul, sans heure", () => {
    const l = construireLigne({ idFilm: "F3", statutControle: "DATE_DETECTEE", joursRestants: 10,
      statutDetecte: "INCLUS", heureRetraitISO: "2027-03-31T21:59:00Z" }, controleLe, maintenant);
    assert.equal(l[3], "2026-12-31");
    assert.equal(l[7], "");
  });
  it("toutes les lignes ont 8 colonnes (invalide, sans alerte)", () => {
    const a = construireLigne({ idFilm: "F4", statutControle: "DATE_DETECTEE", joursRestants: 99 }, controleLe, maintenant);
    const b = construireLigne({ idFilm: "F5", statutControle: "AUCUNE_ALERTE", message: "RAS" }, controleLe, maintenant);
    assert.equal(a.length, 8);
    assert.equal(b.length, 8);
  });
});

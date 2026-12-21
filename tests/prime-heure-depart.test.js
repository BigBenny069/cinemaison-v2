// tests/prime-heure-depart.test.js — heure de départ Prime (21/12/2026)
// Lancer : node --test tests/prime-heure-depart.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { departParis, construireLigne } from "../lib/controle-prime-handler.js";

describe("departParis", () => {
  it("heure exacte, heure de Paris (hiver)", () => {
    // 22/12/2026 18:20 UTC = 19h20 Paris
    assert.deepEqual(departParis("2026-12-22T18:20:00Z", false), { jour: "2026-12-22", heure: "19h20" });
  });
  it("approximatif : arrondi à l'heure, préfixe « vers »", () => {
    assert.deepEqual(departParis("2026-12-22T18:20:00Z", true), { jour: "2026-12-22", heure: "vers 19h" });
    assert.deepEqual(departParis("2026-12-22T18:40:00Z", true), { jour: "2026-12-22", heure: "vers 20h" });
  });
  it("le jour est celui de Paris, pas d'UTC (00h30 Paris)", () => {
    assert.deepEqual(departParis("2026-12-21T23:30:00Z", false), { jour: "2026-12-22", heure: "00h30" });
  });
  it("heure d'été (UTC+2)", () => {
    assert.deepEqual(departParis("2026-07-01T03:00:00Z", false), { jour: "2026-07-01", heure: "05h00" });
  });
  it("instant absent ou invalide -> null", () => {
    assert.equal(departParis("", false), null);
    assert.equal(departParis("n'importe quoi", false), null);
  });
});

describe("construireLigne (Prime, DATE_DETECTEE)", () => {
  // contrôle le 21/12/2026 à 20h Paris (19:00 UTC) ; « 35 heures » -> 23/12 à 07h Paris
  const maintenant = new Date("2026-12-21T19:00:00Z");
  const controleLe = "2026-12-21 19:00:00";
  it("35 heures le soir : le jour devient après-demain, heure approximative", () => {
    const l = construireLigne({ idFilm: "FILM1", statutControle: "DATE_DETECTEE", joursRestants: 35 / 24,
      statutPrime: "INCLUS", heureRetraitISO: "2026-12-23T06:00:00Z", heureRetraitApprox: true }, controleLe, maintenant);
    assert.equal(l[1], "Quitte Prime Video dans 1 jour");
    assert.equal(l[2], 1);
    assert.equal(l[3], "2026-12-23");
    assert.equal(l[7], "vers 07h");
    assert.equal(l.length, 8);
  });
  it("sans heure (délai en jours) : comportement d'avant, colonne heure vide", () => {
    const l = construireLigne({ idFilm: "FILM2", statutControle: "DATE_DETECTEE", joursRestants: 4, statutPrime: "INCLUS" }, controleLe, maintenant);
    assert.equal(l[3], "2026-12-25");
    assert.equal(l[7], "");
  });
  it("jour calculé trop éloigné de l'ancien calcul : repli sur l'ancien calcul", () => {
    const l = construireLigne({ idFilm: "FILM3", statutControle: "DATE_DETECTEE", joursRestants: 4, statutPrime: "INCLUS",
      heureRetraitISO: "2027-02-01T10:00:00Z", heureRetraitApprox: false }, controleLe, maintenant);
    assert.equal(l[3], "2026-12-25");
    assert.equal(l[7], "");
  });
  it("toutes les lignes ont 8 colonnes", () => {
    assert.equal(construireLigne({ idFilm: "F", statutControle: "AUCUNE_ALERTE", statutPrime: "INCLUS" }, controleLe, maintenant).length, 8);
    assert.equal(construireLigne({ idFilm: "F", statutControle: "ARRIVEE_DETECTEE", joursAvantDisponible: 3, statutPrime: "BIENTOT_DISPONIBLE" }, controleLe, maintenant).length, 8);
    assert.equal(construireLigne({ idFilm: "F", statutControle: "DATE_DETECTEE", joursRestants: 999, statutPrime: "INCLUS" }, controleLe, maintenant).length, 8);
  });
});

// V1.3 (31/12/2026) : heure d'ARRIVÉE Prime (fiche « Bientôt disponible »). prime.js (V2.32)
// envoie heureArriveeISO / heureArriveeApprox quand Prime affiche un délai en heures
// ("Disponible sur Prime Video dans 6 h 22 min"). Ce fichier écrit alors le vrai jour
// d'arrivée (heure de Paris) dans DateRetraitDetectee et l'heure ("00h09" / "vers 23h") dans
// HeureRetraitDetectee, comme pour les départs. Avant : le délai était arrondi au jour entier
// et l'heure perdue (1984, le 31/12 : « arrivé » dès le matin alors qu'il arrivait à minuit).
// Sans heure (délai en jours) : comportement inchangé.
//
// V1.2 (21/12/2026) : heure de départ Prime. prime.js envoie heureRetraitISO
// (instant = heure de lecture + délai affiché, seulement si Prime affiche des heures)
// et heureRetraitApprox (true pour "35 heures", false pour "11 h 10 min"). Ce fichier
// écrit alors le vrai jour de départ (heure de Paris) dans DateRetraitDetectee et
// l'heure ("19h20" / "vers 19h") dans la nouvelle colonne U HeureRetraitDetectee ;
// 11_CONTROLE_PRIME_OFFICIEL.js (v1.13) la copie dans HeureDisponibiliteAuto.
// Avant : « 35 heures » était arrondi à 1 jour, d'où une date pouvant être 1 jour trop tôt.
//
// Fusionné (06/09/2026, correctif limite Vercel Hobby 12 fonctions) --
// avant : write-controle-prime.js (écrit les résultats) +
// appliquer-controle-prime.js (déclenche l'application réelle)
//
// V1.1 (08/09/2026) : ajout de StatutPrimeDetecte (7e colonne) --
// transmet le statut Prime brut (INCLUS/VOD/INDISPONIBLE/
// BIENTOT_DISPONIBLE/ABONNEMENT_COMPLEMENTAIRE) pour que
// 11_CONTROLE_PRIME_OFFICIEL.gs puisse mettre à jour Type
// automatiquement (Indispo/VOD/Bientôt disponible/restauration).
// séparés. Même fichier, dispatch par body.action.
import { google } from "../lib/google.js";
import { appelerWebhookAvecReessai } from "../lib/webhook.js";

// Doit rester identique à PRIME_CONTROLE_FEUILLE_V110 dans
// 11_CONTROLE_PRIME_OFFICIEL.gs (script validé, ne pas modifier ce
// nom sans modifier les deux côtés).
const CONTROLE_SHEET_NAME = "CONTROLE_PRIME";

// Colonnes N à S -- même bloc que celui lu par chargerContextePrimeV110_
// (qui lit 10 colonnes à partir de N, mais seules ces 6 sont utilisées
// par le script Apps Script). La 7e colonne (T, StatutPrimeDetecte,
// V1.1 le 08/09/2026) fait partie de ce même bloc de 10 déjà réservé --
// lue de façon générique par indexEntetesPrimeV110_ côté Apps Script,
// aucune modification du coeur validé de 11_CONTROLE_PRIME_OFFICIEL.gs
// n'a été nécessaire pour l'ajouter.
// V1.2 (21/12/2026) : 8e colonne (U, HeureRetraitDetectee) -- heure de départ
// ("19h20", ou "vers 19h" quand Prime ne donne que des heures rondes), seulement
// quand Prime affiche un délai en heures ("dans 35 heures", "dans 11 h 10 min").
// Toujours dans le bloc N:W déjà réservé et lu par 11_CONTROLE_PRIME_OFFICIEL.
const ENTETE = [
  "IDFilm", "MessagePrime", "JoursRestants",
  "DateRetraitDetectee", "ControleLe", "StatutControle",
  "StatutPrimeDetecte", "HeureRetraitDetectee",
];

async function getSheetsClient() {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

function formaterDateISO(date) {
  return date.toISOString().slice(0, 10);
}

// "YYYY-MM-DD HH:mm:ss" -- reconnu par convertirDateControlePrimeV111_
// côté Apps Script (accepte aussi le format français, mais on reste
// sur l'ISO ici, aussi accepté et sans ambiguïté).
function formaterHorodatageISO(date) {
  const p = (n) => String(n).padStart(2, "0");
  return (
    date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate()) +
    " " + p(date.getHours()) + ":" + p(date.getMinutes()) + ":" + p(date.getSeconds())
  );
}

/**
 * Construit une ligne N:S à partir d'un résultat envoyé par prime.js.
 * IMPORTANT : 11_CONTROLE_PRIME_OFFICIEL.gs valide strictement les
 * lignes DATE_DETECTEE avec la regex /Quitte\s+Prime\s+Video\s+dans\s+
 * (\d+)\s+jours?/i -- toujours des JOURS ENTIERS, jamais d'heures ni de
 * minutes, et JoursRestants doit correspondre exactement au nombre dans
 * le message. On arrondit donc ici le joursRestants (potentiellement
 * décimal, ex: 35 heures = 1.46) au jour entier le plus proche.
 */
/**
 * V1.3 -- jour et heure d'ARRIVÉE (heure de Paris) depuis l'instant calculé par prime.js.
 * Comme departParis, mais quand Prime ne donne que des heures rondes ("dans 10 heures"),
 * le jour est celui de l'instant ARRONDI à l'heure : 23h40 arrondi = « vers 0h » du jour
 * suivant (et non « vers 0h » du jour même, ce qui ferait arriver le film 23 h trop tôt).
 */
export function arriveeParis(heureArriveeISO, approx) {
  const t = new Date(heureArriveeISO);
  if (!heureArriveeISO || isNaN(t.getTime())) return null;
  const parts = (d) => Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value])
  );
  if (!approx) {
    const p = parts(t);
    return { jour: p.year + "-" + p.month + "-" + p.day, heure: p.hour + "h" + p.minute };
  }
  const p = parts(new Date(Math.round(t.getTime() / 3600000) * 3600000));
  return { jour: p.year + "-" + p.month + "-" + p.day, heure: "vers " + p.hour + "h" };
}

/**
 * V1.2 (21/12/2026) -- jour et heure de départ en heure de Paris, à partir de
 * l'instant calculé par prime.js (heure de lecture de la page + délai affiché).
 * Rend null si l'instant est absent/invalide. approx = Prime n'a donné que des
 * heures rondes ("35 heures") : l'heure est alors arrondie et préfixée "vers".
 */
export function departParis(heureRetraitISO, approx) {
  const t = new Date(heureRetraitISO);
  if (!heureRetraitISO || isNaN(t.getTime())) return null;
  const parts = (d) => Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value])
  );
  const exact = parts(t);
  const jour = exact.year + "-" + exact.month + "-" + exact.day;
  if (!approx) return { jour: jour, heure: exact.hour + "h" + exact.minute };
  // Arrondi à l'heure la plus proche (le jour est celui de l'heure exacte).
  const arrondi = parts(new Date(Math.round(t.getTime() / 3600000) * 3600000));
  return { jour: jour, heure: "vers " + arrondi.hour + "h" };
}

export function construireLigne(resultat, controleLe, maintenant) {
  const idFilm = String(resultat.idFilm || "").trim();
  if (!idFilm) return null;

  const statutPrime = String(resultat.statutPrime || "").trim();

  if (resultat.statutControle === "DATE_DETECTEE") {
    const jours = Math.round(Number(resultat.joursRestants));
    if (!Number.isFinite(jours) || jours < 0 || jours > 60) {
      return [
        idFilm,
        "Valeur joursRestants invalide reçue de prime.js (" + resultat.joursRestants + ")",
        "", "", controleLe, "AUCUNE_ALERTE", statutPrime, "",
      ];
    }

    const dateRetrait = new Date(maintenant);
    dateRetrait.setDate(dateRetrait.getDate() + jours);

    // V1.2 : délai en heures -> vrai jour (Paris) et heure de départ. Le message et
    // JoursRestants (arrondis) ne changent pas, donc la validation d'Apps Script
    // reste identique (l'écart jour/arrondi ne dépasse jamais 1). Si le jour calculé
    // s'éloigne de plus d'1 jour de l'ancien calcul : repli sur l'ancien calcul.
    let jourRetrait = formaterDateISO(dateRetrait);
    let heureRetrait = "";
    const depart = departParis(resultat.heureRetraitISO, !!resultat.heureRetraitApprox);
    if (depart) {
      const ecart = Math.abs(Date.parse(depart.jour) - Date.parse(jourRetrait)) / 86400000;
      if (ecart <= 1) {
        jourRetrait = depart.jour;
        heureRetrait = depart.heure;
      }
    }

    return [
      idFilm,
      "Quitte Prime Video dans " + jours + (jours === 1 ? " jour" : " jours"),
      jours,
      jourRetrait,
      controleLe,
      "DATE_DETECTEE",
      statutPrime,
      heureRetrait,
    ];
  }

  // NOUVEAU (23/09/2026) -- symétrique de DATE_DETECTEE ci-dessus, mais
  // pour une fiche BIENTOT_DISPONIBLE (pas encore sortie) plutôt qu'une
  // fiche sur le départ. Réutilise volontairement les mêmes colonnes
  // JoursRestants/DateRetraitDetectee (génériques en pratique -- leur
  // sens réel dépend uniquement de StatutControle) plutôt que d'ajouter
  // 2 colonnes de plus au bloc N:T déjà réservé.
  if (resultat.statutControle === "ARRIVEE_DETECTEE") {
    const jours = Math.round(Number(resultat.joursAvantDisponible));
    if (!Number.isFinite(jours) || jours < 0 || jours > 60) {
      return [
        idFilm,
        "Valeur joursAvantDisponible invalide reçue de prime.js (" + resultat.joursAvantDisponible + ")",
        "", "", controleLe, "AUCUNE_ALERTE", statutPrime, "",
      ];
    }

    const dateArrivee = new Date(maintenant);
    dateArrivee.setDate(dateArrivee.getDate() + jours);

    // V1.3 : délai en heures -> vrai jour (Paris) et heure d'arrivée. Le message et
    // JoursRestants (arrondis) ne changent pas. Si le jour calculé s'éloigne de plus
    // d'1 jour de l'ancien calcul : repli sur l'ancien calcul (sans heure).
    let jourArrivee = formaterDateISO(dateArrivee);
    let heureArrivee = "";
    const arrivee = arriveeParis(resultat.heureArriveeISO, !!resultat.heureArriveeApprox);
    if (arrivee) {
      const ecart = Math.abs(Date.parse(arrivee.jour) - Date.parse(jourArrivee)) / 86400000;
      if (ecart <= 1) {
        jourArrivee = arrivee.jour;
        heureArrivee = arrivee.heure;
      }
    }

    return [
      idFilm,
      "Disponible sur Prime Video dans " + jours + (jours === 1 ? " jour" : " jours"),
      jours,
      jourArrivee,
      controleLe,
      "ARRIVEE_DETECTEE",
      statutPrime,
      heureArrivee,
    ];
  }

  return [
    idFilm,
    String(resultat.messagePrime || "Aucune alerte de départ détectée"),
    "", "", controleLe, "AUCUNE_ALERTE", statutPrime, "",
  ];
}

async function traiterEcriture(req, res) {
  const { password, resultats } = req.body || {};

  if (password !== process.env.ADD_FILM_PASSWORD) {
    return res.status(401).json({ error: "Mot de passe invalide" });
  }
  if (!Array.isArray(resultats) || resultats.length === 0) {
    return res.status(400).json({ error: "resultats doit être un tableau non vide" });
  }

  const maintenant = new Date();
  const controleLe = formaterHorodatageISO(maintenant);

  const lignes = resultats
    .map((r) => construireLigne(r, controleLe, maintenant))
    .filter(Boolean);

  if (lignes.length === 0) {
    return res.status(400).json({ error: "Aucune ligne valide à écrire (idFilm manquant partout ?)" });
  }

  try {
    const sheets = await getSheetsClient();
    const sheetId = process.env.GOOGLE_SHEET_ID;

    await sheets.spreadsheets.values.clear({
      spreadsheetId: sheetId,
      range: CONTROLE_SHEET_NAME + "!N1:U2000",
    });

    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: CONTROLE_SHEET_NAME + "!N1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [ENTETE, ...lignes] },
    });

    return res.status(200).json({ ok: true, lignesEcrites: lignes.length, controleLe });
  } catch (e) {
    console.error("[controle-prime][write] Erreur écriture Sheet :", e.message);
    return res.status(500).json({ error: "Erreur écriture Google Sheet", details: e.message });
  }
}

async function traiterApplication(req, res) {
  const { password } = req.body || {};
  if (password !== process.env.ADD_FILM_PASSWORD) {
    return res.status(401).json({ error: "Mot de passe invalide" });
  }

  const url = process.env.ENRICH_WEBHOOK_URL;
  const secret = process.env.ENRICH_WEBHOOK_SECRET;
  if (!url || !secret) {
    return res.status(500).json({ error: "ENRICH_WEBHOOK_URL/SECRET non configurés côté Vercel" });
  }

  const resultat = await appelerWebhookAvecReessai(url, { secret: secret, action: "appliquerControlePrime" });
  if (!resultat.ok) {
    return res.status(502).json({ error: "Le webhook Apps Script a échoué après " + resultat.tentative + " tentative(s) : " + resultat.error });
  }
  return res.status(200).json({ ok: true, resume: resultat.corps.resume });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const corps = req.body || {};
  if (corps.action === "apply") return traiterApplication(req, res);
  return traiterEcriture(req, res);
}

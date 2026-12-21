// lib/suggestions.js -- suggestions quotidiennes ("Pour toi"), CinéMaison V2
// Créé le 19/10/2026.
//
// Module appelé par api/get-films.js (Vercel Hobby plafonne à 12 fonctions et
// le projet est déjà au maximum : on ne crée donc PAS de nouvelle fonction).
//
//   GET  /api/get-films?suggestions=1[&enrichir=mail]
//        -> { items, parPlateforme, aujourdhui, aEnrichir }
//        Cherche aussi quelques notes Letterboxd manquantes (les titres du
//        mail d'abord) et les mémorise dans l'onglet SUGGESTIONS.
//
//   GET  /api/get-films?s=lien&a=AJ|PI|NA&k=<cle>&p=<plateforme>&t=<signature>
//        -> page de confirmation (RIEN n'est fait au simple chargement : les
//           antivirus / lecteurs de mail ouvrent parfois les liens seuls).
//   POST (même adresse) -> exécute l'action après clic sur "Valider".
//
// V1.1 (21/12/2026) : les notes Letterboxd des suggestions n'étaient JAMAIS trouvées
// (0 sur 999) : la recherche passait par letterboxd.com/tmdb/<id>/, adresse que
// Letterboxd bloque partout. Elle devine maintenant /film/<titre>/ (titres anglais,
// originaux et français + année, comme pour les fiches de la bibliothèque) et vérifie
// que le numéro TMDb de la page est bien celui de la suggestion. Un film introuvable
// est mémorisé « PAS DE LETTERBOXD » (le mail garde alors la note TMDb).
//
// Variable d'environnement Vercel à créer :
//   SUGGESTIONS_LINK_SECRET  (même valeur que la ligne SuggestionsSecretLiens
//                             de l'onglet CONFIG)

import crypto from "crypto";
import { lireLetterboxd } from "./letterboxd.js";
import { candidatsLetterboxd } from "./letterboxd-slugs.js";
import addFilm from "../api/add-film.js";
import { avisSurSuggestion, avisValide } from "./avis.js";

const FEUILLE = "SUGGESTIONS";
const FEUILLE_RETOURS = "SUGGESTIONS_RETOURS";

const ACTIONS = {
  AJ: { verdict: "AJOUTE", libelle: "Ajouter à CinéMaison" },
  PI: { verdict: "PAS_INTERESSE", libelle: "Pas intéressé" },
  NA: { verdict: "N_AIME_PAS", libelle: "N'aime pas" },
  DV: { verdict: "DEJA_VU", libelle: "Déjà vu" },
};

// Même échelle que l'app (App.jsx, AVIS_NIVEAUX) : emoji, nom et tranche d'étoiles Letterboxd.
const NIVEAUX_AVIS = [
  [1, "👎", "J'aime pas", "0,5 – 1 ★"], [2, "😐", "Neutre", "1,5 – 2 ★"], [3, "🙂", "J'aime bien", "2,5 – 3 ★"],
  [4, "😍", "J'adore", "3,5 – 4 ★"], [5, "🤩", "Coup de cœur", "4,5 – 5 ★"],
];

/* ------------------------------ outils ------------------------------ */

function aujourdhuiParis() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ
}

function isoDate(v) {
  const s = String(v || "").trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return "";
}

function lettreColonne(i) {
  let n = i + 1, t = "";
  while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); }
  return t;
}

function echapper(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function signature(action, cle, plateforme, secret) {
  return crypto.createHmac("sha256", secret).update(`${action}|${cle}|${plateforme}`).digest("hex").slice(0, 20);
}

function signatureValide(action, cle, plateforme, recue, secret) {
  const attendue = Buffer.from(signature(action, cle, plateforme, secret));
  const fournie = Buffer.from(String(recue || ""));
  return attendue.length === fournie.length && crypto.timingSafeEqual(attendue, fournie);
}

async function lireOnglets(sheets, sheetId) {
  const rep = await sheets.spreadsheets.values.batchGet({
    spreadsheetId: sheetId,
    ranges: [`${FEUILLE}!A1:Z`, `${FEUILLE_RETOURS}!A1:F`, "CONFIG!A1:C"],
  });
  const [sug, ret, conf] = (rep.data.valueRanges || []).map((v) => v.values || []);
  const entetes = (sug && sug[0]) || [];
  const lignes = (sug || []).slice(1).map((r, n) => {
    const o = { _ligne: n + 2 };
    entetes.forEach((h, i) => { o[h] = r[i] !== undefined ? r[i] : ""; });
    o.PremiereVue = isoDate(o.PremiereVue);
    return o;
  }).filter((o) => o.Titre);
  const retours = new Set((ret || []).slice(1).map((r) => String(r[0] || "")));
  let parPlateforme = 10;
  (conf || []).forEach((r) => {
    if (String(r[0]).trim() === "SuggestionsParPlateforme") parPlateforme = parseInt(r[1], 10) || 10;
  });
  return { entetes, lignes, retours, parPlateforme };
}

async function ajouterRetour(sheets, sheetId, verdict, ligne) {
  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: `${FEUILLE_RETOURS}!A:F`,
    valueInputOption: "RAW",
    requestBody: {
      values: [[String(ligne.Cle), verdict, aujourdhuiParis(), ligne.Titre || "", ligne.Type || "", ligne.Genres || ""]],
    },
  });
}

/* --------------------------- point d'entrée ------------------------- */

export async function traiterSuggestions(req, res, sheets, sheetId) {
  if (req.query.s === "lien") return traiterLien(req, res, sheets, sheetId);
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée" });
  return servirListe(req, res, sheets, sheetId);
}

/* ----------------------------- la liste ----------------------------- */

const NON_LATIN = /[Ͱ-᷿⺀-꓏가-퟿豈-﫿]/;
const CACHE_TITRES = new Map();
export const SANS_LETTERBOXD = "PAS DE LETTERBOXD";

/** Titres anglais / originaux / alternatifs d'un film (TMDb), [] si indisponible. */
async function titresTmdb_(tmdbId) {
  const apiKey = process.env.TMDB_API_KEY;
  const id = String(tmdbId || "").replace(/\D/g, "");
  if (!apiKey || !id) return [];
  if (CACHE_TITRES.has(id)) return CACHE_TITRES.get(id);
  const base = "https://api.themoviedb.org/3/movie/" + id;
  const titres = [];
  const ajouter = (t) => {
    const v = String(t || "").trim();
    if (v && !NON_LATIN.test(v) && !titres.some((x) => x.toLowerCase() === v.toLowerCase())) titres.push(v);
  };
  try {
    const [en, alt] = await Promise.all([
      fetch(base + "?api_key=" + apiKey + "&language=en-US").then((r) => (r.ok ? r.json() : null)),
      fetch(base + "/alternative_titles?api_key=" + apiKey).then((r) => (r.ok ? r.json() : null)),
    ]);
    if (en) { ajouter(en.title); ajouter(en.original_title); }
    const liste = (alt && (alt.titles || alt.results)) || [];
    for (const pays of ["US", "GB", "CA", "AU"]) liste.filter((x) => x.iso_3166_1 === pays).forEach((x) => ajouter(x.title));
  } catch (e) { return []; }
  const res = titres.slice(0, 5);
  if (CACHE_TITRES.size > 500) CACHE_TITRES.clear();
  if (res.length) CACHE_TITRES.set(id, res);
  return res;
}

/**
 * Cherche la note Letterboxd d'un film de l'onglet. Rend :
 *   { note }  trouvée (ou "PAS DE NOTE" si la page existe sans note) ;
 *   { introuvable: true }  aucune page /film/ ne correspond (à mémoriser) ;
 *   null  indécis (blocage, réseau, temps écoulé) -> on réessaiera plus tard.
 * Une page n'est acceptée que si son numéro TMDb est celui de la suggestion.
 */
export async function chercherNoteLetterboxd(o, limiteMs) {
  const titres = (await titresTmdb_(o.TMDbID)).concat([String(o.Titre || "")]);
  const candidats = candidatsLetterboxd(titres.filter(Boolean), o.Annee).slice(0, 10);
  let indecis = false;
  for (const c of candidats) {
    if (Date.now() > limiteMs) { indecis = true; break; }
    let r;
    try { r = await lireLetterboxd(c.url); } catch (e) { indecis = true; break; }
    if (r && r.ok) {
      if (String(r.tmdbId) === String(o.TMDbID).trim() && r.tmdbType !== "tv") return { note: String(r.note) };
      continue; // autre film (même titre) : candidat suivant
    }
    if (/HTTP 404/.test((r && r.reason) || "")) continue; // cette adresse n'existe pas
    indecis = true; // blocage / réseau : inutile d'insister
    break;
  }
  return indecis ? null : { introuvable: true };
}

async function servirListe(req, res, sheets, sheetId) {
  const { entetes, lignes, retours, parPlateforme } = await lireOnglets(sheets, sheetId);
  const items = lignes.filter((o) => !retours.has(String(o.Cle)));

  // Notes Letterboxd : cherchées ici (Vercel) car Apps Script est bloqué par
  // Letterboxd, puis mémorisées dans l'onglet pour ne pas les relire.
  // Films uniquement (Letterboxd ne gère pas les séries). Une poignée par
  // appel, titres du mail d'abord puis les mieux classés, temps limité.
  const colNote = entetes.indexOf("NoteLetterboxd");
  let aEnrichir = 0;
  if (colNote >= 0) {
    const manque = (o) => o.Type === "Film" && o.TMDbID && !String(o.NoteLetterboxd || "").trim();
    const parCle = new Map();
    items.filter(manque).forEach((o) => { if (!parCle.has(o.Cle)) parCle.set(o.Cle, o); });
    const ordre = [...parCle.values()].sort((a, b) => {
      const ma = a.DansMail === "OUI" ? 1 : 0, mb = b.DansMail === "OUI" ? 1 : 0;
      if (ma !== mb) return mb - ma;
      return (parseFloat(b.Score) || 0) - (parseFloat(a.Score) || 0);
    });
    const lot = ordre.slice(0, 6);
    const trouvees = new Map();
    if (lot.length) {
      const limite = Date.now() + 6000;
      const lecture = Promise.all(lot.map(async (o) => {
        try {
          const r = await chercherNoteLetterboxd(o, limite);
          if (r && r.note) trouvees.set(o.Cle, r.note);
          else if (r && r.introuvable) trouvees.set(o.Cle, SANS_LETTERBOXD);
        } catch (e) { /* on réessaiera au prochain appel */ }
      }));
      await Promise.race([lecture, new Promise((ok) => setTimeout(ok, 6500))]);

      if (trouvees.size) {
        const concernees = items.filter((o) => trouvees.has(o.Cle));
        concernees.forEach((o) => { o.NoteLetterboxd = trouvees.get(o.Cle); });
        try {
          await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: sheetId,
            requestBody: {
              valueInputOption: "RAW",
              data: concernees.map((o) => ({
                range: `${FEUILLE}!${lettreColonne(colNote)}${o._ligne}`,
                values: [[o.NoteLetterboxd]],
              })),
            },
          });
        } catch (e) { console.error("[suggestions] mémorisation des notes impossible :", e.message); }
      }
    }
    // Combien de titres DU MAIL attendent encore leur note (pour Apps Script)
    const restants = new Set();
    items.forEach((o) => {
      if (o.DansMail === "OUI" && manque(o) && !trouvees.has(o.Cle)) restants.add(o.Cle);
    });
    aEnrichir = restants.size;
  }

  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    items: items.map((o) => { const { _ligne, ...reste } = o; return reste; }),
    parPlateforme,
    aujourdhui: aujourdhuiParis(),
    aEnrichir,
  });
}

/* --------------------- liens du mail (confirmation) ------------------ */

function pageHtml(titre, corps) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${echapper(titre)}</title>
<style>
body{margin:0;background:#14110f;color:#f1e9dc;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center}
.c{max-width:420px;width:100%;margin:16px;padding:28px 24px;background:#1f1a16;border:1px solid #3a322a;border-radius:16px;text-align:center}
h1{font-size:20px;margin:0 0 10px}p{color:#cbbfae;font-size:15px;line-height:1.4}
button,a.b{display:inline-block;margin-top:14px;padding:12px 28px;border:0;border-radius:24px;background:#e0a03b;color:#14110f;font-size:16px;font-weight:bold;text-decoration:none;cursor:pointer}
.s{font-size:12px;color:#8b7f70}
.av{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:14px}.av label{flex:1;cursor:pointer}.av input{position:absolute;opacity:0}
.av span{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 0 8px;border:1px solid #3a322a;border-radius:12px;font-size:22px;line-height:1}
.av small{font-size:10px;color:#a89c8a;font-family:monospace;text-align:center;line-height:1.2}
.av small.r{font-size:9px;color:#8b7f70}
.av input:checked+span{border-color:#c9a66b;background:#2a2218}.av input:checked+span small{color:#f1e9dc}
</style></head><body><div class="c">${corps}</div></body></html>`;
}

function envoyerPage(res, code, titre, corps) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  return res.status(code).send(pageHtml(titre, corps));
}

async function traiterLien(req, res, sheets, sheetId) {
  const secret = process.env.SUGGESTIONS_LINK_SECRET;
  const { a, k, p, t } = req.query;
  const action = ACTIONS[a];

  if (!secret) return envoyerPage(res, 500, "Lien indisponible", "<h1>Lien indisponible</h1><p>La clé secrète n'est pas configurée sur le serveur.</p>");
  if (!action || !k || !p || !signatureValide(a, k, p, t, secret)) {
    return envoyerPage(res, 403, "Lien invalide", "<h1>Lien invalide</h1><p>Ce lien n'est pas valide ou a été modifié.</p>");
  }

  const { lignes, retours } = await lireOnglets(sheets, sheetId);
  const ligne = lignes.find((o) => String(o.Cle) === k && String(o.Plateforme) === p)
    || lignes.find((o) => String(o.Cle) === k);

  if (retours.has(k)) {
    return envoyerPage(res, 200, "Déjà traité", `<h1>Déjà traité</h1><p>${echapper(ligne ? ligne.Titre : "Ce titre")} a déjà reçu une réponse.</p><a class="b" href="/?vue=suggestions">Ouvrir Pour toi</a>`);
  }
  if (!ligne) {
    return envoyerPage(res, 200, "Plus dans la liste", `<h1>Plus dans la liste</h1><p>Cette suggestion n'est plus proposée.</p><a class="b" href="/?vue=suggestions">Ouvrir Pour toi</a>`);
  }

  // GET = simple confirmation. Rien n'est enregistré.
  if (req.method !== "POST") {
    const qs = new URLSearchParams({ s: "lien", a, k, p, t }).toString();
    if (a === "DV") {
      const cases = NIVEAUX_AVIS.map(([n, e, l, plage]) =>
        `<label><input type="radio" name="avis" value="${n}"${n === 2 ? " checked" : ""}><span>${e}<small class="n">${echapper(l)}</small><small class="r">${echapper(plage)}</small></span></label>`).join("");
      return envoyerPage(res, 200, "Déjà vu",
        `<h1>Ton avis ?</h1>
         <p><b>${echapper(ligne.Titre)}</b> (${echapper(ligne.Annee)})</p>
         <form method="POST" action="/api/get-films?${echapper(qs)}"><div class="av">${cases}</div>
         <button type="submit">Enregistrer mon avis</button></form>
         <p class="s">Ça ne l'ajoute pas à CinéMaison. Tu peux fermer cette page pour annuler.</p>`);
    }
    return envoyerPage(res, 200, action.libelle,
      `<h1>${echapper(action.libelle)} ?</h1>
       <p><b>${echapper(ligne.Titre)}</b> (${echapper(ligne.Annee)}) · ${echapper(ligne.Plateforme)}</p>
       <form method="POST" action="/api/get-films?${echapper(qs)}"><button type="submit">Valider</button></form>
       <p class="s">Tu peux fermer cette page pour annuler.</p>`);
  }

  // POST = exécution
  if (a === "DV") {
    let corps = req.body;
    if (typeof corps === "string") corps = Object.fromEntries(new URLSearchParams(corps));
    const note = avisValide(corps && corps.avis);
    if (!note) return envoyerPage(res, 400, "Avis manquant", `<h1>Avis manquant</h1><p>Choisis un avis puis valide.</p>`);
    try {
      await avisSurSuggestion(sheets, sheetId, {
        cle: ligne.Cle, titre: ligne.Titre, annee: ligne.Annee, type: ligne.Type, genres: ligne.Genres, tmdbId: ligne.TMDbID,
      }, note);
    } catch (e) {
      return envoyerPage(res, 500, "Enregistrement impossible", `<h1>Enregistrement impossible</h1><p>${echapper(e.message)}</p>`);
    }
    const nom = (NIVEAUX_AVIS.find((x) => x[0] === note) || [])[2] || "";
    return envoyerPage(res, 200, "Fait",
      `<h1>C'est fait ✓</h1><p>Avis enregistré pour <b>${echapper(ligne.Titre)}</b> : ${echapper(nom.toLowerCase())}.</p><a class="b" href="/?vue=suggestions">Ouvrir Pour toi</a>`);
  }
  if (a === "AJ") {
    const faux = {
      method: "POST", headers: {},
      body: {
        password: process.env.ADD_FILM_PASSWORD,
        titre: ligne.Titre, annee: String(ligne.Annee || ""), plateforme: ligne.Plateforme,
        type: ligne.Type || "Film",
      },
    };
    let code = 200, charge = null;
    const fausseRep = { setHeader() {}, status(c) { code = c; return fausseRep; }, json(o) { charge = o; return fausseRep; }, end() { return fausseRep; }, send(o) { charge = o; return fausseRep; } };
    await addFilm(faux, fausseRep);
    if (code >= 400) {
      return envoyerPage(res, 500, "Ajout impossible",
        `<h1>Ajout impossible</h1><p>${echapper((charge && (charge.error || charge.details)) || "Erreur serveur")}</p><a class="b" href="/?vue=suggestions">Ouvrir Pour toi</a>`);
    }
  }
  await ajouterRetour(sheets, sheetId, action.verdict, ligne);

  const message = a === "AJ" ? "ajouté à CinéMaison" : a === "NA" ? "noté : je proposerai moins de ce genre" : "masqué";
  return envoyerPage(res, 200, "Fait",
    `<h1>C'est fait ✓</h1><p><b>${echapper(ligne.Titre)}</b> : ${message}.</p><a class="b" href="/?vue=suggestions">Ouvrir Pour toi</a>`);
}

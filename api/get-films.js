import { google } from "../lib/google.js";
import { traiterSuggestions } from "../lib/suggestions.js";
import { lireAvis, trouverFilm } from "../lib/avis.js";

// Colonnes qu'on expose au front pour l'instant (sous-ensemble des 53
// colonnes du Sheet — on élargira au fil du développement des écrans).
// Exporté (12/09/2026, point 6) pour le test de cohérence avec
// HEADER_TO_CAMEL -- voir tests-get-films.js.
export const EXPOSED_COLUMNS = [
  "ID", "Titre", "Annee", "Plateforme", "Duree", "DateDisponibilite", "Type",
  "StatutAcces", "TypeConfirme",
  "Genre", "GenrePrincipal", "Benoit", "Romy", "À deux", "En famille",
  "Affiche", "NoteTMDb", "Casting", "Réalisateur", "Synopsis",
  "NoteLetterboxd", "VotesLetterboxd", "URLLetterboxd", "DateDisponibiliteAuto", "HeureDisponibiliteAuto",
  "URLBandeAnnonce", "TMDbID", "TMDbSerie", "IMDbID", "CanalContentId", "URLPlateforme",
  "TitreOriginal", "Langue", "DateArrivee",
];

// V1.1 (08/09/2026) : mode léger (?leger=1) utilisé par prime.js, qui
// n'a besoin que de ces 5 champs pour faire correspondre un titre Prime
// à un ID CinéMaison. Renvoyer Synopsis/Casting/Affiche pour chacune des
// 1000+ fiches à chaque scraping Prime alourdissait beaucoup la réponse
// pour rien -- probable facteur aggravant des coupures réseau (ECONNRESET)
// rencontrées le 08/09/2026 sur une connexion moins stable.
// MODIFIÉ (24/09/2026) -- "Type" ajouté : nécessaire pour que les
// collecteurs puissent repérer une fiche existante mal étiquetée
// Film/Série (comparaison avec le contenu réel de la page -- voir
// estSerie dans prime.js/netflix.js/disney.js). Un seul champ texte
// de plus, coût négligeable sur le volume déjà transmis en mode léger.
// MODIFIÉ (27/09/2026) -- "TypeConfirme" ajouté : un mail "Type
// possiblement incohérent" peut se tromper (détection en défaut, pas
// la fiche -- ex. "Surveillant!"/"Nine Perfect Strangers", confirmées
// séries à la main par Ben). "Confirmer le Type actuel" (voir
// api/confirm.js, page=confirmerTypeActuel) pose ce drapeau sans
// changer Type -- les collecteurs sautent alors la comparaison pour
// cette fiche, au lieu de re-signaler le même faux positif à chaque run.
// 26/11/2026 : + HorsListeCanal (lecture seule), pour que canal.js sache qu'une fiche
// "gardée hors de Ma Liste" réapparaît dans Ma Liste et l'en sorte.
const EXPOSED_COLUMNS_LEGER = ["ID", "Titre", "Annee", "Plateforme", "Duree", "Type", "TypeConfirme", "CanalContentId", "HorsListeCanal"];

async function getSheetsClient() {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY);
  const auth = new google.auth.GoogleAuth({
    credentials,
    // MODIFIÉ (18/10/2026) : droit d'écriture ajouté UNIQUEMENT pour mémoriser
    // les notes Letterboxd des suggestions (onglet SUGGESTIONS). La lecture
    // des fiches (Films) reste inchangée.
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

export default async function handler(req, res) {
  // NOUVEAU (19/10/2026) -- ?avis=1&id=FILM123 : avis actuel (1 à 5, ou null)
  // d'une fiche gardée, pour le bouton "Mon avis" de la fiche détaillée.
  if (req.method === "GET" && req.query && req.query.avis === "1" && req.query.id) {
    try {
      const sheets = await getSheetsClient();
      const sheetId = process.env.GOOGLE_SHEET_ID;
      const film = await trouverFilm(sheets, sheetId, String(req.query.id));
      const avis = film ? await lireAvis(sheets, sheetId, film) : null;
      return res.status(200).json({ avis });
    } catch (e) {
      console.error("[avis]", e);
      return res.status(500).json({ error: "Avis indisponible", details: e.message });
    }
  }

  // NOUVEAU (19/10/2026) -- suggestions quotidiennes ("Pour toi") : servies
  // par ce même point d'entrée car Vercel Hobby plafonne à 12 fonctions et le
  // projet est déjà au maximum. Toute la logique est dans lib/suggestions.js
  // (un module, pas une fonction supplémentaire).
  //   ?suggestions=1        -> liste des suggestions (+ notes Letterboxd)
  //   ?s=lien&a=..&k=..     -> page de confirmation d'un lien du mail (GET)
  //                            et exécution après clic sur "Valider" (POST)
  if (req.query && (req.query.suggestions === "1" || req.query.s === "lien")) {
    try {
      const sheets = await getSheetsClient();
      return await traiterSuggestions(req, res, sheets, process.env.GOOGLE_SHEET_ID);
    } catch (e) {
      console.error("[suggestions]", e);
      return res.status(500).json({ error: "Suggestions indisponibles", details: e.message });
    }
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  try {
    const sheets = await getSheetsClient();
    const sheetId = process.env.GOOGLE_SHEET_ID;

    // On lit toute la feuille "Films" (en-têtes + lignes)
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: "Films!A1:ZZ",
    });

    const rows = response.data.values || [];
    if (rows.length < 2) return res.status(200).json([]);

    const modeLeger = req.query.leger === "1";
    const colonnes = modeLeger ? EXPOSED_COLUMNS_LEGER : EXPOSED_COLUMNS;

    const headers = rows[0];
    const columnIndexes = colonnes.map((col) => headers.indexOf(col));

    const films = rows.slice(1).map((row) => {
      const film = {};
      colonnes.forEach((col, i) => {
        const idx = columnIndexes[i];
        film[toCamelCase(col)] = idx >= 0 ? row[idx] || null : null;
      });
      return film;
    }).filter((f) => f.titre); // ignore les lignes vides

    // Cache très court côté CDN Vercel (10s) — juste assez pour absorber
    // les rafales de requêtes (plusieurs onglets ouverts en même temps),
    // sans retarder l'apparition d'un ajout/modif récent. Les 5 minutes
    // d'origine causaient un délai perceptible après chaque ajout.
    res.setHeader("Cache-Control", "s-maxage=10, stale-while-revalidate=30");
    return res.status(200).json(films);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Impossible de lire le Google Sheet", details: e.message });
  }
}

// Exporté (12/09/2026, point 6 du plan de fiabilisation) uniquement
// pour permettre un test automatisé de cohérence avec EXPOSED_COLUMNS
// -- voir tests-get-films.js. N'importe quelle colonne renommée ici
// mais absente d'EXPOSED_COLUMNS ne sera JAMAIS envoyée à l'app, en
// silence (bug réel constaté le 12/09/2026 avec CanalContentId).
export const HEADER_TO_CAMEL = {
  ID: "id", Titre: "titre", Annee: "annee", Plateforme: "plateforme",
  Duree: "duree", DateDisponibilite: "dateManuelle", Type: "type",
  // NOUVEAU (19/09/2026) -- Phase D du chantier "Séparer Catégorie et
  // Statut dans Type" : StatutAcces porte désormais Inclus/VOD/Indispo/
  // Bientôt disponible/Abonnement complémentaire, Type ne garde plus
  // que Film/Série/Documentaire/Spectacle. Peut être vide pour une
  // fiche jamais retouchée depuis la migration (Phase C) -- équivaut
  // alors à "Inclus", à traiter comme tel côté App.jsx plutôt que
  // d'écrire "Inclus" partout rétroactivement.
  StatutAcces: "statutAcces",
  TypeConfirme: "typeConfirme",
  Genre: "genre", GenrePrincipal: "genrePrincipal", Benoit: "benoit",
  Romy: "romy", "À deux": "aDeux", "En famille": "enFamille",
  Affiche: "affiche", NoteTMDb: "noteTMDb", Casting: "casting",
  Réalisateur: "realisateur", Synopsis: "synopsis",
  NoteLetterboxd: "noteLetterboxd", VotesLetterboxd: "votesLetterboxd",
  URLLetterboxd: "urlLetterboxd", DateDisponibiliteAuto: "dateAuto", HeureDisponibiliteAuto: "heureAuto",
  TMDbID: "tmdbId", TMDbSerie: "tmdbSerie", IMDbID: "imdbId",
  CanalContentId: "canalContentId", URLPlateforme: "urlPlateforme",
  TitreOriginal: "titreOriginal", Langue: "langue", DateArrivee: "dateArrivee",
  URLBandeAnnonce: "urlBandeAnnonce",
};

function toCamelCase(header) {
  return HEADER_TO_CAMEL[header] || header;
}


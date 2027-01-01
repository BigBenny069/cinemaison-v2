import { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { SlidersHorizontal, LayoutGrid, List, Moon, Menu, Shuffle, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Pencil, Trash2, Star, Film, Clock, X, Search, Rocket, Minus, Plus, Check, RefreshCw, ExternalLink, Info, PlusCircle, CalendarDays, Play, Maximize2, Volume2, VolumeX, Popcorn } from "lucide-react";
import { looksLikeLetterboxdLink, pickBestTmdbMatch } from "../lib/letterboxd-lien.js";
import { poidsCeSoir, tirerPondere, vuesNettoyer, vuesAjouter } from "../lib/explorer-outils.js";

/* ------------------------------------------------------------------ */
/* THÈMES — deux palettes disponibles, sélectionnables dans Réglages.  */
/* T et F sont volontairement des `let` (pas `const`) : changer de     */
/* thème mute leurs propriétés en place plutôt que de les remplacer,   */
/* pour que tous les composants (qui lisent T.xxx / F.xxx au moment du */
/* rendu) captent la nouvelle valeur sans avoir besoin d'un Context.   */
/* ------------------------------------------------------------------ */
const THEMES = {
  ticket: {
    label: "Ticket de cinéma",
    groupe: "Originaux",
    colors: {
      bg: "#14100C",
      surface: "#1F1912",
      surfaceRaised: "#2A2216",
      accent: "#C58D29",
      accentSoft: "#3A2C13",
      accentSecondary: "#56929F",
      accentSecondarySoft: "#16262A",
      // NOUVEAU (19/09/2026) -- manquait dans ce thème (et 2 autres,
      // bleu/salle) : badge "Abonnement complémentaire" (StatutAcces)
      // en rendait la couleur invalide. Distinct de l'accent existant
      // (#C58D29, déjà doré) pour rester lisible côte à côte.
      gold: "#E8B33D",
      cream: "#F3EEE3",
      muted: "#9C9284",
      mutedDim: "#6B6355",
      line: "#332B22",
      alert: "#B85C4A",
      alertSoft: "#2E1A15",
      radius: 16,
      radiusSm: 8,
      shadow: "none",
      borderWidth: 1,
    },
    fonts: { marquee: "'Bebas Neue', sans-serif", serif: "'Source Serif 4', serif", mono: "'IBM Plex Mono', monospace" },
  },
  bleu: {
    label: "Bleu moderne",
    groupe: "Originaux",
    colors: {
      bg: "#0B0E14",
      surface: "#131720",
      surfaceRaised: "#1B212C",
      accent: "#3D7DFF",
      accentSoft: "#152244",
      accentSecondary: "#7FB4FF",
      accentSecondarySoft: "#16223F",
      // NOUVEAU (19/09/2026) -- voir la note complète dans le thème
      // "ticket" plus haut -- même correctif, manquait ici aussi.
      gold: "#F2B33D",
      cream: "#EDEFF3",
      muted: "#7C8494",
      mutedDim: "#4E5666",
      line: "#1F2530",
      alert: "#E85D6E",
      alertSoft: "#301A20",
      radius: 16,
      radiusSm: 8,
      shadow: "none",
      borderWidth: 1,
    },
    fonts: { marquee: "'Sora', sans-serif", serif: "'Source Serif 4', serif", mono: "'IBM Plex Mono', monospace" },
  },
  affiche: {
    label: "Affiche de festival",
    groupe: "Signature",
    colors: {
      bg: "#F2F0E8",
      surface: "#FFFFFF",
      surfaceRaised: "#F0F0EA",
      accent: "#00D9C0",
      accentSoft: "#FF7A1A",
      accentSecondary: "#2F6BFF",
      accentSecondarySoft: "#FFF1DC",
      gold: "#FFD400",
      cream: "#0D0D0D",
      muted: "#0D0D0DB3",
      mutedDim: "#0D0D0D80",
      line: "#0D0D0D33",
      alert: "#FF7A1A",
      alertSoft: "#FFE9D6",
      radius: 0,
      radiusSm: 0,
      shadow: "4px 4px 0 #0D0D0D",
      borderWidth: 3,
    },
    fonts: { marquee: "'Archivo Black', sans-serif", serif: "'Source Serif 4', serif", mono: "'IBM Plex Mono', monospace" },
  },
  salle: {
    label: "Salle privée",
    groupe: "Signature",
    colors: {
      bg: "#1B1720",
      surface: "#241F2C",
      surfaceRaised: "#2E2836",
      accent: "#C9A876",
      accentSoft: "#3A3226",
      accentSecondary: "#8E7F9E",
      accentSecondarySoft: "#332C42",
      // NOUVEAU (19/09/2026) -- voir la note complète dans le thème
      // "ticket" plus haut -- même correctif, manquait ici aussi.
      gold: "#D9B65C",
      cream: "#F0EAE2",
      muted: "#A69AAE",
      mutedDim: "#6E637A",
      line: "#332C3D",
      alert: "#C97C6E",
      alertSoft: "#3A2620",
      radius: 20,
      radiusSm: 16,
      shadow: "0 8px 20px rgba(0,0,0,0.35)",
      borderWidth: 1,
    },
    fonts: { marquee: "'Playfair Display', serif", serif: "'Source Serif 4', serif", mono: "'Inter', sans-serif" },
  },
  letterboxd: {
    label: "Letterboxd",
    groupe: "Signature",
    colors: {
      bg: "#14181C",
      surface: "#1C2228",
      surfaceRaised: "#242C33",
      accent: "#00E054",
      accentSoft: "#0F2A1C",
      accentSecondary: "#40BCF4",
      accentSecondarySoft: "#0F222E",
      gold: "#FF8000",
      cream: "#F5F5F5",
      muted: "#8CA3B3",
      mutedDim: "#5A6E7B",
      line: "#2A333A",
      alert: "#FF8000",
      alertSoft: "#2E1F0A",
      radius: 6,
      radiusSm: 4,
      shadow: "none",
      borderWidth: 1,
    },
    fonts: { marquee: "'Inter', sans-serif", serif: "'Source Serif 4', serif", mono: "'IBM Plex Mono', monospace" },
  },
  // ---- Importés de CinéRadar (même mécanisme T/F, purement palette/forme —
  // pas de branche CURRENT_THEME dédiée, rendu par défaut comme Ticket/Bleu) ----
  canalplus: {
    label: "Chaîne Cryptée",
    groupe: "Mises en page réinventées",
    colors: {
      bg: "#0A0A0A",
      surface: "#161616",
      surfaceRaised: "#1E1E1E",
      accent: "#EC1953",
      accentSoft: "rgba(236,25,83,0.14)",
      accentSecondary: "#EC1953",
      accentSecondarySoft: "rgba(236,25,83,0.14)",
      gold: "#EC1953",
      cream: "#F2F2F2",
      muted: "#999999",
      mutedDim: "#666666",
      line: "#232323",
      alert: "#EC1953",
      alertSoft: "rgba(236,25,83,0.14)",
      radius: 10,
      radiusSm: 8,
      shadow: "none",
      borderWidth: 1,
    },
    fonts: { marquee: "'Archivo Black', sans-serif", serif: "'Inter', sans-serif", mono: "'IBM Plex Mono', monospace" },
  },
  springfield: {
    label: "Springfield",
    groupe: "Mises en page réinventées",
    colors: {
      bg: "#FFD23F",
      surface: "#FFFFFF",
      surfaceRaised: "#FFF3B0",
      accent: "#D62828",
      accentSoft: "rgba(214,40,40,0.12)",
      accentSecondary: "#2E5EAA",
      accentSecondarySoft: "rgba(46,94,170,0.12)",
      gold: "#FFD23F",
      cream: "#1A1400",
      muted: "#7a6a2f",
      mutedDim: "#a8975c",
      line: "#1A1400",
      alert: "#D62828",
      alertSoft: "rgba(214,40,40,0.12)",
      radius: 10,
      radiusSm: 8,
      shadow: "none",
      borderWidth: 2,
    },
    fonts: { marquee: "'Simpsonfont', 'Archivo Black', sans-serif", serif: "'Inter', sans-serif", mono: "'IBM Plex Mono', monospace" },
  },
  cacartoon: {
    label: "Ça Cartoon",
    groupe: "Mises en page réinventées",
    colors: {
      bg: "#0D0D0D",
      surface: "#161616",
      surfaceRaised: "#1E1E1E",
      accent: "#E13A2E",
      accentSoft: "rgba(225,58,46,0.14)",
      accentSecondary: "#1B4F9C",
      accentSecondarySoft: "rgba(27,79,156,0.14)",
      accentTertiary: "#4F9A55",
      accentQuaternary: "#8E4B9E",
      gold: "#F4B92A",
      cream: "#F2F2F2",
      muted: "#999999",
      mutedDim: "#666666",
      line: "#262626",
      alert: "#E13A2E",
      alertSoft: "rgba(225,58,46,0.14)",
      radius: 10,
      radiusSm: 8,
      shadow: "none",
      borderWidth: 3,
    },
    fonts: { marquee: "'Archivo Black', sans-serif", serif: "'Inter', sans-serif", mono: "'IBM Plex Mono', monospace" },
  },
  // ---- 4 nouvelles directions : couleurs/police/forme intégrées, les     ----
  // ---- inventions structurelles (grille tuiles, JSON, BD, blobs) restent  ----
  // ---- propres aux aperçus — non reproduites sur tous les écrans ici.    ----
  // ---- "Six Directions" — palette/typo ChatGPT, importées telles quelles
  // (comme les Ambiances CinéRadar : pas de branche CURRENT_THEME dédiée) ----
  popbrutal: {
    label: "Studio Pop Brutal",
    groupe: "Six Directions",
    colors: {
      bg: "#FFF7E8",
      surface: "#FFFFFF",
      surfaceRaised: "#FFF0D2",
      accent: "#FF4B36",
      accentSoft: "#FFD9D2",
      accentSecondary: "#2348FF",
      accentSecondarySoft: "#D6DEFF",
      gold: "#C7FF2E",
      cream: "#090909",
      muted: "#333333",
      mutedDim: "#666666",
      line: "#090909",
      alert: "#FF4B36",
      alertSoft: "#FFD9D2",
      radius: 0,
      radiusSm: 0,
      shadow: "6px 6px 0 #090909",
      borderWidth: 2,
    },
    fonts: { marquee: "'Anton', sans-serif", serif: "'Anton', sans-serif", mono: "'Archivo', sans-serif" },
  },
  // ---- NOUVEAU (19/11/2026) -- thème "Netflix" voulu par Ben : fond noir,
  // rouge, affiches portrait aux coins à peine arrondis, Top 10 à la place de
  // "Ça part bientôt" sur l'accueil (le menu Alertes garde son classement par
  // date), fiche avec onglets Suggestions / Plus de détails. Mise en page
  // dédiée : AccueilNetflix + quelques branches dans FicheDetailScreen. ----
  netflix: {
    label: "Netflix",
    groupe: "Nouveau",
    colors: {
      bg: "#141414",
      surface: "#1F1F1F",
      surfaceRaised: "#2B2B2B",
      accent: "#E50914",
      accentSoft: "#3A0C10",
      accentSecondary: "#B3B3B3",
      accentSecondarySoft: "#262626",
      gold: "#F5C518",
      cream: "#FFFFFF",
      muted: "#B3B3B3",
      mutedDim: "#808080",
      line: "#333333",
      alert: "#E50914",
      alertSoft: "#2A0B0D",
      radius: 4,
      radiusSm: 4,
      shadow: "none",
      borderWidth: 1,
    },
    fonts: { marquee: "'Inter', -apple-system, 'Helvetica Neue', Arial, sans-serif", serif: "'Inter', -apple-system, 'Helvetica Neue', Arial, sans-serif", mono: "'Inter', -apple-system, 'Helvetica Neue', Arial, sans-serif" },
  },
};

let T = { ...THEMES.ticket.colors };
let F = { ...THEMES.ticket.fonts };
let CURRENT_THEME = "ticket"; // nom du thème actif — lu directement par les composants qui ont besoin d'un rendu spécifique (ex: SectionTitle, Poster) au-delà d'un simple changement de couleur/police.

// Applique un thème en mutant T et F en place (voir note ci-dessus).
// Le composant appelant doit ensuite forcer un nouveau rendu (voir
// App() plus bas, qui expose ça via onChangeTheme).
// OPTIMISATION (02/10/2026) -- mêmes familles que l'amorce dans
// index.html (qui ne couvre que le chargement initial, avant React) --
// dupliqué ici volontairement plutôt que partagé, pour garder le
// script d'amorce de index.html totalement autonome (aucune
// dépendance, aucun ralentissement au tout premier affichage). Sert
// uniquement au changement de thème EN DIRECT (Réglages > Thèmes),
// qui ne recharge jamais la page.
const FAMILLES_POLICES_PAR_THEME_V1 = {
  ticket: ["Bebas+Neue", "Source+Serif+4:opsz,wght@8..60,400;8..60,600", "IBM+Plex+Mono:wght@400;500;600;700"],
  bleu: ["Sora:wght@500;600;700;800", "Source+Serif+4:opsz,wght@8..60,400;8..60,600", "IBM+Plex+Mono:wght@400;500;600;700"],
  affiche: ["Archivo+Black", "Source+Serif+4:opsz,wght@8..60,400;8..60,600", "IBM+Plex+Mono:wght@400;500;600;700"],
  salle: ["Playfair+Display:wght@600;700;800", "Source+Serif+4:opsz,wght@8..60,400;8..60,600", "Inter:wght@400;500;600;700;800"],
  letterboxd: ["Inter:wght@400;500;600;700;800", "Source+Serif+4:opsz,wght@8..60,400;8..60,600", "IBM+Plex+Mono:wght@400;500;600;700"],
  canalplus: ["Archivo+Black", "Inter:wght@400;500;600;700;800", "IBM+Plex+Mono:wght@400;500;600;700"],
  springfield: ["Archivo+Black", "Inter:wght@400;500;600;700;800", "IBM+Plex+Mono:wght@400;500;600;700"],
  cacartoon: ["Archivo+Black", "Inter:wght@400;500;600;700;800", "IBM+Plex+Mono:wght@400;500;600;700"],
  popbrutal: ["Anton", "Archivo:wght@600;700;800"],
  netflix: ["Inter:wght@400;500;600;700;800;900", "Oswald:wght@700"],
};
// Le thème initial est déjà chargé par le script d'amorce de
// index.html avant même que ce fichier ne s'exécute -- on le
// pré-marque ici pour ne pas injecter une deuxième balise <link>
// identique au tout premier rendu.
const policesDejaChargees_V1 = new Set([getStoredTheme_()]);
function chargerPolicesDuTheme_(name) {
  if (policesDejaChargees_V1.has(name)) return; // déjà injectées une fois -- le navigateur garde le fichier en cache de toute façon, mais inutile d'ajouter une balise <link> en double
  const familles = FAMILLES_POLICES_PAR_THEME_V1[name];
  if (!familles) return;
  policesDejaChargees_V1.add(name);
  const lien = document.createElement("link");
  lien.rel = "stylesheet";
  lien.href = "https://fonts.googleapis.com/css2?" + familles.map((f) => "family=" + f).join("&") + "&display=swap";
  document.head.appendChild(lien);
}

function applyTheme_(name) {
  const theme = THEMES[name] || THEMES.ticket;
  Object.assign(T, theme.colors);
  Object.assign(F, theme.fonts);
  CURRENT_THEME = THEMES[name] ? name : "ticket";
  try { localStorage.setItem("cinemaison_theme", name); } catch {}
  chargerPolicesDuTheme_(CURRENT_THEME);
}

function getStoredTheme_() {
  try { return localStorage.getItem("cinemaison_theme") || "ticket"; } catch { return "ticket"; }
}

function getStoredNbAccueil_() {
  try {
    const v = parseInt(localStorage.getItem("cinemaison_nbAccueil"), 10);
    // Plus de plafond à 15 — seul un minimum de 1 reste imposé (0 n'aurait
    // aucun sens pour "Ça part bientôt"/"Derniers ajouts").
    return Number.isFinite(v) && v >= 1 ? v : 8;
  } catch { return 8; }
}

/* ------------------------------------------------------------------ */
/* NOTIFICATIONS LOCALES — réglage par appareil (localStorage, comme le */
/* thème ou le compte à rebours). Pas de push serveur : la notification */
/* se déclenche seulement quand l'appli est ouverte/revient au premier  */
/* plan, en vérifiant la bibliothèque à ce moment-là. Une vraie push en */
/* arrière-plan (téléphone fermé) demanderait un backend dédié (clés    */
/* VAPID + service worker + déclencheur côté serveur) — hors scope ici. */
/* ------------------------------------------------------------------ */
function getStoredNotifEnabled_() {
  try { return localStorage.getItem("cinemaison_notif_enabled") === "1"; } catch { return false; }
}
function getStoredNotifSeuil_() {
  try {
    const v = parseInt(localStorage.getItem("cinemaison_notif_seuil"), 10);
    return [2, 5, 10, 15].includes(v) ? v : 5;
  } catch { return 5; }
}
function getLastNotifDate_() {
  try { return localStorage.getItem("cinemaison_notif_last"); } catch { return null; }
}
function setLastNotifDate_(d) {
  try { localStorage.setItem("cinemaison_notif_last", d); } catch {}
}

/* ------------------------------------------------------------------ */
/* RÉSUMÉ QUOTIDIEN PAR EMAIL — stocké localement pour l'affichage/     */
/* édition dans Réglages ; la valeur qui compte vraiment pour l'envoi   */
/* réel vit côté Sheet CONFIG (écrite via le webhook, voir              */
/* 09_WEBHOOK.gs). Contrairement aux notifications locales, ce réglage  */
/* n'est pas propre à cet appareil — mais on n'a pas de route de LECTURE */
/* du Sheet CONFIG, donc l'affichage reflète "ce qui a été envoyé en     */
/* dernier depuis cet appareil", pas une vérité absolue multi-appareils. */
/* ------------------------------------------------------------------ */
function getStoredDigestSettings_() {
  try {
    const raw = localStorage.getItem("cinemaison_digest_settings");
    if (!raw) return { actif: false, seuilJours: 7, destinataires: "" };
    const parsed = JSON.parse(raw);
    return {
      actif: !!parsed.actif,
      seuilJours: Number(parsed.seuilJours) > 0 ? Number(parsed.seuilJours) : 7,
      destinataires: String(parsed.destinataires || ""),
    };
  } catch { return { actif: false, seuilJours: 7, destinataires: "" }; }
}
function setStoredDigestSettings_(v) {
  try { localStorage.setItem("cinemaison_digest_settings", JSON.stringify(v)); } catch {}
}

/* ------------------------------------------------------------------ */
/* ECRITURES PROTÉGÉES — add-film / update-film / delete-film          */
/* Le mot de passe est demandé une seule fois puis mémorisé sur cet    */
/* appareil (localStorage) pour ne pas le retaper à chaque action.     */
/* ------------------------------------------------------------------ */
function getStoredPassword() {
  try { return localStorage.getItem("cinemaison_pwd") || ""; } catch { return ""; }
}
function askAndStorePassword() {
  const pwd = window.prompt("Mot de passe (modification/ajout) :");
  if (pwd) { try { localStorage.setItem("cinemaison_pwd", pwd); } catch {} }
  return pwd || "";
}

async function apiWrite(url, body) {
  let password = getStoredPassword();
  if (!password) password = askAndStorePassword();
  if (!password) return { ok: false, error: "Mot de passe requis" };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, password }),
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    // Mauvais mot de passe : on l'efface pour le redemander la prochaine fois
    try { localStorage.removeItem("cinemaison_pwd"); } catch {}
    return { ok: false, error: "Mot de passe incorrect" };
  }
  if (!res.ok) return { ok: false, error: data.error || "Erreur serveur" };
  return { ok: true, data };
}

/* ------------------------------------------------------------------ */
/* SUPPRESSION FIABLE (25/11/2026)                                     */
/* ------------------------------------------------------------------ */
// Problème corrigé : après une suppression, la liste rechargée depuis le
// serveur pouvait venir d'une copie en cache (jusqu'à ~40 s) qui contenait
// encore la fiche -> elle réapparaissait, et la supprimer une 2e fois
// donnait "Aucune fiche avec l'ID ...". Désormais :
//  - une fiche supprimée (ou en cours de suppression) est retirée de TOUTE
//    liste rechargée pendant 2 minutes ;
//  - la suppression part en arrière-plan, une fiche après l'autre, avec 3
//    essais ; la file est mémorisée sur l'appareil (localStorage) et
//    reprise si l'appli est fermée avant la fin. Si elle échoue vraiment,
//    la fiche revient dans la liste avec un message.
const SUPPR_FILE_CLE_ = "cinemaison_suppr_attente";
const SUPPR_RECENTES_CLE_ = "cinemaison_suppr_recentes";
const SUPPR_MASQUE_MS_ = 2 * 60 * 1000;

function lireSupprFile_() {
  try {
    const l = JSON.parse(localStorage.getItem(SUPPR_FILE_CLE_) || "[]");
    return Array.isArray(l) ? l : [];
  } catch { return []; }
}
function ecrireSupprFile_(liste) {
  try { localStorage.setItem(SUPPR_FILE_CLE_, JSON.stringify(liste)); } catch {}
}
function lireSupprRecentes_() {
  try {
    const o = JSON.parse(sessionStorage.getItem(SUPPR_RECENTES_CLE_) || "{}");
    return o && typeof o === "object" ? o : {};
  } catch { return {}; }
}
function marquerSupprimee_(id) {
  try {
    const o = lireSupprRecentes_();
    const maintenant = Date.now();
    Object.keys(o).forEach((k) => { if (maintenant - o[k] > SUPPR_MASQUE_MS_) delete o[k]; });
    o[id] = maintenant;
    sessionStorage.setItem(SUPPR_RECENTES_CLE_, JSON.stringify(o));
  } catch {}
}
// Identifiants à ne pas (re)montrer : en attente de suppression + supprimées
// il y a moins de 2 minutes.
function idsSupprimesMasques_() {
  const ids = new Set(lireSupprFile_().map((x) => x.id));
  const o = lireSupprRecentes_();
  const maintenant = Date.now();
  Object.keys(o).forEach((k) => { if (maintenant - o[k] <= SUPPR_MASQUE_MS_) ids.add(k); });
  return ids;
}
function sansSupprimees_(liste) {
  const masques = idsSupprimesMasques_();
  return masques.size === 0 ? liste : liste.filter((f) => !masques.has(f.id));
}
function ajouterSupprFile_(film, avis) {
  const file = lireSupprFile_().filter((x) => x.id !== film.id);
  file.push({ id: film.id, titre: film.titre || film.id, avis: avis == null ? null : avis });
  ecrireSupprFile_(file);
}
let supprEnCours_ = false;
// Traite la file une fiche après l'autre. onEchec(item, erreur) est appelée
// pour une fiche dont la suppression a vraiment échoué (3 essais).
async function traiterSupprFile_(onEchec) {
  if (supprEnCours_) return;
  supprEnCours_ = true;
  try {
    for (;;) {
      const file = lireSupprFile_();
      if (file.length === 0) break;
      const item = file[0];
      let ok = false;
      let erreur = "";
      for (let essai = 0; essai < 3 && !ok; essai++) {
        try {
          const corps = { id: item.id };
          if (item.avis != null) corps.avis = item.avis;
          const r = await apiWrite("/api/delete-film", corps);
          if (r.ok) ok = true;
          else {
            erreur = r.error || "erreur";
            if (/mot de passe/i.test(erreur)) break;
          }
        } catch (e) {
          erreur = e && e.message ? e.message : "réseau";
        }
        if (!ok && essai < 2) await new Promise((res) => setTimeout(res, 1500 * (essai + 1)));
      }
      ecrireSupprFile_(lireSupprFile_().filter((x) => x.id !== item.id));
      if (ok) marquerSupprimee_(item.id);
      else if (onEchec) onEchec(item, erreur);
    }
  } finally {
    supprEnCours_ = false;
  }
}

/* ------------------------------------------------------------------ */
/* UTILITAIRES DATES                                                   */
/* ------------------------------------------------------------------ */
// Les dates du Sheet sont au format JJ/MM/AAAA
function parseDateFR(str) {
  if (!str) return null;
  const m = String(str).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  return isNaN(date.getTime()) ? null : date;
}

function daysUntil(date) {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

// NOUVEAU (31/12/2026) -- l'HEURE de fin compte. Un film Canal+ « jusqu'au 31/12 à 00h00 » a disparu
// au début du 31/12, mais l'app le comptait encore J-0 le 31 (calcul au jour près). Voulu par Ben :
//  1) la fiche ne passe en Archives qu'À PARTIR de son heure de départ (pas avant) ;
//  2) un film qui part AVANT 12h a sa dernière séance la VEILLE : « J-0 » dès la veille (tous les
//     compteurs sont décalés d'un jour pour ces films), puis J-0 maintenu jusqu'à l'heure de départ.
// Ne concerne que la date AUTO avec une heure connue (HeureDisponibiliteAuto). Date saisie à la main,
// fiche sans heure et « Bientôt disponible » (date d'arrivée, pas de départ) : comportement inchangé.
const HEURE_DEPART_TOT_MIN_V1 = 12 * 60;
function heureFinAutoMin_(film) {
  const m = String(film.heureAuto || "").match(/(\d{1,2})\s*h\s*(\d{2})?/i);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return null;
  // « vers 19h » = heure arrondie (délai en heures) : marge d'1 h pour ne pas archiver trop tôt.
  return h * 60 + min + (/vers/i.test(String(film.heureAuto)) ? 60 : 0);
}
function minutesMaintenant_() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}
// Vrai quand la date auto est AUJOURD'HUI et que l'heure de départ est déjà passée.
function departAutoAtteint_(film, auto) {
  if (!auto || film.statutAcces === "Bientôt disponible") return false;
  if (daysUntil(auto) !== 0) return false;
  const h = heureFinAutoMin_(film);
  return h != null && minutesMaintenant_() >= h;
}
// Jours restants jusqu'à la date auto, avec la règle « part avant 12h = dernière séance la veille ».
function joursAutoAvecHeure_(film, auto) {
  const d = daysUntil(auto);
  if (d == null || d < 0 || film.statutAcces === "Bientôt disponible") return d;
  const h = heureFinAutoMin_(film);
  if (h == null || h >= HEURE_DEPART_TOT_MIN_V1) return d;
  if (d >= 1) return d - 1;
  return departAutoAtteint_(film, auto) ? -1 : 0; // jour du départ : J-0 jusqu'à l'heure, puis fini
}

// Priorité à la date saisie manuellement ; à défaut la date automatique
function computeExpiryDays(film) {
  const manuelle = parseDateFR(film.dateManuelle);
  const auto = parseDateFR(film.dateAuto);
  const dm = daysUntil(manuelle);
  if (dm != null) return dm;
  return joursAutoAvecHeure_(film, auto);
}

// NOUVEAU (27/12/2026) -- départs du même jour classés par HEURE. Le tri par jour laissait deux
// films qui partent le même jour dans un ordre quelconque, même quand l'heure de départ est
// connue (colonne HeureDisponibiliteAuto : "19h20", "vers 19h", "23h59"). Renvoie les minutes
// depuis minuit ; sans heure connue (ou date saisie à la main, qui n'a pas d'heure) : 1440,
// donc après les films dont l'heure est connue. À utiliser seulement pour départager des
// films qui partent le même jour.
function heureDepartMin_(film) {
  if (!film || film.dateManuelle) return 1440;
  const m = String(film.heureAuto || "").match(/(\d{1,2})\s*h\s*(\d{2})?/i);
  if (!m) return 1440;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  return h > 23 || min > 59 ? 1440 : h * 60 + min;
}

// NOUVEAU (23/12/2026) -- rangée « Vient d'arriver » : un film arrivé depuis moins de
// 72 h (aujourd'hui, hier, avant-hier). Le jour d'arrivée vient de la colonne DateArrivee
// (écrite par le contrôle Prime quand « Bientôt disponible » devient disponible) ; tant que
// le contrôle n'a pas repassé, la fiche est encore « Bientôt disponible » et c'est sa date
// d'arrivée prévue qui sert (déjà passée ou égale à aujourd'hui).
const VIENT_DARRIVER_JOURS_MAX_V1 = 2;
// NOUVEAU (31/12/2026) -- l'HEURE d'arrivée compte aussi. Un film « Bientôt disponible » dont la
// date prévue est aujourd'hui, avec une heure d'arrivée connue (HeureDisponibiliteAuto : "00h09",
// "vers 23h"), n'est « arrivé » qu'à partir de cette heure (marge d'1 h pour un « vers », comme pour
// les départs). Avant l'heure, il reste dans « Bientôt disponible ». Sans heure : comportement inchangé.
function arriveeAutoPasEncoreAtteinte_(film) {
  if (film.statutAcces !== "Bientôt disponible" || film.dateManuelle) return false;
  const h = heureFinAutoMin_(film);
  return h != null && minutesMaintenant_() < h;
}
// CORRECTIF (01/01/2027) -- le contrôle Prime écrit DateArrivee au format "2026-12-31" (AAAA-MM-JJ),
// alors que parseDateFR ne lit que "31/12/2026" : la date était ignorée et la rangée « Vient d'arriver »
// restait vide (constaté par Ben le 01/01/2027, 5 films Prime arrivés le 31/12). On lit les deux formats.
function parseDateArrivee_(str) {
  const iso = String(str || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  return parseDateFR(str);
}
function joursDepuisArrivee_(film) {
  const reelle = parseDateArrivee_(film.dateArrivee);
  if (reelle) return -daysUntil(reelle);
  if (film.statutAcces === "Bientôt disponible") {
    const j = computeExpiryDays(film);
    if (j === 0 && arriveeAutoPasEncoreAtteinte_(film)) return null;
    if (j != null && j <= 0) return -j;
  }
  return null;
}
function estVientDArriver_(film) {
  if (film.statutAcces === "Indispo") return false;
  const j = joursDepuisArrivee_(film);
  return j != null && j >= 0 && j <= VIENT_DARRIVER_JOURS_MAX_V1;
}
function libelleArrivee_(j) {
  return j === 0 ? "AUJOURD'HUI" : j === 1 ? "HIER" : `IL Y A ${j} J`;
}

// Urgence visuelle : rouge vif si ≤2 jours, orange si ≤5 jours, sinon on
// garde la couleur habituelle du thème (retourne null -> l'appelant garde
// son T.accent/T.alert d'origine). Couleurs volontairement fixes plutôt
// que dérivées du thème, pour rester universellement reconnaissables
// ("rouge = urgent") quel que soit le thème actif.
// MODIFIÉ (05/11/2026) -- nouvelle échelle voulue par Ben, partout dans
// l'app : J-0 à J-5 rouge, J-6 à J-15 orange, J-16 et plus bleu.
// (Les arrivées J+x sont en vert : voir ARRIVEE_COULEUR_V1.)
function urgencyColor_(days) {
  if (days == null) return null;
  if (days <= 5) return "#E8394A";
  if (days <= 15) return "#F5A623";
  return "#3D8BFF";
}

// J-0 (dernier jour) : texte plus gras pour qu'il se remarque.
function Jx_({ signe, days }) {
  if (days === 0) return <span style={{ fontWeight: 900, WebkitTextStroke: "0.7px currentColor" }}>{signe}{days}</span>;
  return <>{signe}{days}</>;
}

// NOUVEAU (23/09/2026) -- couleur des badges d'ARRIVÉE ("Bientôt
// disponible"), volontairement bleue plutôt que rouge/orange (la
// palette d'urgence habituelle ci-dessus) : un film qui arrive
// bientôt est une bonne nouvelle, pas une alerte. Fixe, comme
// urgencyColor_, pour rester reconnaissable quel que soit le thème
// actif -- demandé par Ben en particulier sur "Chaîne Cryptée", dont
// TOUTES les couleurs d'accent (accent/accentSecondary/gold/alert)
// sont la même teinte rose-rouge, sans alternative possible dans ce
// thème.
// MODIFIÉ (05/11/2026) -- vert (avant : bleu), le bleu sert maintenant
// aux retraits lointains (J-16 et plus), demandé par Ben.
const ARRIVEE_COULEUR_V1 = "#34C77B";

// Une fiche est archivée uniquement si dateManuelle est renseignée ET dépassée.
// Sans dateManuelle, la fiche reste toujours visible dans sa bibliothèque,
// quoi que dise dateAuto.
// MODIFIÉ (24/09/2026) -- vérifie maintenant dateManuelle ET dateAuto
// (avant : seulement dateManuelle, signalé par Ben). Si L'UNE OU
// L'AUTRE est dépassée, la fiche part en Archive -- une fiche peut
// avoir une date automatique détectée (contrôle streaming) sans
// jamais avoir de date manuelle saisie, et inversement.
// 05/11/2026 -- nombre de jours depuis la date dépassée : la manuelle si
// elle est dépassée, sinon l'automatique (avant : toujours la manuelle,
// d'où "depuis 0 jours" sur les fiches à date automatique seulement).
function joursDepuisArchivage_(film) {
  const m = parseDateFR(film.dateManuelle);
  const au = parseDateFR(film.dateAuto);
  const d = m && daysUntil(m) < 0 ? m : (au && daysUntil(au) < 0 ? au : (m || au));
  return d ? Math.abs(daysUntil(d)) : 0;
}

function isArchived(film) {
  const manuelle = parseDateFR(film.dateManuelle);
  if (manuelle && daysUntil(manuelle) < 0) return true;
  const auto = parseDateFR(film.dateAuto);
  // 09/10/2026 -- une date automatique périmée ne compte pas pour une
  // fiche passée en Abonnement complémentaire / VOD (le film n'est plus
  // dans l'abonnement, la vieille date de fin n'a plus de sens) : sans
  // ça elle partait en Archives et n'apparaissait jamais dans son menu.
  // 05/11/2026 -- idem pour "Indispo" : un film déjà marqué indisponible
  // (ex. Prime, date de fin passée hier) doit aller dans le menu Indispo,
  // pas dans les Archives -- signalé par Ben.
  // 01/01/2027 -- idem pour "Bientôt disponible" : sa date automatique est une date
  // d'ARRIVÉE, pas une date de fin. Dès le lendemain, tant que le contrôle Prime n'avait
  // pas confirmé l'arrivée, le film partait en Archives (« Expiré il y a 1J ») au lieu de
  // « Vient d'arriver » -- vu par Ben sur 1984 et Truman Capote. Une date MANUELLE dépassée
  // archive toujours (ligne du dessus), inchangé.
  const dateAutoSansObjet = film.statutAcces === "Abonnement complémentaire" || film.statutAcces === "VOD" || film.statutAcces === "Indispo" || film.statutAcces === "Bientôt disponible";
  if (auto && !dateAutoSansObjet && (daysUntil(auto) < 0 || departAutoAtteint_(film, auto))) return true;
  return false;
}

// Ignore les valeurs texte non-numériques du Sheet (ex. "PAS DE NOTE")
function parseRating(v) {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------------ */
/* PLATEFORMES — logos réels si présents dans /public/logos/,          */
/* sinon repli automatique sur une pastille avec l'initiale            */
/* ------------------------------------------------------------------ */
const PLATFORM_SLUGS = {
  "Canal+": "canal",
  "Netflix": "netflix",
  "Prime Video": "prime",
  "Disney+": "disney",
  // NOUVEAU (19/09/2026) -- demandé par Ben : certains films de son
  // abonnement Canal+ ne sont en réalité disponibles que sur
  // Paramount+ (pas dans le forfait Canal+, à part). Volontairement
  // hors du contrôle streaming automatique pour l'instant (~10 fiches,
  // ajout manuel uniquement) -- à revoir si le volume grandit.
  "Paramount+": "paramount",
  // NOUVEAU (13/10/2026) -- Shadowz (abonnement de Ben), ajout manuel comme Paramount+.
  // Logo attendu : public/logos/shadowz.png (repli automatique sur une pastille sinon).
  "Shadowz": "shadowz",
};
const PLATFORM_SLUGS_UPPER = Object.fromEntries(Object.entries(PLATFORM_SLUGS).map(([k, v]) => [k.toUpperCase(), v]));

// URL officielle de chaque plateforme -- sur mobile, si l'app est
// installée, ouvre directement dedans (liens universels iOS/Android
// déjà enregistrés par ces 4 apps) ; sinon ouvre simplement le site,
// jamais d'échec silencieux comme un schéma custom (netflix:// etc.)
// non géré selon l'OS/la version installée.
const PLATFORM_URLS_UPPER = {
  "CANAL+": "https://www.canalplus.com/",
  "NETFLIX": "https://www.netflix.com/",
  "PRIME VIDEO": "https://www.primevideo.com/",
  "DISNEY+": "https://www.disneyplus.com/",
  "PARAMOUNT+": "https://www.paramountplus.com/",
  "SHADOWZ": "https://www.shadowz.fr/",
};

// Constat en usage réel (11/09/2026) : Canal+ et Disney+ s'ouvrent
// très bien nativement via leur URL https (liens universels bien
// enregistrés) -- mais Prime Video et Netflix, eux, retombent dans un
// navigateur (intégré ou externe) au lieu de l'app. Les deux ont un
// schéma d'app dédié plus fiable pour forcer l'ouverture native ;
// jamais confirmé ici, à valider au prochain essai comme d'habitude.
const PLATFORM_SCHEMES_UPPER = {
  "NETFLIX": "nflx://",
  "PRIME VIDEO": "aiv://aiv/home",
  // NOUVEAU (14/10/2026) -- Shadowz : le lien web (shadowz.fr) ne bascule pas
  // vers l'app, mais le schéma shadowz:// l'ouvre (testé par Ben le 14/10/2026).
  // Ouvre l'accueil de l'app (pas la fiche précise) ; repli sur l'URL https si rien ne se passe.
  "SHADOWZ": "shadowz://",
};

/**
 * Tente le schéma natif de l'app (si connu pour cette plateforme) ;
 * si rien ne se passe après un court instant (app absente, schéma
 * refusé par l'OS), bascule sur l'URL https classique. Pour les
 * plateformes sans schéma connu (Canal+, Disney+), va direct sur
 * l'URL https -- déjà fiable telle quelle.
 */
function ouvrirPlateforme_(label, url) {
  const scheme = PLATFORM_SCHEMES_UPPER[(label || "").toUpperCase()];
  if (!scheme) {
    window.location.href = url;
    return;
  }
  const debut = Date.now();
  window.location.href = scheme;
  setTimeout(() => {
    // Toujours sur la page après ~800ms : le schéma n'a probablement
    // pas ouvert l'app (basculement d'app aurait déjà eu lieu sinon).
    if (Date.now() - debut < 2000) window.location.href = url;
  }, 800);
}

// Construit l'URL Canal+ d'une fiche précise à partir de son
// CanalContentId. Confirmé le 12/09/2026 : contrairement au site web
// (qui ignore tout sauf l'identifiant final), l'APPLICATION mobile a
// besoin de la vraie catégorie dans le chemin pour ouvrir la fiche
// précise plutôt que l'accueil -- testé : un identifiant fictif dans
// ce segment retombe sur l'accueil de l'app, la vraie catégorie ouvre
// bien la fiche. Mapping déduit des exemples réels envoyés par Ben :
// Film -> cinema, Série -> series, Documentaire -> decouverte.
// Spectacle jamais confirmé avec un exemple réel -- "cinema" en repli
// par défaut (mieux qu'un mot au hasard, la plupart des fiches CinéMaison
// sont des films).
const CANAL_CATEGORIE_PAR_TYPE = {
  "Film": "cinema",
  "Série": "series",
  "Documentaire": "decouverte",
};

function urlCanalPlusFiche_(canalContentId, type) {
  const id = String(canalContentId || "").trim();
  if (!id) return null;
  const categorie = CANAL_CATEGORIE_PAR_TYPE[type] || "cinema";
  return `https://www.canalplus.com/${categorie}/x/h/${id}`;
}

/**
 * NOUVEAU (19/09/2026) -- correspondance code de chaîne (suffixe après
 * le "_" dans CanalContentId) -> nom affiché + slug de logo, fournie
 * par Ben le 19/09/2026 à partir des fiches réelles de son Sheet.
 * Grandit avec le temps si de nouveaux codes apparaissent (voir
 * ChaineCanalBadge plus bas : un code inconnu affiche le code brut
 * plutôt que de disparaître silencieusement, pour rester repérable).
 */
const CANAL_CHAINES_V1 = {
  "50001": { label: "CANAL+", slug: "canalplus" },
  "50002": { label: "CINÉ+OCS", slug: "cineplusocs" },
  "50007": { label: "ACTION", slug: "action" },
  "50008": { label: "ARTE", slug: "arte" },
  "50016": { label: "COMÉDIE+", slug: "comedieplus" },
  "50026": { label: "FRANCE.TV", slug: "francetv" },
  // Ajouté le 19/10/2026 (signalé par le mail "écarts avec Ma Liste" : FILM1363).
  "50027": { label: "FRANCE.TV", slug: "francetv" },
  // Ajouté le 13/11/2026 (signalé par le mail "écarts avec Ma Liste" : FILM1497 Good Bye Lenin !).
  "50073": { label: "FRANCE.TV", slug: "francetv" },
  // Ajouté le 22/12/2026 (FILM1717 La Valse des pantins, FILM1718 Brazil : Canal+ affiche France.tv).
  "50615": { label: "FRANCE.TV", slug: "francetv" },
  "50035": { label: "M6/M6+", slug: "m6" },
  "50049": { label: "PARIS PREMIÈRE", slug: "parispremiere" },
  "50055": { label: "SÉRIE CLUB", slug: "serieclub" },
  "50060": { label: "TÉVA", slug: "teva" },
  "50061": { label: "MYTF1", slug: "mytf1" },
  // Ajoutés le 09/10/2026 (repérés dans Ma Liste / les fiches Canal+). Pas
  // encore de logo PNG pour eux : le badge s'affiche en texte seul tant
  // que /public/logos/chaines/<slug>.png n'existe pas (repli automatique).
  "50052": { label: "RTL9", slug: "rtl9" },
  "50071": { label: "W9", slug: "w9" },
  "50076": { label: "POLAR+", slug: "polarplus" },
  // Ajouté le 05/11/2026 (signalé par le mail "écarts avec Ma Liste" : FILM1390).
  "50154": { label: "RMC STORY", slug: "rmcstory" },
  "50254": { label: "CANAL+ SÉRIES", slug: "canalseries" },
  "50943": { label: "NOVO19", slug: "novo19" },
  "50662": { label: "PARAMOUNT+", slug: "paramountchaine" },
  "50696": { label: "APPLE TV", slug: "appletv" },
  "50780": { label: "INSOMNIA", slug: "insomnia" },
  "50889": { label: "HBO MAX", slug: "hbomax" },
  "40099": { label: "CANAL VOD", slug: "canalvod" },
};

/**
 * Petit badge secondaire affiché à côté du badge CANAL+ (jamais seul :
 * précise SUR QUELLE CHAÎNE Canal+ le film est disponible, VOD/HBO MAX/
 * CINÉ+OCS/etc. -- distinct de la plateforme elle-même, demandé par Ben
 * le 19/09/2026 sur la fiche "Yannick", visible seulement sur CINÉ+OCS
 * dans l'app Canal+ mais nulle part sur la fiche CinéMaison jusqu'ici).
 * Logo réel si présent dans /public/logos/chaines/<slug>.png -- sinon
 * repli automatique sur le texte seul (même principe que PlatformIcon/
 * les logos de plateforme, voir plus haut).
 */
function ChaineCanalBadge({ canalContentId }) {
  const [failed, setFailed] = useState(false);
  const id = String(canalContentId || "").trim();
  if (!id || !id.includes("_")) return null;
  const code = id.split("_").pop();
  const chaine = CANAL_CHAINES_V1[code];
  // Code encore jamais vu/mappé -- affiche le code brut plutôt que rien
  // du tout, pour que ça reste repérable et ajoutable à CANAL_CHAINES_V1.
  const label = chaine ? chaine.label : "CHAÎNE " + code;
  const slug = chaine ? chaine.slug : null;
  const showImg = slug && !failed;

  return (
    <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "rgba(0,0,0,0.55)" }}>
      {showImg ? (
        slug === "francetv" ? (
          // Logo sombre : pastille blanche pour qu'il ressorte sur le fond noir
          <span className="flex items-center rounded-full" style={{ background: "#fff", padding: "2px 8px" }}>
            <img src={`/logos/chaines/${slug}.png`} alt="" className="w-auto object-contain" style={{ height: 18, mixBlendMode: "multiply" }} onError={() => setFailed(true)} />
          </span>
        ) : (
          <img src={`/logos/chaines/${slug}.png`} alt="" className="h-3.5 w-auto object-contain" onError={() => setFailed(true)} />
        )
      ) : null}
      <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.5, color: "#fff", fontWeight: 700 }}>{label}</span>
    </div>
  );
}

function PlatformIcon({ label, canalContentId, urlPlateforme, type }) {
  const [failed, setFailed] = useState(false);
  const slug = PLATFORM_SLUGS_UPPER[(label || "").toUpperCase()];
  const showImg = slug && !failed;

  // Priorité à l'URL de la fiche précise quand on l'a (Canal+ calculée
  // depuis CanalContentId ; Netflix/Disney+/Prime Video envoyée par
  // leur collecteur respectif) -- repli sur le site générique de la
  // plateforme sinon (comportement d'avant, inchangé).
  const urlFiche = (label || "").toUpperCase() === "CANAL+"
    ? urlCanalPlusFiche_(canalContentId, type)
    : (urlPlateforme || null);
  const urlCliquable = urlFiche || PLATFORM_URLS_UPPER[(label || "").toUpperCase()];

  // Enveloppe cliquable seulement si on connaît une URL pour cette
  // plateforme -- un <span> normal sinon (label inconnu/vide).
  //
  // PAS de target="_blank" (essai du 12/09/2026) : sur iOS, depuis une
  // PWA ajoutée à l'écran d'accueil, ouvrir "dans un nouvel onglet"
  // semble empêcher iOS d'intercepter correctement le lien profond vers
  // une autre app quand celle-ci est fermée (l'app cible retombe sur
  // son accueil au lieu de la fiche précise) -- une navigation classique
  // dans le même onglet donne au système la meilleure chance
  // d'intercepter le lien avant même de commencer à le charger.
  // Non garanti, à confirmer en usage réel.
  const Enveloppe = urlCliquable ? "a" : "span";
  const propsEnveloppe = urlCliquable
    ? {
        href: urlCliquable,
        onClick: (e) => {
          if (PLATFORM_SCHEMES_UPPER[(label || "").toUpperCase()]) {
            e.preventDefault();
            ouvrirPlateforme_(label, urlCliquable);
          }
        },
      }
    : {};

  if (CURRENT_THEME === "affiche") {
    // Bloc plein encre, comme sur l'affiche validée
    return (
      <Enveloppe {...propsEnveloppe} className="inline-flex items-center px-3 py-1.5" style={{ background: T.cream, textDecoration: "none", cursor: urlCliquable ? "pointer" : "default" }}>
        <span style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 0.6, color: T.surface, fontWeight: 700 }}>{(label || "").toUpperCase()}</span>
      </Enveloppe>
    );
  }
  if (CURRENT_THEME === "salle") {
    // Pastille douce teintée mauve, plus discrète que le pilulier logo+texte
    return (
      <Enveloppe {...propsEnveloppe} className="inline-flex items-center px-2.5 py-1 rounded-full" style={{ background: `${T.accentSecondary}22`, border: `1px solid ${T.accentSecondary}44`, textDecoration: "none", cursor: urlCliquable ? "pointer" : "default" }}>
        <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.8, color: T.accentSecondary, fontWeight: 500, textTransform: "uppercase" }}>{label}</span>
      </Enveloppe>
    );
  }

  return (
    <Enveloppe {...propsEnveloppe} className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1" style={{ background: T.surface, border: `1px solid ${T.line}`, textDecoration: "none", cursor: urlCliquable ? "pointer" : "default" }}>
      {showImg ? (
        <img
          src={`/logos/${slug}.png`}
          alt={label}
          className="flex-shrink-0 rounded-md"
          style={{ width: 22, height: 22, objectFit: "contain", background: "#0A0A0A" }}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex items-center justify-center flex-shrink-0 rounded-md" style={{ width: 22, height: 22, background: T.surfaceRaised, fontSize: 10, color: T.muted }}>
          {(label || "?")[0]}
        </span>
      )}
      <span style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 0.6, color: T.cream, fontWeight: 600 }}>{(label || "").toUpperCase()}</span>
    </Enveloppe>
  );
}

// Petites perforations façon pellicule 35mm, utilisées uniquement par
// TrailerButton (variante B validée). Purement décoratif.
function FilmSprockets({ count = 7 }) {
  return (
    <div className="flex items-center justify-between px-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ width: 3.5, height: 3.5, borderRadius: 1, background: T.accent, opacity: 0.55, flexShrink: 0 }} />
      ))}
    </div>
  );
}

// Extrait l'ID d'une vidéo YouTube à partir des formats d'URL courants
// (watch?v=, youtu.be/, embed/). Renvoie null si le format n'est pas
// reconnu — le trailer inline (Chaîne Cryptée) se rabat alors sur le
// bouton "TRAILER" classique qui ouvre le lien externe.
function extractYoutubeId_(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

// Chaîne Cryptée : lecture automatique de la bande-annonce à la place de
// l'affiche, comme sur myCanal — vidéo intégrée en iframe (jamais un lien
// vers l'appli/le site YouTube), démarrée en muet après quelques secondes
// sur la fiche. Boutons son + plein écran superposés, et taper n'importe où
// sur la vidéo l'ouvre en plein écran (comme sur l'appli Canal+). YouTube
// reste l'hébergeur de la vidéo (impossible de retirer une éventuelle pub
// sans contourner leur système, ce qu'on ne fait pas), mais rien ne sort
// jamais de l'appli : pas de logo cliquable vers YouTube, pas de suggestions.
function InlineTrailer({ youtubeId, muted, onToggleMute, onExpand }) {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: muted ? "1" : "0",
    controls: "0",
    modestbranding: "1",
    rel: "0",
    showinfo: "0",
    iv_load_policy: "3",
    playsinline: "1",
    loop: "1",
    playlist: youtubeId,
  });
  return (
    <div className="absolute inset-0" style={{ overflow: "hidden" }} onClick={onExpand}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`}
        title="Bande-annonce"
        allow="autoplay; encrypted-media"
        style={{
          position: "absolute", top: "50%", left: "50%", width: "100%", height: "100%",
          // Légèrement surdimensionnée puis recentrée pour masquer la barre
          // de titre YouTube qui dépasse en haut/bas malgré modestbranding.
          minWidth: "177.77vh", minHeight: "56.25vw",
          transform: "translate(-50%, -50%) scale(1.15)",
          border: "none", pointerEvents: "none",
        }}
      />
      <button
        onClick={(e) => { e.stopPropagation(); onToggleMute(); }}
        className="absolute flex items-center justify-center"
        style={{ bottom: 50, left: 14, width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.6)", border: "1.5px solid rgba(255,255,255,0.5)", boxShadow: "0 0 8px rgba(255,255,255,0.25)" }}
      >
        {muted ? <VolumeX size={15} color="#fff" /> : <Volume2 size={15} color="#fff" />}
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onExpand(); }}
        className="absolute flex items-center justify-center"
        style={{ bottom: 50, left: 56, width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.6)", border: "1.5px solid rgba(255,255,255,0.5)", boxShadow: "0 0 8px rgba(255,255,255,0.25)" }}
      >
        <Maximize2 size={14} color="#fff" />
      </button>
    </div>
  );
}

// Bouton "Bande-annonce" — n'apparaît que si film.urlBandeAnnonce est
// renseigné (rempli par le script d'enrichissement via TMDb). Ouvre la
// vidéo dans un lecteur plein écran intégré à l'appli (jamais un onglet
// YouTube externe) — même logique que la loupe sur l'affiche plus bas.
// NOUVEAU (17/11/2026) -- certaines bandes-annonces (limite d'âge) ne se lisent
// pas dans le lecteur intégré. Ce lien, affiché sous la vidéo uniquement en plein
// écran, ouvre la vidéo sur YouTube (appli YouTube si elle est installée).
function LienOuvrirYoutube({ youtubeId }) {
  return (
    <a
      href={`https://www.youtube.com/watch?v=${youtubeId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 mt-6"
      style={{ border: `1.5px solid ${T.accent}`, color: T.accent, fontFamily: F.mono, fontSize: 11.5, letterSpacing: 0.5, fontWeight: 600, textDecoration: "none" }}
    >
      <ExternalLink size={13} color={T.accent} />
      OUVRIR DANS YOUTUBE
    </a>
  );
}

function TrailerButton({ url }) {
  const [open, setOpen] = useState(false);
  const youtubeId = extractYoutubeId_(url);
  if (!url || !youtubeId) return null;
  return (
    <>
      {CURRENT_THEME === "netflix" ? (
        <button onClick={() => setOpen(true)} className="flex items-center justify-center gap-2 w-full" style={{ fontFamily: F.serif, background: "#fff", color: "#000", fontWeight: 700, fontSize: 15, padding: "11px 0", borderRadius: 4 }}>
          <Play size={16} fill="#000" strokeWidth={0} /> Voir la bande-annonce
        </button>
      ) : (
      <button
        onClick={() => setOpen(true)}
        className="relative inline-flex flex-col rounded-lg overflow-hidden flex-shrink-0"
        style={{ border: `1.5px solid ${T.accent}` }}
      >
        <div className="px-1 pt-1" style={{ background: `${T.accent}22` }}><FilmSprockets /></div>
        <div className="flex items-center gap-2 px-3 py-1.5">
          <Play size={13} color={T.accent} fill={T.accent} strokeWidth={0} />
          <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, color: T.accent, fontWeight: 600 }}>TRAILER</span>
        </div>
        <div className="px-1 pb-1" style={{ background: `${T.accent}22` }}><FilmSprockets /></div>
      </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center" style={{ background: "#000" }}>
          <button onClick={() => setOpen(false)} className="absolute right-4 w-9 h-9 rounded-full flex items-center justify-center"
            style={{ top: "max(16px, env(safe-area-inset-top))", background: "rgba(255,255,255,0.12)", zIndex: 2 }}>
            <X size={18} color="#fff" />
          </button>
          <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3`}
              title="Bande-annonce"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
            />
          </div>
          <LienOuvrirYoutube youtubeId={youtubeId} />
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* ELEMENTS SIGNATURE                                                  */
/* ------------------------------------------------------------------ */
// Couleurs plates qui tournent selon le titre — évite que tous les
// posters de repli des thèmes festival/minitel soient identiques.
const AFFICHE_BLOCKS = ["accent", "accentSoft", "accentSecondary", "gold"];
function afficheBlockColor_(titre) {
  const i = (titre || "").split("").reduce((s, c) => s + c.charCodeAt(0), 0) % AFFICHE_BLOCKS.length;
  return T[AFFICHE_BLOCKS[i]];
}

// Petites perforations façon pellicule négative, utilisées uniquement en
// thème "table" (Table lumineuse). Superposées en absolu par-dessus le
// cadre du poster, sans modifier sa taille/position propre.
function NegativeSprockets({ side }) {
  return (
    <div className="absolute left-0 right-0 flex justify-between px-1.5 z-10" style={{ [side]: -4 }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ width: 4, height: 4, background: T.bg, border: `1.5px solid ${T.cream}`, flexShrink: 0 }} />
      ))}
    </div>
  );
}

function Poster({ film, className, style, hideSprockets }) {
  const [failed, setFailed] = useState(false);
  const isTable = CURRENT_THEME === "table";
  const isJardin = CURRENT_THEME === "jardin";
  // Coins asymétriques façon galet — remplace l'arrondi standard uniquement
  // pour ce thème, quelle que soit la taille de l'affiche (mini-carte,
  // grande affiche de fiche détail...).
  const jardinRadius = "38% 62% 63% 37% / 41% 44% 56% 59%";
  let content;

  if (!film.affiche || failed) {
    const flatBlockThemes = CURRENT_THEME === "affiche";
    const isBD = CURRENT_THEME === "bd";
    const flatColor = flatBlockThemes ? afficheBlockColor_(film.titre) : null;
    const background = isBD
      // Trame de points par-dessus l'aplat de couleur, façon impression BD
      ? `radial-gradient(${T.cream}33 1px, transparent 1px), ${flatColor}`
      : flatBlockThemes
      ? flatColor
      : `linear-gradient(160deg, ${T.accentSoft}, ${T.surfaceRaised})`;
    const textColor = CURRENT_THEME === "affiche" || isBD ? T.cream : T.accent;
    content = (
      <div
        className={isTable ? "w-full h-full" : className}
        style={{
          ...(isTable ? { border: `2px solid ${T.cream}`, boxSizing: "border-box" } : style),
          ...(isBD ? { border: `${T.borderWidth}px solid ${T.cream}`, boxSizing: "border-box", backgroundSize: "7px 7px, auto" } : {}),
          ...(isJardin ? { borderRadius: jardinRadius, overflow: "hidden" } : {}),
          background, display: "flex", alignItems: "center", justifyContent: "center", padding: 6,
        }}
      >
        <span style={{ fontFamily: isJardin ? F.serif : F.marquee, fontStyle: isJardin ? "italic" : "normal", fontSize: 12, color: textColor, letterSpacing: 0.5, textAlign: "center", lineHeight: 1.15, fontWeight: isBD ? 700 : 400 }}>
          {(film.titre || "").slice(0, 22).toUpperCase()}
        </span>
      </div>
    );
  } else {
    content = (
      <img
        src={film.affiche} alt={film.titre}
        loading="lazy"
        decoding="async"
        className={isTable ? "w-full h-full" : className}
        style={{
          ...(isTable ? { border: `2px solid ${T.cream}`, boxSizing: "border-box" } : style),
          ...(isJardin ? { borderRadius: jardinRadius } : {}),
          objectFit: "cover", objectPosition: "top",
        }}
        onError={() => setFailed(true)}
      />
    );
  }

  if (isTable) {
    return (
      <div className={`relative ${className || ""}`} style={style}>
        {!hideSprockets && <NegativeSprockets side="top" />}
        {content}
        {!hideSprockets && <NegativeSprockets side="bottom" />}
      </div>
    );
  }
  return content;
}

// ── Note TMDb (repli quand il n'y a aucune note Letterboxd) ─────────────────
// Visuel volontairement différent du cachet Letterboxd : plaquette gris-bleu,
// pas d'étoile, note sur 10 écrite « /10 », mot « TMDb » toujours visible.
const TMDB_COLOR = "#8FA6BF";
const TMDB_BG = "#1B232C";
const TMDB_LINE = "#34455A";
function noteTmdb_(film) {
  const v = parseRating(film && film.noteTMDb);
  return v != null && v > 0 ? v : null;
}
function noteAffichable_(film) {
  return parseRating(film && film.noteLetterboxd) != null || noteTmdb_(film) != null;
}
function noteTexte_(film) {
  const lb = parseRating(film && film.noteLetterboxd);
  if (lb != null) return `★ ${lb.toFixed(1)}`;
  const tm = noteTmdb_(film);
  if (tm != null) return `TMDb ${tm.toFixed(1).replace(".", ",")}`;
  return "pas de note";
}
function TmdbPlaque({ value }) {
  return (
    <div className="flex-shrink-0 text-center" style={{ border: `1.5px solid ${TMDB_LINE}`, background: TMDB_BG, borderRadius: 6, padding: "5px 9px 6px", minWidth: 62 }}>
      <span style={{ display: "block", fontFamily: F.mono, fontSize: 8.5, letterSpacing: 1.6, color: TMDB_COLOR, fontWeight: 700 }}>TMDb</span>
      <span style={{ fontFamily: F.mono, fontSize: 21, color: "#F3EEE3", fontWeight: 700, lineHeight: 1.1 }}>
        {value.toFixed(1).replace(".", ",")}<span style={{ fontSize: 11, color: "#9C9284", fontWeight: 400 }}>/10</span>
      </span>
    </div>
  );
}
function NoteBadge({ film }) {
  if (parseRating(film.noteLetterboxd) != null) return <RatingStamp value={film.noteLetterboxd} />;
  const tm = noteTmdb_(film);
  return tm != null ? <TmdbPlaque value={tm} /> : null;
}
function NoteInline({ film }) {
  const lb = parseRating(film.noteLetterboxd);
  if (lb != null) return <span style={{ whiteSpace: "nowrap" }}>★ {lb.toFixed(1)}</span>;
  const tm = noteTmdb_(film);
  if (tm == null) return null;
  return (
    <span style={{ whiteSpace: "nowrap" }}>
      <span style={{ color: TMDB_COLOR, fontWeight: 700, letterSpacing: 0.6, border: `1px solid ${TMDB_LINE}`, borderRadius: 3, padding: "0 3px", fontSize: "0.85em" }}>TMDb</span> <span style={{ color: "#C9D3DF" }}>{tm.toFixed(1).replace(".", ",")}</span>
    </span>
  );
}


function RatingStamp({ value, size = 58 }) {
  const rating = parseRating(value);
  if (rating == null) return null;

  if (CURRENT_THEME === "letterboxd") {
    // Signature Letterboxd : étoiles pleines/demies, pas de pastille
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    return (
      <div className="text-right flex-shrink-0">
        <span style={{ color: T.gold, fontSize: size * 0.28, letterSpacing: -1 }}>{"★".repeat(full)}{half ? "½" : ""}</span>
        <p style={{ fontFamily: F.mono, fontSize: size * 0.15, color: T.mutedDim, marginTop: 2 }}>{rating.toFixed(1)}</p>
      </div>
    );
  }
  if (CURRENT_THEME === "salle") {
    // Pastille douce plutôt que le cachet pivoté façon ticket
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full flex-shrink-0" style={{ padding: `${size * 0.1}px ${size * 0.18}px`, background: T.accentSoft }}>
        <Star size={size * 0.2} color={T.accent} fill={T.accent} strokeWidth={0} />
        <span style={{ fontFamily: F.mono, fontSize: size * 0.2, color: T.accent, fontWeight: 600 }}>{rating.toFixed(1)}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, borderRadius: "50%", border: `2px solid ${T.accent}`,
        boxShadow: `inset 0 0 0 2px ${T.bg}, inset 0 0 0 4px ${T.accent}`, transform: "rotate(-6deg)", background: "rgba(197,141,41,0.06)" }}>
      <Star size={size * 0.26} color={T.accent} fill={T.accent} strokeWidth={0} style={{ marginBottom: 2 }} />
      <span style={{ fontFamily: F.marquee, fontSize: size * 0.38, color: T.accent, lineHeight: 1 }}>{rating.toFixed(1)}</span>
    </div>
  );
}

function DateStamp({ days, arrivee }) {
  const urgent = arrivee ? ARRIVEE_COULEUR_V1 : urgencyColor_(days);
  const color = urgent || T.accent;
  return (
    <div className="absolute flex flex-col items-center justify-center"
      style={{
        top: 6, right: 6, width: 40, height: 40, borderRadius: "50%",
        border: `2px solid ${color}`, background: "rgba(20,16,12,0.72)",
        boxShadow: `0 0 0 2px ${T.bg}`, transform: "rotate(-10deg)",
      }}>
      <span style={{ fontFamily: F.marquee, fontSize: 15, color, lineHeight: 1 }}><Jx_ signe={arrivee ? "J+" : "J-"} days={days} /></span>
    </div>
  );
}

// Springfield : lettrage jaune à contour bleu épais net, technique double
// calque (span arrière avec -webkit-text-stroke plein pour le contour +
// span avant sans stroke pour l'aplat jaune) — variante A validée par Ben.
// IMPORTANT : ne jamais mettre de padding (px-*, mx-*) directement sur ce
// composant — le calque de contour est positionné en absolu par rapport au
// bord du padding et se désaligne du texte visible. Le padding doit toujours
// être posé sur un <div> englobant, pas sur SpringfieldTitle lui-même.
function SpringfieldTitle({ children, className }) {
  return (
    <p className={className} style={{ fontFamily: F.marquee, fontSize: 17, letterSpacing: 1.5, position: "relative", margin: 0 }}>
      <span aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, color: "transparent", WebkitTextStroke: `6px ${T.accentSecondary}` }}>{children}</span>
      <span style={{ position: "relative", color: T.gold }}>{children}</span>
    </p>
  );
}

function SectionTitle({ children, icon: Icon = Film, onMore }) {
  if (CURRENT_THEME === "affiche") {
    // Thème festival : titre encadré en bloc plat turquoise (couleur principale validée)
    return (
      <div className="flex items-center gap-2 px-4 mb-2.5">
        <span style={{ fontFamily: F.marquee, fontSize: 13, color: T.cream, background: T.accent, padding: "2px 8px", boxShadow: T.shadow, border: `${T.borderWidth}px solid ${T.cream}` }}>
          {children}
        </span>
      </div>
    );
  }
    if (CURRENT_THEME === "salle") {
    // Titre éditorial + "Voir tout", sans barre ni encadré — plus posé
    return (
      <div className="flex items-center justify-between px-5 mb-3.5">
        <span style={{ fontFamily: F.marquee, fontSize: 17, color: T.cream, fontWeight: 500 }}>{children}</span>
        {onMore ? (
          <button onClick={onMore} style={{ fontFamily: F.mono, fontSize: 10.5, color: T.accent, letterSpacing: 0.3 }}>Voir tout</button>
        ) : (
          <span style={{ fontFamily: F.mono, fontSize: 10.5, color: T.accent, letterSpacing: 0.3 }}>Voir tout</span>
        )}
      </div>
    );
  }
  if (CURRENT_THEME === "letterboxd") {
    // Tri-point du logo Letterboxd en repère de section
    return (
      <div className="flex items-center gap-2 px-4 mb-3">
        <span className="inline-flex items-center">
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: T.gold, display: "inline-block" }} />
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: T.accent, display: "inline-block", marginLeft: -2.5 }} />
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: T.accentSecondary, display: "inline-block", marginLeft: -2.5 }} />
        </span>
        <span style={{ fontFamily: F.marquee, fontSize: 12.5, letterSpacing: 0.3, color: T.cream, fontWeight: 700 }}>{children}</span>
      </div>
    );
  }
  if (CURRENT_THEME === "cacartoon") {
    // Ça Cartoon : pastille de couleur (rouge/bleu/jaune/vert en rotation
    // selon le titre) + lettrage bulle "Chewy" — pas de texte multicolore
    // lettre par lettre ici (réservé au hero/logo), pour rester lisible.
    const dotColors = [T.accent, T.accentSecondary, T.gold, T.accentTertiary];
    const hash = String(children || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const dotColor = dotColors[hash % dotColors.length];
    return (
      <div className="flex items-center gap-2.5 px-4 mb-2.5">
        <span style={{ width: 13, height: 13, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
        <span style={{ fontFamily: F.marquee, fontSize: 17, color: T.cream }}>{children}</span>
        {onMore && <button onClick={onMore} style={{ marginLeft: "auto", fontFamily: F.mono, fontSize: 9.5, color: T.gold, fontWeight: 700 }}>TOUT VOIR</button>}
      </div>
    );
  }
  if (CURRENT_THEME === "popbrutal") {
    // Studio Pop Brutal : étiquette sticker tournée, contour dur.
    return (
      <div className="px-4 mb-3">
        <span className="inline-block px-2.5 py-1" style={{ background: T.accentSecondary, color: "#fff", fontFamily: F.marquee, fontSize: 12, fontWeight: 900, border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: "rotate(-1deg)" }}>
          {children}
        </span>
      </div>
    );
  }
  if (CURRENT_THEME === "ticket") {
    // Petite touche signature : la ligne qui suit le titre devient
    // pointillée, comme la ligne de déchirure d'un vrai ticket.
    return (
      <div className="flex items-center gap-2 px-4 mb-2">
        <Icon size={13} color={T.accent} style={{ flexShrink: 0 }} />
        <span style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.4, color: T.cream, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>
        <span style={{ height: 0, flex: 1, borderTop: `1px dashed ${T.accent}88` }} />
      </div>
    );
  }
  if (CURRENT_THEME === "bleu") {
    // Petite touche signature : la ligne devient un dégradé bleu, esprit
    // interface sleek plutôt qu'un simple filet plat.
    return (
      <div className="flex items-center gap-2 px-4 mb-2">
        <Icon size={13} color={T.accent} style={{ flexShrink: 0 }} />
        <span style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.4, color: T.cream, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>
        <span style={{ height: 2, flex: 1, background: `linear-gradient(90deg, ${T.accent}, transparent)`, borderRadius: 2 }} />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 px-4 mb-2">
      <Icon size={13} color={T.accent} style={{ flexShrink: 0 }} />
      <span style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.4, color: T.cream, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>
      <span style={{ height: 1, flex: 1, background: T.accent, opacity: 0.5 }} />
    </div>
  );
}

function Perforation() {
  return (
    <div className="relative w-px self-stretch flex-shrink-0">
      <div className="absolute inset-y-0 left-0 w-px" style={{ borderLeft: `2px dashed ${T.mutedDim}`, opacity: 0.5 }} />
      <div className="absolute rounded-full" style={{ width: 12, height: 12, left: -6, top: -6, background: T.bg }} />
      <div className="absolute rounded-full" style={{ width: 12, height: 12, left: -6, bottom: -6, background: T.bg }} />
    </div>
  );
}

function LogoMark({ size = 32 }) {
  return (
    <div className="flex-shrink-0 flex items-center justify-center"
      style={{ width: size, height: size, borderRadius: size * 0.22, background: T.accentSoft, border: `1px solid ${T.accent}55` }}>
      <span style={{ fontFamily: F.marquee, fontSize: size * 0.5, color: T.accent }}>C</span>
    </div>
  );
}

function LetterboxdMark({ size = 9, avecTexte = true }) {
  const dot = { width: size, height: size, borderRadius: "50%", display: "inline-block" };
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex" style={{ marginRight: -size * 0.5 }}>
        <span style={{ ...dot, background: "#FF8000" }} />
        <span style={{ ...dot, background: "#00E054", marginLeft: -size * 0.45 }} />
        <span style={{ ...dot, background: "#40BCF4", marginLeft: -size * 0.45 }} />
      </span>
      {avecTexte && <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.6, color: T.muted }}>via Letterboxd</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* CARTES                                                              */
/* ------------------------------------------------------------------ */
function TicketCard({ film, onOpen, tousLesFilms }) {
  const expiryDays = computeExpiryDays(film);
  const rating = parseRating(film.noteLetterboxd);
  const autresPlateformes = autresPlateformesPourFilm_(film, tousLesFilms);
  return (
    <button onClick={() => onOpen(film)} className="flex text-left overflow-hidden w-full"
      style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, borderRadius: T.radius, boxShadow: T.shadow }}>
      <div className="relative flex-shrink-0"><Poster film={film} className="w-20 h-28 flex-shrink-0" /><TagPastille_ film={film} /></div>
      <Perforation />
      <div className="flex-1 min-w-0 p-3 flex flex-col justify-between">
        <div>
          <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 15, color: T.cream }}>{film.titre}</p>
          <p style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.4 }}>
            {film.annee} · {(film.plateforme || "").toUpperCase()}{film.duree ? ` · ${film.duree}` : ""}
          </p>
          {autresPlateformes.length > 0 && (
            <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformes.join(", ")}</p>
          )}
          {(noteAffichable_(film) || tagInfo_(film)) && <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 10, color: T.accent, fontWeight: 600, marginTop: 3 }}>{noteAffichable_(film) && <NoteInline film={film} />}<TagMot_ film={film} /></p>}
          {film.synopsis && (
            <p className="mt-1.5" style={{ fontFamily: F.serif, fontSize: 10.5, color: T.muted, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{film.synopsis}</p>
          )}
        </div>
        <div className="flex items-center justify-between mt-1">
          {expiryDays != null && expiryDays >= 0 && <span style={{ fontFamily: F.mono, fontSize: 10, color: urgencyColor_(expiryDays), fontWeight: 600 }}><Jx_ signe="J-" days={expiryDays} /></span>}
        </div>
      </div>
    </button>
  );
}

// 05/11/2026 -- pastille J-x en haut à gauche d'une affiche (Derniers ajouts),
// uniquement si le départ est dans 20 jours ou moins ; le statut d'accès
// (ABO ++, VOD...) passe alors à droite, comme dans "Ça part bientôt".
function BadgeJoursCoin_({ film }) {
  const days = computeExpiryDays(film);
  if (days == null || days < 0 || days > 20 || film.statutAcces === "Bientôt disponible") return null;
  return (
    <span className="absolute" style={{ top: 6, left: 6, background: urgencyColor_(days), color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4 }}><Jx_ signe="J-" days={days} /></span>
  );
}

function MiniCard({ film, onOpen, sub, showStamp, showJours, tousLesFilms }) {
  const expiryDays = computeExpiryDays(film);
  const autresPlateformes = autresPlateformesPourFilm_(film, tousLesFilms);
  // NOUVEAU (01/10/2026) -- pastille de statut d'accès, coin opposé à
  // DateStamp (top:6,right:6) -- demandé par Ben sur chaque thème,
  // "Ça part bientôt"/"Bientôt disponible"/"Derniers ajouts". Couvre
  // d'un coup ticket/bleu/salle (MiniCard partagée par ces 3 thèmes
  // pour ces 3 sections). Pas de pastille pour "Bientôt disponible"
  // (déjà représenté par le J+XX de DateStamp -- répéter "BIENTÔT"
  // serait redondant).
  const statutInfo = film.statutAcces !== "Bientôt disponible" ? STATUT_DISPO_BADGE_V1[film.statutAcces] : null;
  return (
    <button onClick={() => onOpen(film)} className="flex-shrink-0 text-left" style={{ width: 108 }}>
      <div className="relative">
        <Poster film={film} className="w-full" style={{ height: 152, borderRadius: T.radiusSm }} />
        <TagPastille_ film={film} />
        {showStamp && expiryDays != null && <DateStamp days={expiryDays} arrivee={film.statutAcces === "Bientôt disponible"} />}
        {showJours && <BadgeJoursCoin_ film={film} />}
        {statutInfo && (
          <span className="absolute" style={{ top: 6, ...(showJours ? { right: 6 } : { left: 6 }), background: "rgba(0,0,0,0.65)", border: `1px solid ${statutInfo.couleur(T)}`, color: statutInfo.couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 4, letterSpacing: 0.2 }}>{statutInfo.label}</span>
        )}
      </div>
      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontSize: 12, fontWeight: 600, color: T.cream }}>{film.titre}</p>
      <p style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim }}>{film.plateforme}{film.duree ? ` · ${film.duree}` : ""}</p>
      {autresPlateformes.length > 0 && (
        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent }}>+ {autresPlateformes.join(", ")}</p>
      )}
      <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent }}>{sub}<TagMot_ film={film} /></p>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* LE PROJECTIONNISTE — compte à rebours d'amorce 35mm affiché avant   */
/* chaque ouverture de fiche (si l'option est activée dans Réglages).  */
/* ------------------------------------------------------------------ */
function LeaderCountdown({ onDone }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (n <= 0) {
      const t = setTimeout(onDone, 120);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setN((v) => v - 1), 480);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center" style={{ background: T.bg, zIndex: 200 }}>
      <div className="absolute inset-0" style={{
        opacity: 0.06, pointerEvents: "none",
        backgroundImage: "radial-gradient(circle, #fff 0.5px, transparent 0.6px)",
        backgroundSize: "3px 3px",
      }} />
      <div className="relative flex items-center justify-center" style={{ width: 170, height: 170, borderRadius: "50%", border: `2px solid ${T.accent}` }}>
        <div className="absolute" style={{ width: "100%", height: 1, background: T.accent, opacity: 0.5 }} />
        <div className="absolute" style={{ width: 1, height: "100%", background: T.accent, opacity: 0.5 }} />
        <span style={{ fontFamily: F.marquee, fontWeight: 700, fontSize: 60, color: T.cream, textShadow: `0 0 20px ${T.accent}88` }}>{n > 0 ? n : ""}</span>
      </div>
      <p className="mt-6" style={{ fontFamily: F.mono, fontSize: 9, letterSpacing: 4, color: T.muted }}>
        {n > 1 ? "AMORCE — CHARGEMENT DE LA BOBINE" : "PROJECTION IMMINENTE"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN ACCUEIL                                                       */
/* ------------------------------------------------------------------ */
// Accueil est démonté/remonté à chaque navigation (ouvrir une fiche, revenir
// en arrière), ce qui effacerait le filtre de durée et la suggestion tirée
// à chaque fois sans ce filet — même mécanisme que explorerFiltersState_
// pour l'écran Explorer.
let accueilDureeFiltre_ = null;
let accueilSuggestionId_ = null;
// NOUVEAU (14/10/2026) -- mémorise la position de défilement VERTICALE d'un
// écran pour la retrouver au retour depuis une fiche (le composant est
// démonté puis remonté à chaque navigation). Même principe qu'Explorer,
// Bibliothèque et Alertes (qui ont leur propre mécanisme), généralisé ici à
// l'Accueil, Recherche, Personne, Tags et Archives -- signalé par Ben :
// "je fais retour et je reviens au début de la liste".
const scrollMemoire_ = {};
function useScrollMemoire_(cle) {
  const ref = useRef(null);
  const restaure = useRef(false); // true pendant la restauration automatique
  // Restaure AVANT l'affichage (useLayoutEffect) puis réessaie pendant ~2 s :
  // si le contenu (rails, images) n'a pas encore sa hauteur définitive, la
  // position demandée est plafonnée par le navigateur -- on redemande jusqu'à
  // l'obtenir, ou jusqu'à ce que l'utilisateur touche l'écran.
  useLayoutEffect(() => {
    const cible = scrollMemoire_[cle] || 0;
    const el = ref.current;
    if (!cible || !el) return;
    restaure.current = true;
    let arret = false;
    const debut = Date.now();
    const appliquer = () => {
      if (arret || !ref.current) return;
      if (Math.abs(ref.current.scrollTop - cible) > 2) ref.current.scrollTop = cible;
      if (Math.abs(ref.current.scrollTop - cible) <= 2 || Date.now() - debut > 2000) {
        restaure.current = false;
        return;
      }
      requestAnimationFrame(appliquer);
    };
    appliquer();
    const stopper = () => { arret = true; restaure.current = false; };
    el.addEventListener("touchstart", stopper, { passive: true });
    el.addEventListener("wheel", stopper, { passive: true });
    return () => {
      arret = true;
      el.removeEventListener("touchstart", stopper);
      el.removeEventListener("wheel", stopper);
    };
  }, [cle]);
  // Pendant la restauration automatique, on ne mémorise pas : sinon une
  // position plafonnée écraserait la vraie position à retrouver.
  const onScroll = () => { if (ref.current && !restaure.current) scrollMemoire_[cle] = ref.current.scrollTop; };
  return { ref, onScroll };
}

// Position de défilement horizontal du rail "Ça part bientôt" — quel que
// soit le thème actif (un seul rail ".bientot-rail" existe à la fois dans
// le DOM, celui du thème en cours). Sans ça, ouvrir une fiche en fin de
// rail puis revenir en arrière remontait tout en haut de la liste, ce qui
// devient très pénible maintenant que ce rail peut contenir 60 fiches.
let accueilBientotScrollLeft_ = 0; // (ancien, remplacé par accueilRailsScrollLeft_)
let accueilRailsScrollLeft_ = {}; // { "thème|rang du rail": scrollLeft }

/* ------------------------------------------------------------------ */
/* THÈME NETFLIX -- accueil dédié (NOUVEAU 19/11/2026)                 */
/* Rendu à la place de AccueilScreen uniquement quand le thème         */
/* "netflix" est actif. Les autres thèmes ne sont pas touchés.         */
/* ------------------------------------------------------------------ */
function NetflixLogo({ taille = 24 }) {
  const lettres = "CINEMAISON".split("");
  const n = lettres.length;
  return (
    <div aria-label="CinéMaison" style={{ display: "flex", fontFamily: "'Oswald', 'Arial Narrow', sans-serif", fontWeight: 700, fontSize: taille, color: T.accent, lineHeight: 1, whiteSpace: "nowrap", paddingBottom: Math.round(taille * 0.4) }}>
      {lettres.map((c, i) => {
        const t = (i - (n - 1) / 2) / ((n - 1) / 2);
        return (
          <span key={i} style={{ display: "inline-block", transform: `translateY(${(t * t * taille * 0.28).toFixed(1)}px) rotate(${(t * 9).toFixed(1)}deg) scaleY(1.35)`, transformOrigin: "50% 100%", margin: "0 -0.5px" }}>{c}</span>
        );
      })}
    </div>
  );
}

function langueCorrespond_(film, langue) {
  if (!langue) return true;
  const v = String(film.langue || "").toUpperCase();
  if (langue === "VF") return /\bVF\b/.test(v);
  if (langue === "VOST") return /VOST/.test(v);
  if (langue === "VO") return /\bVO\b/.test(v);
  return true;
}

// Tirage pondéré : les fiches qui partent bientôt ont 3x plus de chances
// (même principe que la suggestion des autres thèmes).
function tirerSuggestionNetflix_(pool, exclure) {
  if (!pool.length) return null;
  const candidats = exclure && pool.length > 1 ? pool.filter((f) => f.id !== exclure.id) : pool;
  const pondere = [];
  candidats.forEach((f) => {
    const j = computeExpiryDays(f);
    const poids = j != null && j >= 0 ? 3 : 1;
    for (let i = 0; i < poids; i++) pondere.push(f);
  });
  return pondere[Math.floor(Math.random() * pondere.length)];
}

function NfTile({ film, onOpen, largeur = 112, hauteur = 168, etiquetteArrivee }) {
  const jours = etiquetteArrivee ? null : computeExpiryDays(film);
  const arrivee = film.statutAcces === "Bientôt disponible";
  return (
    <button onClick={() => onOpen(film)} className="flex-shrink-0 text-left" style={{ width: largeur }} aria-label={film.titre}>
      <div className="relative overflow-hidden" style={{ width: largeur, height: hauteur, borderRadius: 4 }}>
        <Poster film={film} className="w-full h-full" />
        <TagPastille_ film={film} petit />
        {etiquetteArrivee && (
          <span className="absolute left-0 right-0 bottom-0 text-center" style={{ fontFamily: F.serif, background: ARRIVEE_COULEUR_V1, color: "#fff", fontSize: 10, fontWeight: 800, padding: "2px 0" }}>{etiquetteArrivee}</span>
        )}
        {jours != null && jours >= 0 && (
          <span className="absolute left-0 right-0 bottom-0 text-center" style={{ fontFamily: F.serif, background: arrivee ? ARRIVEE_COULEUR_V1 : (urgencyColor_(jours) || T.accent), color: "#fff", fontSize: 10, fontWeight: 800, padding: "2px 0" }}>
            <Jx_ signe={arrivee ? "J+" : "J-"} days={jours} />
          </span>
        )}
      </div>
      <p className="truncate" style={{ fontFamily: F.serif, fontSize: 10.5, fontWeight: 600, color: T.cream, marginTop: 5 }}>{film.titre}</p>
      <p className="truncate" style={{ fontFamily: F.serif, fontSize: 9, color: T.mutedDim, marginTop: 1 }}>{film.plateforme}{film.duree ? ` · ${film.duree}` : ""}</p>
      {(noteAffichable_(film) || tagInfo_(film)) && (
        <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.gold, fontWeight: 700, marginTop: 2 }}>{noteAffichable_(film) && <NoteInline film={film} />}<TagMot_ film={film} /></p>
      )}
    </button>
  );
}

function NfTop10Item({ rang, film, onOpen }) {
  // Chiffre en dégradé gris clair -> anthracite avec liseré clair (version B validée),
  // posé en bas à gauche de l'affiche qui le recouvre légèrement, comme sur Netflix.
  return (
    <div className="flex-shrink-0 flex items-start" style={{ marginLeft: 4 }}>
      <span aria-hidden="true" style={{ height: 144, display: "flex", alignItems: "flex-end", flexShrink: 0, marginRight: -4, position: "relative", zIndex: 1 }}>
        <span style={{ fontSize: 112, lineHeight: 0.74, fontWeight: 900, letterSpacing: -6, background: "linear-gradient(180deg, #E6E6E8 0%, #A0A0A4 48%, #3A3A3E 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", filter: "drop-shadow(1px 0 0 rgba(255,255,255,0.4)) drop-shadow(-1px 0 0 rgba(255,255,255,0.4)) drop-shadow(0 1px 0 rgba(255,255,255,0.4)) drop-shadow(0 -1px 0 rgba(255,255,255,0.4))", paddingRight: 6 }}>{rang}</span>
      </span>
      <div style={{ position: "relative", zIndex: 2 }}>
        <NfTile film={film} onOpen={onOpen} largeur={96} hauteur={144} />
      </div>
    </div>
  );
}

function NfRail({ titre, onMore, children }) {
  return (
    <section>
      <div className="flex items-baseline justify-between px-4 mt-5 mb-2">
        <h2 style={{ fontSize: 16, fontWeight: 700, color: T.cream }}>{titre}</h2>
        {onMore && <button onClick={onMore} style={{ fontFamily: F.serif, fontSize: 11, color: T.muted }}>Voir tout ›</button>}
      </div>
      <div className="flex gap-1.5 overflow-x-auto px-4 pb-1" style={{ scrollbarWidth: "none" }}>{children}</div>
    </section>
  );
}

const NF_ONGLETS = [
  { id: "accueil", label: "Accueil" },
  { id: "Film", label: "Films" },
  { id: "Série", label: "Séries" },
  { id: "Documentaire", label: "Docu" },
  { id: "Spectacle", label: "Spect" },
];

function AccueilNetflix({ films, onOpen, onSearch, onMenu, onNavigate, nbAccueil }) {
  const scrollM = useScrollMemoire_("accueil-netflix");
  const [onglet, setOnglet] = useState("accueil");
  const [langue, setLangue] = useState(null);
  const [langueMenu, setLangueMenu] = useState(false);
  // « Ce soir, j'ai… » : durée max choisie (en minutes), null = filtre inactif.
  const [soirMax, setSoirMax] = useState(null);
  const [soirMenu, setSoirMenu] = useState(false);

  const base = useMemo(
    () => films.filter((f) => !isArchived(f) && (onglet === "accueil" || f.type === onglet) && langueCorrespond_(f, langue)),
    [films, onglet, langue]
  );
  const top10 = useMemo(
    () => base
      .filter((f) => f.statutAcces !== "Bientôt disponible")
      .map((f) => ({ f, j: computeExpiryDays(f) }))
      .filter((x) => x.j != null && x.j >= 0)
      .sort((a, b) => a.j - b.j || heureDepartMin_(a.f) - heureDepartMin_(b.f))
      .slice(0, nbAccueil)
      .map((x) => x.f),
    [base, nbAccueil]
  );
  // Films disponibles, durée connue et <= durée choisie ; départs imminents d'abord.
  const soirFilms = useMemo(() => {
    if (soirMax == null) return [];
    return base
      .filter((f) => f.type === "Film" && f.statutAcces !== "Bientôt disponible")
      .map((f) => ({ f, m: parseDureeMinutes(f.duree), j: computeExpiryDays(f) }))
      .filter((x) => x.m != null && x.m <= soirMax)
      .sort((a, b) => (a.j != null && a.j >= 0 ? a.j : 99999) - (b.j != null && b.j >= 0 ? b.j : 99999) || heureDepartMin_(a.f) - heureDepartMin_(b.f) || a.m - b.m)
      .map((x) => x.f);
  }, [base, soirMax]);
  const surprendsMoi = () => {
    const films_ = soirMax != null
      ? soirFilms
      : base.filter((f) => f.type === "Film" && f.statutAcces !== "Bientôt disponible");
    if (films_.length === 0) return;
    setSoirMenu(false);
    onOpen(films_[Math.floor(Math.random() * films_.length)]);
  };
  const soirLabel = (m) => (m % 60 === 0 ? `${m / 60}h` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`);
  const derniers = useMemo(() => [...base].reverse().slice(0, nbAccueil), [base, nbAccueil]);
  const bientotDispo = useMemo(
    () => [...base].reverse().filter((f) => f.statutAcces === "Bientôt disponible" && !estVientDArriver_(f)).slice(0, nbAccueil),
    [base, nbAccueil]
  );
  const vientDArriverNf = useMemo(
    () => base.filter(estVientDArriver_).sort((a, b) => joursDepuisArrivee_(a) - joursDepuisArrivee_(b)).slice(0, nbAccueil),
    [base, nbAccueil]
  );

  // Suggestion : mémorisée par id (comme les autres thèmes) pour survivre
  // à l'aller-retour vers une fiche.
  const pool = useMemo(() => {
    const films_ = base.filter((f) => f.type === "Film");
    return films_.length > 0 ? films_ : base;
  }, [base]);
  const [sugId, setSugId] = useState(accueilSuggestionId_);
  const suggestion = useMemo(() => {
    const memo = sugId ? pool.find((f) => f.id === sugId) : null;
    return memo || tirerSuggestionNetflix_(pool, null);
  }, [pool, sugId]);
  useEffect(() => { if (suggestion) accueilSuggestionId_ = suggestion.id; }, [suggestion]);
  const autreIdee = () => {
    const c = tirerSuggestionNetflix_(pool, suggestion);
    setSugId(c ? c.id : null);
  };
  const genres = suggestion ? String(suggestion.genre || "").split(/[,/]/).map((g) => g.trim()).filter(Boolean).slice(0, 3) : [];

  const pillule = (actif) => ({
    fontFamily: F.serif, padding: "6px 12px", borderRadius: 999, fontSize: 12.5, whiteSpace: "nowrap", flexShrink: 0,
    fontWeight: actif ? 700 : 400, color: actif ? "#fff" : "#E5E5E5", background: actif ? "rgba(255,255,255,0.25)" : "transparent",
  });

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-4 relative" style={{ background: T.bg, fontFamily: F.serif }}>
      <div className="sticky top-0 z-20" style={{ background: "linear-gradient(180deg, #141414 88%, rgba(20,20,20,0))", paddingTop: "max(12px, env(safe-area-inset-top))" }}>
        <div className="flex items-center justify-between px-4">
          <NetflixLogo taille={25} />
          <div className="flex items-center gap-4">
            <button onClick={onSearch} aria-label="Rechercher"><Search size={20} color="#fff" /></button>
            <button onClick={onMenu} aria-label="Menu"><Menu size={22} color="#fff" /></button>
          </div>
        </div>
        <div className="flex items-center gap-1 px-3 pt-1 pb-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {NF_ONGLETS.map((o) => (
            <button key={o.id} onClick={() => setOnglet(o.id)} style={pillule(onglet === o.id)}>{o.label}</button>
          ))}
          <button onClick={() => setLangueMenu(true)} style={{ ...pillule(!!langue), display: "flex", alignItems: "center", gap: 4 }}>
            {langue ? `Langue : ${langue}` : "Langue"} <ChevronDown size={13} />
          </button>
          <button onClick={() => setSoirMenu(true)} style={{ ...pillule(soirMax != null), display: "flex", alignItems: "center", gap: 4 }}>
            <Clock size={13} /> {soirMax != null ? `≤ ${soirLabel(soirMax)}` : "Ce soir"}
          </button>
        </div>
      </div>

      {langueMenu && (
        <div onClick={() => setLangueMenu(false)} className="fixed inset-0 z-50 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div onClick={(e) => e.stopPropagation()} className="rounded-t-2xl px-5 pt-4" style={{ background: T.surface, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p className="mb-3" style={{ fontSize: 15, fontWeight: 700, color: T.cream }}>Explorer par langue</p>
            {[null, "VF", "VOST", "VO"].map((l) => (
              <button key={l || "toutes"} onClick={() => { setLangue(l); setLangueMenu(false); }} className="w-full text-left py-3" style={{ fontFamily: F.serif, borderBottom: `1px solid ${T.line}`, fontSize: 14, color: langue === l ? T.accent : T.cream, fontWeight: langue === l ? 700 : 400 }}>
                {l || "Toutes les langues"}
              </button>
            ))}
            <p className="mt-3" style={{ fontSize: 11, color: T.mutedDim }}>Seules les fiches dont la langue est renseignée apparaissent avec un filtre.</p>
          </div>
        </div>
      )}

      {soirMenu && (
        <div onClick={() => setSoirMenu(false)} className="fixed inset-0 z-50 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div onClick={(e) => e.stopPropagation()} className="rounded-t-2xl px-5 pt-4" style={{ background: T.surface, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p className="mb-3" style={{ fontSize: 15, fontWeight: 700, color: T.cream }}>Ce soir, j'ai…</p>
            <div className="flex flex-wrap gap-2">
              {[60, 90, 120, 150].map((m) => (
                <button key={m} onClick={() => { setSoirMax(soirMax === m ? null : m); setSoirMenu(false); }} style={{ fontFamily: F.serif, fontSize: 13.5, padding: "8px 16px", borderRadius: 999, fontWeight: soirMax === m ? 700 : 500, color: "#fff", background: soirMax === m ? T.accent : "transparent", border: `1px solid ${soirMax === m ? T.accent : "#666"}` }}>
                  {soirLabel(m)}
                </button>
              ))}
              {soirMax != null && (
                <button onClick={() => { setSoirMax(null); setSoirMenu(false); }} style={{ fontFamily: F.serif, fontSize: 13, padding: "8px 12px", color: T.muted }}>Enlever le filtre</button>
              )}
            </div>
            <button onClick={surprendsMoi} className="w-full flex items-center justify-center gap-2 mt-4" style={{ fontFamily: F.serif, background: "#fff", color: "#000", fontWeight: 700, fontSize: 14, padding: "10px 0", borderRadius: 4 }}>
              <Shuffle size={15} /> Surprends-moi
            </button>
            <p className="mt-3" style={{ fontSize: 11, color: T.mutedDim }}>Films disponibles dont la durée est connue. Ceux qui partent bientôt passent en premier.</p>
          </div>
        </div>
      )}

      {soirMax != null && (
        soirFilms.length > 0 ? (
          <div style={{ paddingBottom: 22 }}>
            <NfRail titre={`Films de ${soirLabel(soirMax)} maximum`}>
              {soirFilms.map((f) => <NfTile key={f.id} film={f} onOpen={onOpen} />)}
            </NfRail>
          </div>
        ) : (
          <p className="px-4 mt-4" style={{ fontSize: 13, color: T.muted }}>Aucun film de {soirLabel(soirMax)} maximum pour l'instant.</p>
        )
      )}

      {suggestion ? (
        <div className="relative" style={{ marginTop: -8 }}>
          <div className="absolute inset-0 overflow-hidden">
            <Poster film={suggestion} className="w-full h-full" style={{ filter: "blur(28px) brightness(0.55)", transform: "scale(1.3)" }} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(20,20,20,0.2) 0%, ${T.bg} 96%)` }} />
          </div>
          <div className="relative flex flex-col items-center px-4" style={{ paddingTop: 14, paddingBottom: 12 }}>
            <button onClick={() => onOpen(suggestion)} aria-label={suggestion.titre} className="relative" style={{ width: 205, height: 308, borderRadius: 6, overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,0.7)" }}>
              <Poster film={suggestion} className="w-full h-full" />
              <TagPastille_ film={suggestion} haut />
            </button>
            <p className="mt-3 text-center" style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>{suggestion.titre}</p>
            {genres.length > 0 && <p className="mt-1" style={{ fontSize: 11.5, color: "#E5E5E5" }}>{genres.join(" • ")}</p>}
            <div className="flex gap-2.5 mt-3.5">
              <button onClick={() => onOpen(suggestion)} className="flex items-center gap-2" style={{ fontFamily: F.serif, background: "#fff", color: "#000", fontWeight: 700, fontSize: 14, padding: "9px 22px", borderRadius: 4 }}>
                <Play size={15} fill="#000" strokeWidth={0} /> Voir la fiche
              </button>
              <button onClick={autreIdee} className="flex items-center gap-2" style={{ fontFamily: F.serif, background: "rgba(109,109,110,0.7)", color: "#fff", fontWeight: 700, fontSize: 14, padding: "9px 18px", borderRadius: 4 }}>
                <RefreshCw size={14} /> Autre idée
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="px-4 mt-8 text-center" style={{ fontSize: 13, color: T.muted }}>Aucune fiche pour ce filtre.</p>
      )}

      {top10.length > 0 && (
        <NfRail titre={`Top ${top10.length} des départs imminents`} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>
          {top10.map((f, i) => <NfTop10Item key={f.id} rang={i + 1} film={f} onOpen={onOpen} />)}
        </NfRail>
      )}
      {derniers.length > 0 && (
        <NfRail titre="Derniers ajouts" onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>
          {derniers.map((f) => <NfTile key={f.id} film={f} onOpen={onOpen} />)}
        </NfRail>
      )}
      {vientDArriverNf.length > 0 && (
        <NfRail titre="Vient d'arriver" onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>
          {vientDArriverNf.map((f) => <NfTile key={f.id} film={f} onOpen={onOpen} etiquetteArrivee={libelleArrivee_(joursDepuisArrivee_(f))} />)}
        </NfRail>
      )}
      {bientotDispo.length > 0 && (
        <NfRail titre="Bientôt disponible" onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>
          {bientotDispo.map((f) => <NfTile key={f.id} film={f} onOpen={onOpen} />)}
        </NfRail>
      )}
      {onglet === "accueil" && !langue && <AccueilSuggestionsRail onNavigate={onNavigate} />}
    </div>
  );
}

function AccueilScreen({ films, onOpen, onSearch, onMenu, onAdd, onNavigate, nbAccueil }) {
  const scrollM = useScrollMemoire_("accueil");

  // MODIFIÉ (16/10/2026) -- restaure la position horizontale de TOUS les rails
  // de l'accueil (Ça part bientôt, Derniers ajouts, etc.), pas seulement du
  // rail "Ça part bientôt" : ouvrir une fiche au milieu de "Derniers ajouts"
  // puis revenir remettait ce rail tout à gauche (signalé par Ben, thème
  // Chaîne Cryptée). Chaque rail est repéré par son rang dans l'écran (et le
  // thème actif). Écoute en phase de capture car "scroll" ne remonte pas en DOM.
  useLayoutEffect(() => {
    const racine = scrollM.ref.current;
    if (!racine) return;
    const rails = () => Array.from(racine.querySelectorAll(".overflow-x-auto"));
    const cle = (n) => CURRENT_THEME + "|" + n;
    let arret = false;
    let restauration = true;
    const debut = Date.now();
    const appliquer = () => {
      if (arret) return;
      let tousOk = true;
      rails().forEach((r, n) => {
        const cible = accueilRailsScrollLeft_[cle(n)] || 0;
        if (cible && Math.abs(r.scrollLeft - cible) > 2) {
          r.scrollLeft = cible;
          if (Math.abs(r.scrollLeft - cible) > 2) tousOk = false;
        }
      });
      if (tousOk || Date.now() - debut > 2000) { restauration = false; return; }
      requestAnimationFrame(appliquer);
    };
    appliquer();
    const stopper = () => { arret = true; restauration = false; };
    racine.addEventListener("touchstart", stopper, { passive: true });
    const handler = (e) => {
      if (restauration) return;
      const t = e.target;
      if (t && t.classList && t.classList.contains("overflow-x-auto")) {
        const n = rails().indexOf(t);
        if (n >= 0) accueilRailsScrollLeft_[cle(n)] = t.scrollLeft;
      }
    };
    document.addEventListener("scroll", handler, true);
    return () => {
      arret = true;
      racine.removeEventListener("touchstart", stopper);
      document.removeEventListener("scroll", handler, true);
    };
  }, []);

  const bientot = useMemo(() => {
    return films
      // CORRECTIF (27/09/2026) -- une fiche "Bientôt disponible"
      // (statutAcces) utilise dateAuto pour stocker sa date
      // d'ARRIVÉE, pas une date de départ (même champ Sheet des deux
      // côtés -- voir 11_CONTROLE_PRIME_OFFICIEL.gs). Exclue ici
      // (uniquement de CETTE liste, pas de computeExpiryDays lui-même,
      // qui reste utilisé tel quel par le badge "Bientôt disponible")
      // -- sans ça, un film qui arrive dans 4 jours ressortait aussi
      // dans "Ça part bientôt" comme s'il partait dans 4 jours (même
      // film, deux badges contradictoires -- signalé par Ben avec
      // capture à l'appui, "Quand Harry rencontre Sally").
      .filter((f) => f.statutAcces !== "Bientôt disponible")
      .map((f) => ({ f, days: computeExpiryDays(f) }))
      .filter((x) => x.days != null && x.days >= 0)
      .sort((a, b) => a.days - b.days || heureDepartMin_(a.f) - heureDepartMin_(b.f))
      .slice(0, nbAccueil)
      .map((x) => x.f);
  }, [films, nbAccueil]);

  // L'API renvoie les films dans l'ordre des lignes du Sheet, qui est
  // fiable pour l'ordre d'ajout (les nouvelles fiches sont ajoutées en bas).
  // Les ID ne sont volontairement pas utilisés pour ce tri : certains sont
  // séquentiels (FILM0001...) mais d'autres, issus d'anciens imports, sont
  // des identifiants aléatoires — les mélanger fausse le classement.
  const derniers = useMemo(() => {
    return [...films].reverse().slice(0, nbAccueil);
  }, [films, nbAccueil]);

  // "Bientôt disponible" (V1, 08/09/2026) -- Type mis à jour
  // automatiquement par le contrôle Prime (voir 11_CONTROLE_PRIME_OFFICIEL.gs).
  // Les plus récemment repérés d'abord (même logique que "derniers").
  const bientotDisponible = useMemo(() => {
    return [...films].reverse().filter((f) => f.statutAcces === "Bientôt disponible" && !estVientDArriver_(f)).slice(0, nbAccueil);
  }, [films, nbAccueil]);
  // NOUVEAU (23/12/2026) -- « Vient d'arriver » : films disponibles depuis moins de 72 h.
  const vientDArriver = useMemo(() => {
    return films.filter(estVientDArriver_).sort((a, b) => joursDepuisArrivee_(a) - joursDepuisArrivee_(b)).slice(0, nbAccueil);
  }, [films, nbAccueil]);

  // "Ce soir on a X minutes" — filtre optionnel de durée pour la
  // suggestion, qui priorise en plus les films qui expirent bientôt parmi
  // ceux qui rentrent dans le créneau choisi (combine les deux forces de
  // l'appli : bibliothèque + urgence d'expiration). Initialisé depuis la
  // variable module-level pour survivre à l'aller-retour vers une fiche.
  const [dureeFiltre, setDureeFiltreState] = useState(accueilDureeFiltre_);
  const setDureeFiltre = (v) => { accueilDureeFiltre_ = v; setDureeFiltreState(v); };

  const buildSuggestionPool_ = (bucketId) => {
    const nonArchives = films.filter((f) => !isArchived(f));
    let eligibles = nonArchives.filter((f) => f.type === "Film");
    if (eligibles.length === 0) eligibles = nonArchives.length > 0 ? nonArchives : films;
    const bucket = DUREE_BUCKETS.find((b) => b.id === bucketId);
    if (bucket) {
      // Filtre strict : si rien ne correspond au créneau choisi, le pool
      // reste vide (pas de repli sur un autre film) — l'Accueil affiche
      // alors un message plutôt que de proposer une durée non demandée.
      eligibles = eligibles.filter((f) => {
        const mins = parseDureeMinutes(f.duree);
        return mins != null && mins >= bucket.min && mins <= bucket.max;
      });
    }
    return eligibles;
  };
  // Tire un film dans le pool en favorisant (sans jamais exclure) ceux qui
  // expirent bientôt — tirage pondéré plutôt que restreint à un sous-groupe
  // "urgent" : l'ancienne version limitait le tirage aux seuls films ayant
  // une date d'expiration connue, ce qui donnait l'impression de toujours
  // revoir les 3 mêmes titres dès que le pool filtré était petit (ex. les
  // films de moins de 60min, dont peu ont une date renseignée).
  const pickFromPool_ = (pool, exclude) => {
    if (pool.length === 0) return null;
    const candidates = exclude && pool.length > 1 ? pool.filter((f) => f.id !== exclude.id) : pool;
    if (candidates.length === 0) return pool[0];
    const weighted = [];
    candidates.forEach((f) => {
      const days = computeExpiryDays(f);
      const weight = days != null && days >= 0 ? 3 : 1; // urgent = 3x plus de chances, jamais 0
      for (let i = 0; i < weight; i++) weighted.push(f);
    });
    return weighted[Math.floor(Math.random() * weighted.length)];
  };

  // Suggestion elle-même mémorisée par id — évite qu'ouvrir une fiche puis
  // revenir en arrière retire un nouveau film au hasard (perturbant si on
  // voulait justement revenir à cette suggestion après avoir juste consulté
  // le détail d'un autre film depuis "Ça part bientôt" par exemple).
  const [suggestion, setSuggestionState] = useState(() => {
    const remembered = accueilSuggestionId_ ? films.find((f) => f.id === accueilSuggestionId_) : null;
    return remembered || pickFromPool_(buildSuggestionPool_(accueilDureeFiltre_), null);
  });
  const setSuggestion = (updater) => {
    setSuggestionState((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      accueilSuggestionId_ = next ? next.id : null;
      return next;
    });
  };
  // Bouton "changer la suggestion" — retire un nouveau film dans le pool
  // courant (respecte le filtre de durée actif), en évitant si possible de
  // retomber sur le même.
  const reshuffleSuggestion = () => {
    setSuggestion((current) => pickFromPool_(buildSuggestionPool_(dureeFiltre), current));
  };
  const changeDureeFiltre = (bucketId) => {
    setDureeFiltre(bucketId);
    setSuggestion((current) => pickFromPool_(buildSuggestionPool_(bucketId), current));
  };

  const DUREE_FILTRE_OPTIONS = [{ id: null, label: "Tous", hint: null }, ...DUREE_BUCKETS.map((b) => ({ id: b.id, label: b.label, hint: b.hint }))];
  const [dureeMenuOpen, setDureeMenuOpen] = useState(false);
  const dureeActiveLabel = DUREE_FILTRE_OPTIONS.find((o) => o.id === dureeFiltre)?.label || "Tous";

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-4 relative" style={CURRENT_THEME === "springfield" ? { background: "linear-gradient(180deg, #3F9BDB 0%, #6EC0EA 45%, #A9DCF2 100%)" } : undefined}>
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 pb-4" style={{ background: CURRENT_THEME === "springfield" ? "transparent" : T.bg, paddingTop: "max(16px, env(safe-area-inset-top))" }}>
        <button onClick={onMenu} className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: T.surface, border: `1px solid ${T.accentSecondary}55` }}>
          <Menu size={16} color={T.accentSecondary} />
        </button>
        <div className="flex items-center gap-2">
          <LogoMark />
          <h1 style={{ fontFamily: F.marquee, fontSize: 26, color: T.accent, letterSpacing: 1 }}>CINÉMAISON</h1>
        </div>
        <div style={{ width: 36 }} />
      </div>

      <div className="px-4 mb-3 flex items-center gap-2 relative" style={{ zIndex: 2 }}>
        <button
          onClick={onSearch}
          className="flex-1 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5"
          style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, borderRadius: T.radius }}
        >
          <Search size={15} color={T.mutedDim} />
          <span style={{ fontFamily: F.serif, fontSize: 13.5, color: T.mutedDim }}>Titre, réalisateur, acteur…</span>
                  </button>
        {/* "Ce soir on a X minutes" — un seul bouton compact à côté de la   */}
        {/* recherche (au lieu d'une rangée de chips qui surchargeait        */}
        {/* l'Accueil) ; il ouvre un petit menu listant les créneaux avec    */}
        {/* leur durée indiquée. */}
        <button onClick={() => setDureeMenuOpen(true)} className="flex-shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-2.5"
          style={{ background: dureeFiltre ? T.accentSoft : T.surface, border: `${T.borderWidth}px solid ${dureeFiltre ? T.accent + "66" : T.line}`, borderRadius: T.radius }}>
          <Clock size={14} color={dureeFiltre ? T.accent : T.mutedDim} />
          <span style={{ fontFamily: F.mono, fontSize: 10, color: dureeFiltre ? T.accent : T.mutedDim, fontWeight: dureeFiltre ? 700 : 400, whiteSpace: "nowrap" }}>{dureeActiveLabel}</span>
        </button>
      </div>

      {dureeMenuOpen && (
        <div onClick={() => setDureeMenuOpen(false)} className="fixed inset-0 z-50 flex flex-col justify-end" style={{ background: "rgba(10,8,6,0.75)" }}>
          <div onClick={(e) => e.stopPropagation()} className="rounded-t-2xl overflow-hidden" style={{ background: T.bg, border: `1px solid ${T.line}`, borderBottom: "none" }}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>CE SOIR, ON A</span>
              <button onClick={() => setDureeMenuOpen(false)}><X size={18} color={T.muted} /></button>
            </div>
            <div className="px-5 pb-6">
              {DUREE_FILTRE_OPTIONS.map((opt, i) => {
                const active = dureeFiltre === opt.id;
                return (
                  <button key={opt.label} onClick={() => { changeDureeFiltre(opt.id); setDureeMenuOpen(false); }}
                    className="w-full flex items-center justify-between py-3"
                    style={{ borderBottom: i < DUREE_FILTRE_OPTIONS.length - 1 ? `1px solid ${T.line}` : "none" }}>
                    <span style={{ fontFamily: F.serif, fontSize: 14, color: active ? T.accent : T.cream }}>
                      {opt.label}{opt.hint ? ` (${opt.hint})` : ""}
                    </span>
                    {active && <Check size={16} color={T.accent} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filtre durée strict : aucun film ne correspond au créneau choisi —  */}
      {/* affiché une seule fois ici (indépendant du thème actif) plutôt que  */}
      {/* de laisser chaque rendu par thème deviner un état vide différent.   */}
      {!suggestion && dureeFiltre && (
        <div className="px-4 mb-6">
          <div className="rounded-xl p-4 text-center" style={{ background: T.surfaceRaised, border: `1px solid ${T.line}` }}>
            <Clock size={18} color={T.mutedDim} style={{ margin: "0 auto 8px" }} />
            <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>
              Pas de film disponible sur le temps choisi
            </p>
            <button onClick={() => changeDureeFiltre(null)} className="mt-2" style={{ fontFamily: F.mono, fontSize: 10, color: T.accent, fontWeight: 700 }}>
              VOIR TOUS LES FILMS
            </button>
          </div>
        </div>
      )}

      {/* Salle Privée : bandeau vedette pleine largeur en haut, façon */}
      {/* Netflix/Apple TV+, à la place du ticket classique en bas de page. */}
      {suggestion && CURRENT_THEME === "salle" && (
        <div className="px-4 mb-8 relative">
          <span className="block mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, letterSpacing: 1.5, fontWeight: 600 }}>SUGGESTION DU SOIR</span>
          <button onClick={() => onOpen(suggestion)} className="relative w-full text-left rounded-2xl overflow-hidden block" style={{ height: 220 }}>
            <Poster film={suggestion} className="absolute inset-0 w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={suggestion} haut />
            {/* Dégradé renforcé : la zone de texte doit rester lisible même sur */}
            {/* une affiche très claire (ex. fond blanc/brumeux). */}
            <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(20,17,24,0.97) 35%, rgba(20,17,24,0.55) 65%, transparent 100%)" }} />
            <div className="absolute left-5 right-5 bottom-5">
              <h2 style={{ fontFamily: F.marquee, fontSize: 26, color: T.cream, lineHeight: 1.05, textShadow: "0 2px 10px rgba(0,0,0,0.85)" }}>{suggestion.titre}</h2>
              <div className="flex items-center gap-2 mt-2.5">
                <PlatformIcon label={suggestion.plateforme} />
                {parseRating(suggestion.noteLetterboxd) != null && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1" style={{ background: T.accentSoft }}>
                    <Star size={11} color={T.accent} fill={T.accent} strokeWidth={0} />
                    <span style={{ fontFamily: F.mono, fontSize: 11, color: T.accent, fontWeight: 600 }}>{parseRating(suggestion.noteLetterboxd).toFixed(2)}</span>
                  </span>
                )}
                {suggestion.duree && (
                  <span style={{ fontFamily: F.mono, fontSize: 11, color: T.cream, textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>{suggestion.duree}</span>
                )}
              </div>
              {suggestion.synopsis && (
                <p className="mt-2" style={{ fontFamily: F.serif, fontSize: 11.5, color: T.cream, lineHeight: 1.5, textShadow: "0 1px 6px rgba(0,0,0,0.9)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
              )}
            </div>
          </button>
          <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ top: 34, right: 28, width: 26, height: 26, borderRadius: "50%", background: "rgba(0,0,0,0.5)" }}>
            <RefreshCw size={12} color="#fff" />
          </button>
        </div>
      )}

      {/* Jardin d'Hiver : bandeau vedette en forme de galet, teinte pleine    */}
      {/* (pas de photo pleine largeur) — esprit carte postale posée.         */}

      {/* Bulle BD : la suggestion devient une grande bulle de dialogue qui  */}
      {/* "sort" du cadre avec sa pointe — au lieu du ticket classique.      */}


      {/* Table lumineuse : suggestion sur écran lumineux, filet rouge —     */}
      {/* positionnée avant "Ça part bientôt" (ordre Suggestion → Bientôt →  */}
      {/* Ajouts).                                                           */}

      {/* Table lumineuse : bande de pellicule négative, esprit visionneuse  */}
      {/* de table lumineuse — filet rouge, perforations fines.              */}
      {/* Table lumineuse : même style de carte que "Derniers ajouts" (via  */}
      {/* MiniCard) — plus de bandeau noir ni de overflow-hidden qui        */}
      {/* rognait les perforations en pointillé de la pellicule.            */}

      {/* Letterboxd : cartes sombres, note en étoiles vertes, esprit        */}
      {/* application communautaire de cinéphiles. Ordre Suggestion →        */}
      {/* Bientôt → Ajouts, regroupé ici pour le contrôler.                  */}
      {suggestion && CURRENT_THEME === "letterboxd" && (
        <>
          <div className="relative">
            <SectionTitle icon={Shuffle}>SUGGESTION DU SOIR</SectionTitle>
            <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, borderRadius: "50%", background: T.surfaceRaised }}>
              <RefreshCw size={11} color={T.muted} />
            </button>
          </div>
          <div className="mx-4 mb-6 flex gap-3 p-3" style={{ background: T.surface, borderRadius: T.radiusSm }}>
            <div className="relative flex-shrink-0"><Poster film={suggestion} className="flex-shrink-0" style={{ width: 64, height: 90, borderRadius: 4 }} /><TagPastille_ film={suggestion} /></div>
            <div className="min-w-0">
              <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 14, color: T.cream }}>{suggestion.titre}</p>
              <p style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 3 }}>
                {suggestion.annee}{suggestion.duree ? ` · ${suggestion.duree}` : ""}{suggestion.plateforme ? ` · ${suggestion.plateforme}` : ""}
                {noteAffichable_(suggestion) && (
                  <> · <NoteInline film={suggestion} /></>
                )}
                {tagInfo_(suggestion) && <> · <TagMot_ film={suggestion} /></>}
              </p>
              {suggestion.synopsis && (
                <p className="mt-1.5" style={{ fontFamily: F.serif, fontSize: 10, color: T.muted, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
              )}
            </div>
          </div>
        </>
      )}

      {bientot.length > 0 && CURRENT_THEME === "letterboxd" && (
        <>
          <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
            {bientot.map((f) => {
              const days = computeExpiryDays(f);
              const rating = parseRating(f.noteLetterboxd);
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                  <div className="relative overflow-hidden" style={{ height: 140, borderRadius: T.radiusSm }}>
                    <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                    {days != null && <span className="absolute" style={{ top: 4, right: 4, background: urgencyColor_(days), color: "#fff", fontSize: 8, fontWeight: 700, padding: "1px 5px", borderRadius: 3 }}><Jx_ signe="J-" days={days} /></span>}
                    {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (
                      <span className="absolute" style={{ top: 4, left: 4, background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontSize: 7.5, fontWeight: 700, padding: "2px 5px", borderRadius: 3 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                    )}
                  </div>
                  <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontSize: 10, fontWeight: 600, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, marginTop: 1 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                  </p>
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                  {(noteAffichable_(f) || tagInfo_(f)) && (
                    <p className="flex items-center gap-1.5" style={{ color: T.accent, fontSize: 9, marginTop: 1, fontFamily: F.mono, fontWeight: 700 }}>{noteAffichable_(f) && <NoteInline film={f} />}<TagMot_ film={f} /></p>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {bientotDisponible.length > 0 && CURRENT_THEME === "letterboxd" && (
        <>
          <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
            {bientotDisponible.map((f) => {
              const rating = parseRating(f.noteLetterboxd);
              const jours = computeExpiryDays(f);
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                  <div className="relative overflow-hidden" style={{ height: 140, borderRadius: T.radiusSm }}>
                    <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                    {jours != null && <span className="absolute" style={{ top: 4, right: 4, background: ARRIVEE_COULEUR_V1, color: "#fff", fontSize: 8, fontWeight: 700, padding: "1px 5px", borderRadius: 3 }}>J+{jours}</span>}
                  </div>
                  <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontSize: 10, fontWeight: 600, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, marginTop: 1 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                  </p>
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                  {(noteAffichable_(f) || tagInfo_(f)) && (
                    <p className="flex items-center gap-1.5" style={{ color: T.accent, fontSize: 9, marginTop: 1, fontFamily: F.mono, fontWeight: 700 }}>{noteAffichable_(f) && <NoteInline film={f} />}<TagMot_ film={f} /></p>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {derniers.length > 0 && CURRENT_THEME === "letterboxd" && (
        <>
          <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
            {derniers.map((f) => {
              const rating = parseRating(f.noteLetterboxd);
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                  <div className="relative overflow-hidden" style={{ height: 140, borderRadius: T.radiusSm }}>
                    <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                    <BadgeJoursCoin_ film={f} />
                    {STATUT_DISPO_BADGE_V1[f.statutAcces] && (
                      <span className="absolute" style={{ top: 4, right: 4, background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontSize: 7.5, fontWeight: 700, padding: "2px 5px", borderRadius: 3 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                    )}
                  </div>
                  <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontSize: 10, fontWeight: 600, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, marginTop: 1 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                  </p>
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                  {(noteAffichable_(f) || tagInfo_(f)) && (
                    <p className="flex items-center gap-1.5" style={{ color: T.accent, fontSize: 9, marginTop: 1, fontFamily: F.mono, fontWeight: 700 }}>{noteAffichable_(f) && <NoteInline film={f} />}<TagMot_ film={f} /></p>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}



      {/* Pop Art : cadres colorés flashy (rose/cyan/jaune/violet en rotation) */}
      {/* autour des vraies affiches — texte du titre volontairement sobre.    */}
      {/* Pop Art : ordre spécifique — Suggestion, puis Ça part bientôt,    */}
      {/* puis Derniers ajouts — regroupés ici en un seul bloc pour          */}
      {/* contrôler l'ordre (les 3 zones sont normalement à 3 endroits       */}
      {/* distincts du fichier, partagés avec les autres thèmes).            */}
      {/* Springfield : ciel + nuages en grappes (cercles superposés,       */}
      {/* comme le générique) uniquement sur l'Accueil — la Fiche reste sur */}
      {/* le jaune uni (T.bg). Suggestion → Bientôt → Ajouts.               */}
      {CURRENT_THEME === "springfield" && (
        <>
          {[
            [-30, 55, 0.9], [190, 40, 0.7], [-40, 145, 0.6], [210, 160, 0.85],
            [60, 230, 0.5], [-20, 520, 0.65], [200, 560, 0.55], [40, 780, 0.6], [-30, 980, 0.5],
          ].map(([x, y, s], i) => (
            <div key={i} className="absolute" style={{ left: x, top: y, zIndex: 0 }}>
              <div className="absolute" style={{ background: "#fff", borderRadius: 50, width: 130 * s, height: 38 * s, left: 0, top: 26 * s }} />
              <div className="absolute rounded-full" style={{ background: "#fff", width: 55 * s, height: 55 * s, left: 5 * s, top: 0 }} />
              <div className="absolute rounded-full" style={{ background: "#fff", width: 75 * s, height: 75 * s, left: 35 * s, top: -14 * s }} />
              <div className="absolute rounded-full" style={{ background: "#fff", width: 58 * s, height: 58 * s, left: 82 * s, top: 2 * s }} />
              <div className="absolute rounded-full" style={{ background: "#fff", width: 40 * s, height: 40 * s, left: 105 * s, top: 14 * s }} />
            </div>
          ))}

          {/* Tout le vrai contenu est regroupé dans UN SEUL conteneur       */}
          {/* positionné + z-index élevé, pour être garanti au-dessus des    */}
          {/* nuages quel que soit l'élément (un simple <div> non positionné */}
          {/* passe toujours SOUS un élément positionné, même placé avant    */}
          {/* dans le code — c'était le bug des nuages qui mangeaient les    */}
          {/* affiches et le texte).                                        */}
          <div className="relative" style={{ zIndex: 2 }}>

          {suggestion && (
            <>
              <div className="relative px-4 mb-2">
                <SpringfieldTitle>SUGGESTION DU SOIR</SpringfieldTitle>
                <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 26, height: 26, borderRadius: "50%", background: "#fff", border: `2px solid ${T.accentSecondary}` }}>
                  <RefreshCw size={12} color={T.accentSecondary} />
                </button>
              </div>
              <div className="px-4 mb-6">
                <button onClick={() => onOpen(suggestion)} className="w-full flex gap-3 text-left p-2.5" style={{ background: "#fff", border: `2px solid ${T.accentSecondary}`, borderRadius: T.radius }}>
                  <div className="relative flex-shrink-0"><Poster film={suggestion} className="flex-shrink-0" style={{ width: 70, height: 96, borderRadius: 6, objectFit: "cover" }} /><TagPastille_ film={suggestion} /></div>
                  <div className="min-w-0 flex flex-col justify-center">
                    <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 14, color: "#1c3350" }}>{suggestion.titre}</p>
                    <p style={{ fontFamily: F.mono, fontSize: 9.5, color: "#1c3350", fontWeight: 700, marginTop: 3 }}>
                      {suggestion.plateforme}{suggestion.duree ? ` · ${suggestion.duree}` : ""}
                      {noteAffichable_(suggestion) && (
                        <> · <NoteInline film={suggestion} /></>
                      )}
                      {tagInfo_(suggestion) && <> · <TagMot_ film={suggestion} clair /></>}
                    </p>
                      {autresPlateformesPourFilm_(suggestion, films).length > 0 && (
                        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(suggestion, films).join(", ")}</p>
                      )}
                    {suggestion.synopsis && (
                      <p className="mt-1" style={{ fontFamily: F.serif, fontSize: 9.5, color: "#3f6485", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
                    )}
                  </div>
                </button>
              </div>
            </>
          )}

          {bientot.length > 0 && (
            <>
              <div className="relative px-4 mb-2.5">
                <SpringfieldTitle>ÇA PART BIENTÔT</SpringfieldTitle>
              </div>
              <div className="relative flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
                {bientot.map((f) => {
                  const days = computeExpiryDays(f);
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                      <div className="relative overflow-hidden" style={{ height: 132, borderRadius: 8, background: "#fff", border: `2px solid ${T.accentSecondary}` }}>
                        <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {days != null && <span className="absolute top-1.5 left-1.5" style={{ background: urgencyColor_(days), color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4, border: "1.5px solid #1A1400" }}><Jx_ signe="J-" days={days} /></span>}
                        {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (
                          <span className="absolute top-1.5 right-1.5" style={{ background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 4 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                        )}
                      </div>
                      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: "#1c3350" }}>{f.titre}</p>
                      <p style={{ fontFamily: F.mono, fontSize: 8.5, color: "#1c3350", fontWeight: 700, marginTop: 2 }}>
                        {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                        {noteAffichable_(f) && !tagInfo_(f) && (
                          <> · <NoteInline film={f} /></>
                        )}
                      </p>
                      {tagInfo_(f) && <LigneNoteTag_ film={f} clair />}
                        {autresPlateformesPourFilm_(f, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                        )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* NOUVEAU (23/09/2026) -- section "Bientôt disponible" absente     */}
          {/* jusqu'ici pour ce thème (juste le badge manquait pour la        */}
          {/* plupart des thèmes ; ici la section entière n'existait pas).    */}
          {bientotDisponible.length > 0 && (
            <>
              <div className="relative px-4 mb-2.5">
                <SpringfieldTitle>BIENTÔT DISPONIBLE</SpringfieldTitle>
              </div>
              <div className="relative flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
                {bientotDisponible.map((f) => {
                  const jours = computeExpiryDays(f);
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                      <div className="relative overflow-hidden" style={{ height: 132, borderRadius: 8, background: "#fff", border: `2px solid ${T.accentSecondary}` }}>
                        <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {jours != null && <span className="absolute top-1.5 left-1.5" style={{ background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4, border: "1.5px solid #1A1400" }}>J+{jours}</span>}
                      </div>
                      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: "#1c3350" }}>{f.titre}</p>
                      <p style={{ fontFamily: F.mono, fontSize: 8.5, color: "#1c3350", fontWeight: 700, marginTop: 2 }}>
                        {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                        {noteAffichable_(f) && !tagInfo_(f) && (
                          <> · <NoteInline film={f} /></>
                        )}
                      </p>
                      {tagInfo_(f) && <LigneNoteTag_ film={f} clair />}
                        {autresPlateformesPourFilm_(f, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                        )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {derniers.length > 0 && (
            <>
              <div className="relative px-4 mb-2.5">
                <SpringfieldTitle>DERNIERS AJOUTS</SpringfieldTitle>
              </div>
              <div className="relative flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
                {derniers.map((f) => (
                  <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100 }}>
                    <div className="relative overflow-hidden" style={{ height: 132, borderRadius: 8, background: "#fff", border: `2px solid ${T.accentSecondary}` }}>
                      <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                      <BadgeJoursCoin_ film={f} />
                      {STATUT_DISPO_BADGE_V1[f.statutAcces] && (
                        <span className="absolute top-1.5 right-1.5" style={{ background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 4 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                      )}
                    </div>
                    <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: "#1c3350" }}>{f.titre}</p>
                    <p style={{ fontFamily: F.mono, fontSize: 8.5, color: "#1c3350", fontWeight: 700, marginTop: 2 }}>
                      {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                      {noteAffichable_(f) && !tagInfo_(f) && (
                        <> · <NoteInline film={f} /></>
                      )}
                    </p>
                    {tagInfo_(f) && <LigneNoteTag_ film={f} clair />}
                      {autresPlateformesPourFilm_(f, films).length > 0 && (
                        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                      )}
                  </button>
                ))}
              </div>
            </>
          )}

          </div>
        </>
      )}

      {/* Ça Cartoon : bandeau Memphis (blocs de couleur superposés) au-     */}
      {/* dessus de la suggestion, cartes à bordure cyclique rouge/bleu/    */}
      {/* jaune/vert pour "Ça part bientôt" et "Derniers ajouts" — pastille */}
      {/* de couleur dans SectionTitle au lieu du texte multicolore.        */}
      {CURRENT_THEME === "cacartoon" && (
        <>
          {suggestion && (
            <div className="px-4 mb-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="inline-flex items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: T.accent, flexShrink: 0 }} />
                  <span style={{ fontFamily: F.marquee, fontSize: 15, color: T.gold }}>SUGGESTION DU SOIR</span>
                </span>
                <button onClick={reshuffleSuggestion} className="flex items-center gap-1.5 rounded-full px-3 py-1.5" style={{ background: T.surfaceRaised }}>
                  <RefreshCw size={11} color={T.gold} />
                  <span style={{ fontFamily: F.mono, fontSize: 9, color: T.gold, fontWeight: 700 }}>REJOUER</span>
                </button>
              </div>
              <div className="relative overflow-hidden mb-2.5" style={{ height: 60, borderRadius: T.radiusSm }}>
                <div className="absolute" style={{ background: T.accent, width: "55%", height: "70%", top: "-15%", left: "-6%", transform: "rotate(-3deg)", opacity: 0.9 }} />
                <div className="absolute" style={{ background: T.accentSecondary, width: "45%", height: "65%", top: "-8%", right: "-6%", transform: "rotate(4deg)", opacity: 0.9 }} />
                <div className="absolute" style={{ background: T.gold, width: "35%", height: "50%", bottom: "-12%", left: "12%", transform: "rotate(-6deg)", opacity: 0.9 }} />
                <div className="absolute" style={{ background: T.accentTertiary, width: "30%", height: "45%", bottom: "-10%", right: "8%", transform: "rotate(5deg)", opacity: 0.9 }} />
              </div>
              {/* Correctif ultime : la hauteur fixe est maintenant portée
                  par un <div> englobant (pas le <button> lui-même, dont le
                  rendu intrinsèque diffère parfois d'un <div> selon les
                  moteurs) — le bouton se contente de remplir ce cadre à
                  100%, box-sizing explicite pour éviter tout écart de
                  quelques pixels entre bordure et contenu. */}
              <div style={{ height: 124, overflow: "hidden", borderRadius: T.radius, boxSizing: "border-box" }}>
                <button key={suggestion.id} onClick={() => onOpen(suggestion)} className="relative w-full h-full text-left block" style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.accent}`, borderRadius: T.radius, boxSizing: "border-box", overflow: "hidden" }}>
                  <div style={{ height: 6, background: `linear-gradient(90deg, ${T.accent}, ${T.gold}, ${T.accentSecondary}, ${T.accentTertiary})` }} />
                  <div className="flex gap-3 p-3" style={{ overflow: "hidden" }}>
                    <div className="relative flex-shrink-0"><Poster film={suggestion} className="flex-shrink-0" style={{ width: 66, height: 92, borderRadius: 6, objectFit: "cover" }} /><TagPastille_ film={suggestion} /></div>
                    <div className="min-w-0 flex-1" style={{ overflow: "hidden" }}>
                      <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 17, color: T.cream }}>{suggestion.titre}</p>
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.muted, marginTop: 4 }}>
                        {suggestion.plateforme}{suggestion.duree ? ` · ${suggestion.duree}` : ""}
                        {parseRating(suggestion.noteLetterboxd) != null && (
                          <> · ★ {parseRating(suggestion.noteLetterboxd).toFixed(1)}</>
                        )}
                        {tagInfo_(suggestion) && <> · <TagMot_ film={suggestion} /></>}
                      </p>
                        {autresPlateformesPourFilm_(suggestion, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(suggestion, films).join(", ")}</p>
                        )}
                      <p className="mt-1.5" style={{ fontFamily: F.serif, fontSize: 10, color: T.muted, lineHeight: 1.35, maxHeight: 27, overflow: "hidden" }}>{suggestion.synopsis || ""}</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {bientot.length > 0 && (
            <>
              <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
              <div className="flex items-start gap-3.5 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
                {bientot.map((f, i) => {
                  const days = computeExpiryDays(f);
                  const frameColors = [T.accent, T.accentSecondary, T.gold, T.accentTertiary];
                  const frameColor = frameColors[i % frameColors.length];
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left overflow-hidden" style={{ width: 108, background: T.surface, border: `${T.borderWidth}px solid ${frameColor}`, borderRadius: T.radius }}>
                      <div className="relative">
                        <Poster film={f} className="w-full" style={{ height: 152, objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {days != null && <span className="absolute" style={{ top: 4, right: 4, background: urgencyColor_(days), color: "#fff", fontFamily: F.marquee, fontSize: 11, padding: "1px 6px", borderRadius: 999 }}><Jx_ signe="J-" days={days} /></span>}
                        {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (
                          <span className="absolute" style={{ top: 4, left: 4, background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 999 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 12, color: T.cream }}>{f.titre}</p>
                        <p style={{ fontFamily: F.mono, fontSize: 8, color: T.muted, marginTop: 1 }}>
                          {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                          {noteAffichable_(f) && !tagInfo_(f) && (
                            <> · <NoteInline film={f} /></>
                          )}
                        </p>
                        {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                          {autresPlateformesPourFilm_(f, films).length > 0 && (
                            <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                          )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* NOUVEAU (23/09/2026) -- section "Bientôt disponible" absente     */}
          {/* jusqu'ici pour ce thème.                                        */}
          {bientotDisponible.length > 0 && (
            <>
              <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
              <div className="flex items-start gap-3.5 px-4 overflow-x-auto mb-3 pb-3">
                {bientotDisponible.map((f, i) => {
                  const jours = computeExpiryDays(f);
                  const frameColors = [T.accent, T.accentSecondary, T.gold, T.accentTertiary];
                  const frameColor = frameColors[i % frameColors.length];
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left overflow-hidden" style={{ width: 108, background: T.surface, border: `${T.borderWidth}px solid ${frameColor}`, borderRadius: T.radius }}>
                      <div className="relative">
                        <Poster film={f} className="w-full" style={{ height: 152, objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {jours != null && <span className="absolute" style={{ top: 4, right: 4, background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.marquee, fontSize: 11, padding: "1px 6px", borderRadius: 999 }}>J+{jours}</span>}
                      </div>
                      <div className="p-2">
                        <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 12, color: T.cream }}>{f.titre}</p>
                        <p style={{ fontFamily: F.mono, fontSize: 8, color: T.muted, marginTop: 1 }}>
                          {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                          {noteAffichable_(f) && !tagInfo_(f) && (
                            <> · <NoteInline film={f} /></>
                          )}
                        </p>
                        {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                          {autresPlateformesPourFilm_(f, films).length > 0 && (
                            <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                          )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {derniers.length > 0 && (
            <>
              <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
              <div className="flex items-start gap-3.5 px-4 overflow-x-auto mb-3 pb-3">
                {derniers.map((f, i) => {
                  const frameColors = [T.accentSecondary, T.gold, T.accentTertiary, T.accent];
                  const frameColor = frameColors[i % frameColors.length];
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="relative flex-shrink-0 text-left overflow-hidden" style={{ width: 108, background: T.surface, border: `${T.borderWidth}px solid ${frameColor}`, borderRadius: T.radius }}>
<div className="relative"><Poster film={f} className="w-full" style={{ height: 152, objectFit: "cover" }} /><TagPastille_ film={f} /></div>
                      <BadgeJoursCoin_ film={f} />
                      {STATUT_DISPO_BADGE_V1[f.statutAcces] && (
                        <span className="absolute" style={{ top: 4, right: 4, background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 999 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                      )}
                      <div className="p-2">
                        <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 12, color: T.cream }}>{f.titre}</p>
                        <p style={{ fontFamily: F.mono, fontSize: 8, color: T.muted, marginTop: 1 }}>
                          {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                          {noteAffichable_(f) && !tagInfo_(f) && (
                            <> · <NoteInline film={f} /></>
                          )}
                        </p>
                        {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                          {autresPlateformesPourFilm_(f, films).length > 0 && (
                            <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                          )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {CURRENT_THEME === "canalplus" && (
        <>
          {suggestion && (
            <>
              <p className="mx-4 mb-2" style={{ fontFamily: F.mono, fontSize: 9, fontWeight: 700, letterSpacing: 2, color: T.muted, textTransform: "uppercase" }}>Suggestion du soir</p>
              <div className="relative mx-4 mb-1 overflow-hidden" style={{ height: 220, borderRadius: T.radiusSm }}>
                <Poster film={suggestion} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={suggestion} haut />
                <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.85) 8%, rgba(0,0,0,0.25) 55%, rgba(0,0,0,0.1) 100%)" }} />
                <button onClick={() => onOpen(suggestion)} className="absolute left-0 right-0 bottom-0 text-left p-4">
                  <p style={{ fontFamily: F.marquee, fontSize: 24, color: "#fff", lineHeight: 1.02, textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>{suggestion.titre}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span style={{ fontFamily: F.serif, fontWeight: 600, fontStyle: "italic", fontSize: 10.5, color: "#eee", textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                      {suggestion.plateforme || ""}{suggestion.duree ? ` · ${suggestion.duree}` : ""}
                    </span>
                    {parseRating(suggestion.noteLetterboxd) != null && (
                      <span className="flex items-center gap-1" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                        <Star size={10} color="#fff" fill="#fff" />
                        <span style={{ fontFamily: F.mono, fontSize: 10, color: "#fff", fontWeight: 700 }}>{parseRating(suggestion.noteLetterboxd).toFixed(1)}</span>
                      </span>
                    )}
                  </div>
                  {autresPlateformesPourFilm_(suggestion, films).length > 0 && (
                    <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9.5, color: "#eee", marginTop: 3, textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>+ aussi sur {autresPlateformesPourFilm_(suggestion, films).join(", ")}</p>
                  )}
                  {suggestion.synopsis && (
                    <p style={{ fontFamily: F.serif, fontSize: 10.5, color: "#eee", lineHeight: 1.4, marginTop: 6, textShadow: "0 1px 4px rgba(0,0,0,0.8)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
                  )}
                </button>
                <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ top: 12, right: 12, width: 28, height: 28, borderRadius: "50%", background: "rgba(0,0,0,0.5)" }}>
                  <RefreshCw size={13} color="#fff" />
                </button>
              </div>
              <div className="mb-6" />
            </>
          )}

          {bientot.length > 0 && (
            <>
              <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
                {bientot.map((f) => {
                  const days = computeExpiryDays(f);
                  // Rouge de plus en plus saturé/opaque quand l'échéance approche.
                                    return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 108 }}>
                      <div className="relative overflow-hidden" style={{ height: 152, borderRadius: 8 }}>
                        <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {days != null && (
                          <span className="absolute top-1.5 left-1.5" style={{ background: urgencyColor_(days), border: "none", color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4 }}><Jx_ signe="J-" days={days} /></span>
                        )}
                        {/* NOUVEAU (01/10/2026) -- pastille de statut d'accès, même ligne
                            que J-XX mais coin opposé (celui-ci est à gauche sur ce thème).
                            Réutilise les libellés/couleurs déjà validés de
                            STATUT_DISPO_BADGE_V1 (INDISPO/VOD/ABO ++) -- rien pour "Inclus"
                            (pas d'entrée dans la table) ni pour "Bientôt disponible" (déjà
                            représenté par le J+XX dans la section suivante, inutile ici). */}
                        {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (() => {
                          const info = STATUT_DISPO_BADGE_V1[f.statutAcces];
                          const couleur = info.couleur(T);
                          return (
                            <span className="absolute top-1.5 right-1.5" style={{ background: "rgba(0,0,0,0.65)", border: `1px solid ${couleur}`, color: couleur, fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 4, letterSpacing: 0.2 }}>{info.label}</span>
                          );
                        })()}
                      </div>
                      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: T.cream }}>{f.titre}</p>
                      <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.muted, marginTop: 2 }}>
                        {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                        {noteAffichable_(f) && !tagInfo_(f) && (
                          <> · <NoteInline film={f} /></>
                        )}
                      </p>
                      {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                        {autresPlateformesPourFilm_(f, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                        )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {vientDArriver.length > 0 && (
            <>
              <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>VIENT D'ARRIVER</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
                {vientDArriver.map((f) => {
                  const joursArrivee = joursDepuisArrivee_(f);
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 108 }}>
                      <div className="relative overflow-hidden" style={{ height: 152, borderRadius: 8 }}>
                        <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {joursArrivee != null && (
                          <span className="absolute top-1.5 left-1.5" style={{ background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4 }}>{libelleArrivee_(joursArrivee)}</span>
                        )}
                      </div>
                      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: T.cream }}>{f.titre}</p>
                      <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.muted, marginTop: 2 }}>
                        {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                        {noteAffichable_(f) && !tagInfo_(f) && (
                          <> · <NoteInline film={f} /></>
                        )}
                      </p>
                      {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                        {autresPlateformesPourFilm_(f, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                        )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {bientotDisponible.length > 0 && (
            <>
              <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
                {bientotDisponible.map((f) => {
                  const joursArrivee = computeExpiryDays(f);
                  return (
                    <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 108 }}>
                      <div className="relative overflow-hidden" style={{ height: 152, borderRadius: 8 }}>
                        <Poster film={f} className="w-full h-full" style={{ objectFit: "cover" }} />
<TagPastille_ film={f} />
                        {joursArrivee != null && (
                          <span className="absolute top-1.5 left-1.5" style={{ background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.serif, fontWeight: 800, fontSize: 8, padding: "2px 6px", borderRadius: 4 }}>J+{joursArrivee}</span>
                        )}
                      </div>
                      <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: T.cream }}>{f.titre}</p>
                      <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.muted, marginTop: 2 }}>
                        {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                        {noteAffichable_(f) && !tagInfo_(f) && (
                          <> · <NoteInline film={f} /></>
                        )}
                      </p>
                      {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                        {autresPlateformesPourFilm_(f, films).length > 0 && (
                          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                        )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {derniers.length > 0 && (
            <>
              <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
                {derniers.map((f) => (
                  <button key={f.id} onClick={() => onOpen(f)} className="relative flex-shrink-0 text-left" style={{ width: 108 }}>
                    <div className="relative"><Poster film={f} className="w-full" style={{ height: 152, borderRadius: 8, objectFit: "cover" }} /><TagPastille_ film={f} /></div>
                    <BadgeJoursCoin_ film={f} />
                    {STATUT_DISPO_BADGE_V1[f.statutAcces] && (
                      <span className="absolute top-1.5 right-1.5" style={{ background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.mono, fontWeight: 700, fontSize: 7.5, padding: "2px 5px", borderRadius: 4 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                    )}
                    <p className="truncate mt-1.5" style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 11, color: T.cream }}>{f.titre}</p>
                    <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.muted, marginTop: 2 }}>
                      {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                      {noteAffichable_(f) && !tagInfo_(f) && (
                        <> · <NoteInline film={f} /></>
                      )}
                    </p>
                    {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                      {autresPlateformesPourFilm_(f, films).length > 0 && (
                        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                      )}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}


      {/* Ticket de cinéma & Bleu moderne : ordre dédié Suggestion → Bientôt */}
      {/* → Ajouts (même rendu MiniCard que la version générique).           */}
      {(CURRENT_THEME === "ticket" || CURRENT_THEME === "bleu") && (
        <>
          {suggestion && (
            <div className="relative">
              <SectionTitle icon={Shuffle}>SUGGESTION DU SOIR</SectionTitle>
              <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, borderRadius: "50%", background: T.surfaceRaised }}>
                <RefreshCw size={11} color={T.muted} />
              </button>
            </div>
          )}
          {suggestion && (
            <div className="px-4 mb-6">
              <TicketCard film={suggestion} onOpen={onOpen} tousLesFilms={films} />
            </div>
          )}
          {bientot.length > 0 && (
            <>
              <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-2 pb-3">
                {bientot.map((f) => (
                  <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                    sub={noteTexte_(f)} showStamp />
                ))}
              </div>
            </>
          )}
          {bientotDisponible.length > 0 && (
            <>
              <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto mb-2 pb-3">
                {bientotDisponible.map((f) => (
                  <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                    sub={noteTexte_(f)} showStamp />
                ))}
              </div>
            </>
          )}
          {derniers.length > 0 && (
            <>
              <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
              <div className="flex items-start gap-3 px-4 overflow-x-auto mb-2 pb-3">
                {derniers.map((f) => (
                  <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films} showJours
                    sub={noteTexte_(f)} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {bientot.length > 0 && CURRENT_THEME !== "popbrutal" && CURRENT_THEME !== "affiche" && CURRENT_THEME !== "letterboxd" && CURRENT_THEME !== "ticket" && CURRENT_THEME !== "bleu" && CURRENT_THEME !== "canalplus" && CURRENT_THEME !== "springfield" && CURRENT_THEME !== "cacartoon" && (
        <>
          <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-2 pb-3">
            {bientot.map((f) => (
              <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                sub={noteTexte_(f)} showStamp />
            ))}
          </div>
        </>
      )}

      {bientotDisponible.length > 0 && CURRENT_THEME !== "popbrutal" && CURRENT_THEME !== "affiche" && CURRENT_THEME !== "letterboxd" && CURRENT_THEME !== "ticket" && CURRENT_THEME !== "bleu" && CURRENT_THEME !== "canalplus" && CURRENT_THEME !== "springfield" && CURRENT_THEME !== "cacartoon" && (
        <>
          <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-2 pb-3">
            {bientotDisponible.map((f) => (
              <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                sub={noteTexte_(f)} showStamp />
            ))}
          </div>
        </>
      )}

      {/* étiquette encadrée en pointillés (option A validée).              */}
      {/* voir plus haut) — remplace les anciens boîtiers plats.             */}
      {/* console lumineuse ambre — même esprit que le rail plus bas.       */}
      {/* Placée avant "Ça part bientôt" (ordre Suggestion → Bientôt →      */}
      {/* Ajouts).                                                          */}

      {/* Studio Pop Brutal : bloc plein pivoté, ombre dure marquée —       */}
      {/* le CTA le plus voyant de l'écran — positionné avant "Ça part      */}
      {/* bientôt" (ordre Suggestion → Bientôt → Ajouts).                   */}
      {suggestion && CURRENT_THEME === "popbrutal" && (
        <>
          <div className="relative">
            <SectionTitle icon={Shuffle}>Suggestion du soir</SectionTitle>
            <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, borderRadius: "50%", background: T.surfaceRaised }}>
              <RefreshCw size={11} color={T.muted} />
            </button>
          </div>
          <div className="px-4 mb-6">
            <button onClick={() => onOpen(suggestion)} className="w-full text-left p-3.5 flex gap-3"
              style={{ background: T.accent, color: "#fff", border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: "rotate(-0.6deg)" }}>
              <div className="relative flex-shrink-0"><Poster film={suggestion} className="flex-shrink-0" style={{ width: 60, height: 84, border: `${T.borderWidth}px solid ${T.line}` }} /><TagPastille_ film={suggestion} /></div>
              <div>
                <span style={{ fontSize: 9, fontWeight: 900, letterSpacing: 0.5 }}>☆ SUGGESTION DU SOIR</span>
                <p className="mt-1" style={{ fontFamily: F.marquee, fontSize: 19, lineHeight: 1.05 }}>{suggestion.titre}</p>
                <p className="mt-1" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 9.5, opacity: 0.9, fontWeight: 700 }}>
                  {suggestion.duree ? suggestion.duree : ""}{suggestion.plateforme ? ` · ${suggestion.plateforme}` : ""}
                  {noteAffichable_(suggestion) && (
                    <> · <NoteInline film={suggestion} /></>
                  )}
                  {tagInfo_(suggestion) && <> · <TagMot_ film={suggestion} /></>}
                </p>
                {suggestion.synopsis && (
                  <p className="mt-1.5" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 9, opacity: 0.85, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
                )}
              </div>
            </button>
          </div>
        </>
      )}

      {/* Studio Pop Brutal : cartes sticker légèrement pivotées, ombre     */}
      {/* dure, badge d'échéance en coin — esprit étiquettes collées.       */}
      {bientot.length > 0 && CURRENT_THEME === "popbrutal" && (
        <>
          <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>Ça part bientôt</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
            {bientot.map((f, i) => {
              const days = computeExpiryDays(f);
              const rot = i % 2 === 0 ? -2 : 2;
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left p-1.5" style={{ width: 100, background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: `rotate(${rot}deg)` }}>
                  <div className="relative">
                    <Poster film={f} className="w-full" style={{ height: 114, border: `${T.borderWidth}px solid ${T.line}` }} />
<TagPastille_ film={f} />
                    <span className="absolute" style={{ top: 3, right: 3, background: urgencyColor_(days), color: "#fff", fontFamily: F.marquee, fontSize: 10, fontWeight: 900, padding: "1px 5px", border: `1px solid ${T.line}` }}>{days != null ? <Jx_ signe="J-" days={days} /> : ""}</span>
                    {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (
                      <span className="absolute" style={{ top: 3, left: 3, background: "rgba(0,0,0,0.65)", border: `1px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.marquee, fontSize: 9, fontWeight: 900, padding: "1px 5px" }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                    )}
                  </div>
                  <p className="truncate mt-1.5" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 10, fontWeight: 700, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: "'Archivo', sans-serif", fontSize: 8.5, color: T.muted, marginTop: 1, fontWeight: 700 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                  </p>
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                  {(parseRating(f.noteLetterboxd) != null || tagInfo_(f)) && (
                    <p className="flex items-center gap-1.5" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 8.5, color: T.accentSecondary, fontWeight: 900, marginTop: 1 }}>{parseRating(f.noteLetterboxd) != null && <>★ {parseRating(f.noteLetterboxd).toFixed(1)}</>}<TagMot_ film={f} /></p>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* NOUVEAU (23/09/2026) -- section "Bientôt disponible" absente       */}
      {/* jusqu'ici pour ce thème, même carte sticker que ci-dessus.         */}
      {bientotDisponible.length > 0 && CURRENT_THEME === "popbrutal" && (
        <>
          <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>Bientôt disponible</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-3 pb-3">
            {bientotDisponible.map((f, i) => {
              const jours = computeExpiryDays(f);
              const rot = i % 2 === 0 ? -2 : 2;
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left p-1.5" style={{ width: 100, background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: `rotate(${rot}deg)` }}>
                  <div className="relative">
                    <Poster film={f} className="w-full" style={{ height: 114, border: `${T.borderWidth}px solid ${T.line}` }} />
<TagPastille_ film={f} />
                    <span className="absolute" style={{ top: 3, right: 3, background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.marquee, fontSize: 10, fontWeight: 900, padding: "1px 5px", border: `1px solid ${T.line}` }}>{jours != null ? `J+${jours}` : ""}</span>
                  </div>
                  <p className="truncate mt-1.5" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 10, fontWeight: 700, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: "'Archivo', sans-serif", fontSize: 8.5, color: T.muted, marginTop: 1, fontWeight: 700 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                  </p>
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                  {(parseRating(f.noteLetterboxd) != null || tagInfo_(f)) && (
                    <p className="flex items-center gap-1.5" style={{ fontFamily: "'Archivo', sans-serif", fontSize: 8.5, color: T.accentSecondary, fontWeight: 900, marginTop: 1 }}>{parseRating(f.noteLetterboxd) != null && <>★ {parseRating(f.noteLetterboxd).toFixed(1)}</>}<TagMot_ film={f} /></p>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Le Projectionniste : bande de pellicule perforée horizontale,     */}
      {/* photogrammes numérotés — remplace le rail de cartes classique.    */}


      {/* Bulle BD : vraie planche en cases (grille 2 colonnes, bordures    */}
      {/* épaisses, ombre dure décalée) — esprit gouttières de bande        */}
      {/* dessinée plutôt qu'un simple rail défilant.                       */}

      {CURRENT_THEME !== "ticket" && CURRENT_THEME !== "bleu" && CURRENT_THEME !== "canalplus" && CURRENT_THEME !== "springfield" && CURRENT_THEME !== "cacartoon" && CURRENT_THEME !== "affiche" && CURRENT_THEME !== "letterboxd" && (
        <>
          <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
          <div className="flex items-start gap-3 px-4 overflow-x-auto mb-2 pb-3" style={CURRENT_THEME === "table" ? { paddingTop: 6, paddingBottom: 6 } : undefined}>
            {derniers.map((f) => (
              <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                sub={noteTexte_(f)} />
            ))}
          </div>
        </>
      )}

      {/* Le Projectionniste : le "chariot" — la feuille de route de       */}
      {/* cabine, en liste de bobines qui tournent au survol/tap.          */}

      {/* Kanso Héritage : rouleau éditorial — grande sélection d'ouverture */}
      {/* en composition split (texte indigo + affiche), rangée compacte    */}
      {/* pour les ajouts, recommandation façon cinémathèque.               */}

      {/* Affiche de festival : carte plein cadre, ombre dure XL —           */}
      {/* positionnée avant "Ça part bientôt" (ordre Suggestion → Bientôt →  */}
      {/* Ajouts).                                                           */}
      {suggestion && CURRENT_THEME === "affiche" && (
        <>
          <div className="relative">
            <SectionTitle icon={Shuffle}>SUGGESTION DU SOIR</SectionTitle>
            <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, borderRadius: "50%", background: T.surfaceRaised }}>
              <RefreshCw size={11} color={T.muted} />
            </button>
          </div>
          <div className="mx-4 mb-8">
            <button onClick={() => onOpen(suggestion)} className="w-full flex gap-3 text-left p-3" style={{ background: T.surface, border: `2px solid ${T.cream}`, boxShadow: T.shadow }}>
              <div className="relative flex-shrink-0"><Poster film={suggestion} className="flex-shrink-0" style={{ width: 66, height: 92, objectFit: "cover" }} /><TagPastille_ film={suggestion} /></div>
              <div className="min-w-0">
                <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 15, color: T.cream }}>{suggestion.titre}</p>
                <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, marginTop: 4 }}>
                  {suggestion.annee}{suggestion.duree ? ` · ${suggestion.duree}` : ""}{suggestion.plateforme ? ` · ${suggestion.plateforme}` : ""}
                  {noteAffichable_(suggestion) && (
                    <> · <NoteInline film={suggestion} /></>
                  )}
                  {tagInfo_(suggestion) && <> · <TagMot_ film={suggestion} /></>}
                </p>
                {suggestion.synopsis && (
                  <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.muted, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{suggestion.synopsis}</p>
                )}
              </div>
            </button>
          </div>
        </>
      )}

      {/* Affiche de festival : cartes néobrutalistes, ombre dure décalée,  */}
      {/* bordure noire épaisse — esprit programme de festival imprimé.      */}
      {bientot.length > 0 && CURRENT_THEME === "affiche" && (
        <>
          <SectionTitle icon={Clock} onMore={() => onNavigate({ name: "alertes", params: { mode: "manuel" } })}>ÇA PART BIENTÔT</SectionTitle>
          <div className="flex items-start gap-4 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
            {bientot.map((f) => {
              const days = computeExpiryDays(f);
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100, background: T.surface, border: `2px solid ${T.cream}`, boxShadow: T.shadow }}>
                  <div className="relative">
                    <Poster film={f} className="w-full" style={{ height: 114, objectFit: "cover", borderBottom: `2px solid ${T.cream}` }} />
<TagPastille_ film={f} />
                    {days != null && <span className="absolute" style={{ top: -8, right: -8, background: urgencyColor_(days), color: "#fff", fontFamily: F.marquee, fontSize: 11, padding: "3px 7px", border: `2px solid ${T.cream}`, borderRadius: 999 }}><Jx_ signe="J-" days={days} /></span>}
                    {STATUT_DISPO_BADGE_V1[f.statutAcces] && f.statutAcces !== "Bientôt disponible" && (
                      <span className="absolute" style={{ top: -8, left: -8, background: "rgba(0,0,0,0.75)", color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.marquee, fontSize: 9.5, padding: "3px 7px", border: `2px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, borderRadius: 999 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 10, color: T.cream }}>{f.titre}</p>
                    <p style={{ fontFamily: F.mono, fontSize: 8, color: T.mutedDim, marginTop: 2 }}>
                      {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                      {noteAffichable_(f) && !tagInfo_(f) && (
                        <> · <NoteInline film={f} /></>
                      )}
                    </p>
                    {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                      {autresPlateformesPourFilm_(f, films).length > 0 && (
                        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                      )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* NOUVEAU (23/09/2026) -- section "Bientôt disponible" absente       */}
      {/* jusqu'ici pour ce thème, même carte néobrutaliste que ci-dessus.   */}
      {bientotDisponible.length > 0 && CURRENT_THEME === "affiche" && (
        <>
          <SectionTitle icon={Rocket} onMore={() => onNavigate({ name: "biblio", params: { type: "Bientôt disponible" } })}>BIENTÔT DISPONIBLE</SectionTitle>
          <div className="flex items-start gap-4 px-4 overflow-x-auto mb-3 pb-3">
            {bientotDisponible.map((f) => {
              const jours = computeExpiryDays(f);
              return (
                <button key={f.id} onClick={() => onOpen(f)} className="flex-shrink-0 text-left" style={{ width: 100, background: T.surface, border: `2px solid ${T.cream}`, boxShadow: T.shadow }}>
                  <div className="relative">
                    <Poster film={f} className="w-full" style={{ height: 114, objectFit: "cover", borderBottom: `2px solid ${T.cream}` }} />
<TagPastille_ film={f} />
                    {jours != null && <span className="absolute" style={{ top: -8, right: -8, background: ARRIVEE_COULEUR_V1, color: "#fff", fontFamily: F.marquee, fontSize: 11, padding: "3px 7px", border: `2px solid ${T.cream}`, borderRadius: 999 }}>J+{jours}</span>}
                  </div>
                  <div className="p-2">
                    <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 10, color: T.cream }}>{f.titre}</p>
                    <p style={{ fontFamily: F.mono, fontSize: 8, color: T.mutedDim, marginTop: 2 }}>
                      {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                      {noteAffichable_(f) && !tagInfo_(f) && (
                        <> · <NoteInline film={f} /></>
                      )}
                    </p>
                    {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                      {autresPlateformesPourFilm_(f, films).length > 0 && (
                        <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                      )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Affiche de festival : même carte néobrutaliste, pour garder       */}
      {/* l'ordre Suggestion → Bientôt → Ajouts (le fallback générique de   */}
      {/* Derniers Ajouts est plus haut dans le fichier et cassait l'ordre  */}
      {/* d'affichage réel). */}
      {derniers.length > 0 && CURRENT_THEME === "affiche" && (
        <>
          <SectionTitle icon={Film} onMore={() => onNavigate({ name: "biblio", params: { type: "Film" } })}>DERNIERS AJOUTS</SectionTitle>
          <div className="flex items-start gap-4 px-4 overflow-x-auto mb-3 pb-3">
            {derniers.map((f) => (
              <button key={f.id} onClick={() => onOpen(f)} className="relative flex-shrink-0 text-left" style={{ width: 100, background: T.surface, border: `2px solid ${T.cream}`, boxShadow: T.shadow }}>
<div className="relative"><Poster film={f} className="w-full" style={{ height: 114, objectFit: "cover", borderBottom: `2px solid ${T.cream}` }} /><TagPastille_ film={f} /></div>
                {STATUT_DISPO_BADGE_V1[f.statutAcces] && (
                  <span className="absolute" style={{ top: -8, left: -8, background: "rgba(0,0,0,0.75)", color: STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T), fontFamily: F.marquee, fontSize: 9.5, padding: "3px 7px", border: `2px solid ${STATUT_DISPO_BADGE_V1[f.statutAcces].couleur(T)}`, borderRadius: 999 }}>{STATUT_DISPO_BADGE_V1[f.statutAcces].label}</span>
                )}
                <div className="p-2">
                  <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 10, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8, color: T.mutedDim, marginTop: 2 }}>
                    {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                    {noteAffichable_(f) && !tagInfo_(f) && (
                      <> · <NoteInline film={f} /></>
                    )}
                  </p>
                  {tagInfo_(f) && <LigneNoteTag_ film={f} />}
                    {autresPlateformesPourFilm_(f, films).length > 0 && (
                      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(f, films).join(", ")}</p>
                    )}
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {suggestion && CURRENT_THEME !== "salle" && CURRENT_THEME !== "popbrutal" && CURRENT_THEME !== "affiche" && CURRENT_THEME !== "letterboxd" && CURRENT_THEME !== "ticket" && CURRENT_THEME !== "bleu" && CURRENT_THEME !== "canalplus" && CURRENT_THEME !== "springfield" && CURRENT_THEME !== "cacartoon" && (
        <>
          <div className="relative">
            <SectionTitle icon={Shuffle}>SUGGESTION DU SOIR</SectionTitle>
            <button onClick={reshuffleSuggestion} className="absolute flex items-center justify-center" style={{ right: 16, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, borderRadius: "50%", background: T.surfaceRaised }}>
              <RefreshCw size={11} color={T.muted} />
            </button>
          </div>
          <div className="px-4">
            <TicketCard film={suggestion} onOpen={onOpen} tousLesFilms={films} />
          </div>
        </>
      )}

      <AccueilSuggestionsRail onNavigate={onNavigate} />
    </div>
  );
}

// NOUVEAU (18/10/2026) -- bandeau "POUR TOI" tout en bas de l'accueil, dans
// tous les thèmes : un aperçu des meilleures suggestions du jour (les
// boutons Ajouter / Pas intéressé / N'aime pas sont dans l'écran dédié).
function AccueilSuggestionsRail({ onNavigate }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let vivant = true;
    fetch("/api/get-films?suggestions=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivant && d && d.items) setItems(d.items); })
      .catch(() => {});
    return () => { vivant = false; };
  }, []);
  const apercu = useMemo(() => {
    if (!items) return [];
    return [...items].sort((a, b) => (parseFloat(b.Score) || 0) - (parseFloat(a.Score) || 0)).slice(0, 12);
  }, [items]);
  if (apercu.length === 0) return null;
  return (
    <>
      <SectionTitle icon={Star} onMore={() => onNavigate({ name: "suggestions", params: {} })}>POUR TOI</SectionTitle>
      <div className="flex items-start gap-3 px-4 overflow-x-auto bientot-rail mb-3 pb-3">
        {apercu.map((it) => (
          <button key={it.Cle + it.Plateforme} onClick={() => onNavigate({ name: "suggestions", params: {} })}
            className="flex-shrink-0 text-left" style={{ width: 96 }}>
            <Poster film={{ affiche: it.Affiche, titre: it.Titre }} className="flex-shrink-0" style={{ width: 96, height: 136, borderRadius: 6 }} />
            <p className="truncate mt-1" style={{ fontFamily: F.serif, fontSize: 12, color: T.cream }}>{it.Titre}</p>
            <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim }}>
              {it.Plateforme}
              {(() => {
                // Note Letterboxd (sur 5) si on l'a, sinon note TMDb (sur 10)
                const lb = parseRating(it.NoteLetterboxd);
                if (lb != null) return " · ★ " + lb.toFixed(1);
                const tm = parseFloat(String(it.NoteTMDb || "").replace(",", "."));
                return !isNaN(tm) ? " · ★ " + tm.toFixed(1) + "/10" : "";
              })()}
            </p>
          </button>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN FICHE DETAIL                                                  */
/* ------------------------------------------------------------------ */
function Row({ label, value, onClick }) {
  if (!value) return null;
  return (
    <div className="flex justify-between py-2" style={{ borderBottom: `1px solid ${T.line}` }}>
      <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>{label.toUpperCase()}</span>
      {onClick ? (
        <button onClick={onClick} style={{ fontFamily: F.serif, fontSize: 12.5, color: T.accentSecondary, textAlign: "right", textDecoration: "underline", textUnderlineOffset: 3 }}>{value}</button>
      ) : (
        <span style={{ fontFamily: F.serif, fontSize: 12.5, color: T.cream, textAlign: "right" }}>{value}</span>
      )}
    </div>
  );
}

function TAG_LIST() {
  return [
    { id: "Romy", label: "Romy" },
    { id: "Benoit", label: "Benoit" },
    { id: "À deux", label: "À deux" },
    { id: "En famille", label: "En famille" },
  ];
}

function activeTag(film) {
  if (film.romy) return "Romy";
  if (film.benoit) return "Benoit";
  if (film.aDeux) return "À deux";
  if (film.enFamille) return "En famille";
  return null;
}

// Étiquette "à regarder par" : pastille ronde (lettre) sur l'affiche, mot à
// côté de la note, et pastille+mot sur la fiche détaillée. Crème neutre : l'or,
// le bleu, le vert, le violet et le turquoise sont déjà pris ailleurs.
const TAG_CREME_ = "#EFE8D8";
const TAG_ENCRE_ = "#1A1A1D";
function tagInfo_(film) {
  const t = activeTag(film);
  if (t === "Romy") return { lettre: "R", mot: "ROMY" };
  if (t === "Benoit") return { lettre: "B", mot: "BENOIT" };
  if (t === "À deux") return { lettre: "2", mot: "À DEUX" };
  if (t === "En famille") return { lettre: "F", mot: "FAMILLE" };
  return null;
}
function TagPastille_({ film, petit, haut }) {
  const info = tagInfo_(film);
  if (!info) return null;
  const d = petit ? 16 : haut ? 28 : 22;
  const pos = haut ? { left: 10, top: 10 } : { left: petit ? 3 : 6, bottom: petit ? 3 : 6 };
  return (
    <span className="absolute flex items-center justify-center" style={{ ...pos, width: d, height: d, borderRadius: "50%", background: TAG_CREME_, color: TAG_ENCRE_, fontFamily: F.serif, fontWeight: 800, fontSize: petit ? 9 : haut ? 13 : 11, boxShadow: "0 1px 4px rgba(0,0,0,0.55)", zIndex: 2 }}>{info.lettre}</span>
  );
}
function TagMot_({ film, clair }) {
  const info = tagInfo_(film);
  if (!info) return null;
  const encre = clair ? TAG_ENCRE_ : TAG_CREME_;
  return (
    <span style={{ fontFamily: F.mono, fontWeight: 600, fontSize: 7.5, letterSpacing: 0.9, color: encre, border: `1px solid ${clair ? TAG_ENCRE_ : "#6A665C"}`, borderRadius: 3, padding: "0 4px", lineHeight: "13px", whiteSpace: "nowrap" }}>{info.mot}</span>
  );
}
// Ligne "note + mot" sous le titre (remplace la note collée à la plateforme).
function LigneNoteTag_({ film, clair }) {
  return (
    <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 8.5, color: clair ? "#1c3350" : T.muted, marginTop: 3 }}>
      {noteAffichable_(film) && <NoteInline film={film} />}
      <TagMot_ film={film} clair={clair} />
    </p>
  );
}
function TagChipFiche_({ film }) {
  const info = tagInfo_(film);
  if (!info) return null;
  return (
    <span className="inline-flex items-center gap-2 mt-4" style={{ height: 34, borderRadius: 17, background: TAG_CREME_, color: TAG_ENCRE_, padding: "0 14px 0 4px", fontFamily: F.mono, fontWeight: 600, fontSize: 11.5, letterSpacing: 1.4 }}>
      <span className="flex items-center justify-center" style={{ width: 26, height: 26, borderRadius: "50%", background: TAG_ENCRE_, color: TAG_CREME_, fontFamily: F.serif, fontWeight: 800, fontSize: 13, letterSpacing: 0 }}>{info.lettre}</span>
      {info.mot}
    </span>
  );
}

/**
 * Nettoie (tolère une URL complète, cf correctif du 11/09/2026) ET
 * valide le format d'un ID TMDb -- corrige le 12/09/2026 : un caractère
 * parasite collé au chiffre (ex "974558i") passait inaperçu jusqu'à ce
 * que l'enrichissement échoue silencieusement, sans jamais dire
 * pourquoi. Retourne { valeur, erreur } -- erreur est null si tout va bien.
 */
function nettoyerEtValiderTmdbId_(brut) {
  const valeur = String(brut || "").trim();
  if (!valeur) return { valeur: "", erreur: null };
  const matchUrl = valeur.match(/themoviedb\.org\/(?:movie|tv)\/(\d+)/i);
  const nettoye = matchUrl ? matchUrl[1] : valeur;
  if (!/^\d+$/.test(nettoye)) {
    return { valeur: nettoye, erreur: "Doit être uniquement des chiffres (ex : 107596)" };
  }
  return { valeur: nettoye, erreur: null };
}

/** Même principe que ci-dessus, pour l'ID IMDb ("tt" + chiffres). */
function nettoyerEtValiderImdbId_(brut) {
  const valeur = String(brut || "").trim();
  if (!valeur) return { valeur: "", erreur: null };
  const matchUrl = valeur.match(/(tt\d+)/i);
  const nettoye = matchUrl ? matchUrl[1] : valeur;
  if (!/^tt\d+$/i.test(nettoye)) {
    return { valeur: nettoye, erreur: 'Doit commencer par "tt" suivi de chiffres (ex : tt0126771)' };
  }
  return { valeur: nettoye, erreur: null };
}

// NOUVEAU (11/10/2026) -- écran MODIFIER : identifiant de la fiche (lecture
// seule) + lien de la plateforme modifiable, pour corriger une fiche depuis
// le téléphone sans ouvrir le Sheet. Pour CANAL+, ce qui compte est le
// CanalContentId (<numéro>_<code chaîne>) : on l'extrait du lien collé
// (".../h/41998099_50889") ou d'un identifiant collé tel quel.
function extraireCanalContentId_(texte) {
  const t = String(texte || "").trim();
  if (!t) return "";
  const m = t.match(/\/h\/(\d+_\d+)/) || t.match(/^(\d+_\d+)$/);
  return m ? m[1] : null;
}

function EditFilmScreen({ film, onCancel, onSaved }) {
  const [titre, setTitre] = useState(film.titre || "");
  const [annee, setAnnee] = useState(film.annee || "");
  const [type, setType] = useState(film.type || "");
  const [statutAcces, setStatutAcces] = useState(film.statutAcces || "Inclus");
  const [plateforme, setPlateforme] = useState(film.plateforme || "");
  const [dateManuelle, setDateManuelle] = useState(film.dateManuelle || "");
  const [urlLetterboxd, setUrlLetterboxd] = useState(film.urlLetterboxd || "");
  const [tmdbId, setTmdbId] = useState(film.tmdbId || "");
  const [imdbId, setImdbId] = useState(film.imdbId || "");
  const [tag, setTag] = useState(() => activeTag(film));
  const estCanal = (plateforme || "").toUpperCase() === "CANAL+";
  const [lienPlateforme, setLienPlateforme] = useState(
    (film.plateforme || "").toUpperCase() === "CANAL+"
      ? (film.urlPlateforme || urlCanalPlusFiche_(film.canalContentId, film.type) || "")
      : (film.urlPlateforme || "")
  );
  const [idCopie, setIdCopie] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  // 17/12/2026 -- demandé par Ben : bouton « Changer l'affiche » (lien d'image
  // collé à la main, aperçu, écrit dans la colonne Affiche à l'enregistrement).
  const [afficheOuverte, setAfficheOuverte] = useState(false);
  const [afficheSaisie, setAfficheSaisie] = useState("");
  const [afficheChoisie, setAfficheChoisie] = useState("");
  const [apercuEtat, setApercuEtat] = useState("");
  const afficheLien = afficheSaisie.trim();
  const afficheLienValide = /^https:\/\//i.test(afficheLien);

  const lienTexte = lienPlateforme.trim();
  const lienCanalId = estCanal ? extraireCanalContentId_(lienTexte) : "";
  const lienErreur = !lienTexte ? null
    : estCanal
      ? (lienCanalId === null ? "Lien Canal+ non reconnu : colle l'adresse de la page du film (elle contient « /h/12345678_50889 »)." : null)
      : (/^https?:\/\//i.test(lienTexte) ? null : "Le lien doit commencer par http:// ou https://");

  const copierId = async () => {
    try {
      await navigator.clipboard.writeText(String(film.id));
      setIdCopie(true);
      setTimeout(() => setIdCopie(false), 2000);
    } catch (e) {
      /* copie impossible : l'ID reste lisible à l'écran */
    }
  };

  const canSave = titre.trim() && (annee.trim() || !anneeObligatoire_(type)) && plateforme && !lienErreur;

  const tmdbIdInfo = nettoyerEtValiderTmdbId_(tmdbId);
  const imdbIdInfo = nettoyerEtValiderImdbId_(imdbId);
  const canSaveVraiment = canSave && !tmdbIdInfo.erreur && !imdbIdInfo.erreur;

  const handleSave = async () => {
    if (!canSaveVraiment) return;
    setSaving(true);
    setError(null);

    const fields = {
      titre: titre.trim(),
      annee: annee.trim(),
      type,
      statutAcces,
      plateforme,
      dateManuelle: dateManuelle.trim(),
      urlLetterboxd: urlLetterboxd.trim(),
      tmdbId: tmdbIdInfo.valeur,
      imdbId: imdbIdInfo.valeur,
      benoit: tag === "Benoit",
      romy: tag === "Romy",
      aDeux: tag === "À deux",
      enFamille: tag === "En famille",
    };

    if (afficheChoisie) fields.affiche = afficheChoisie;

    // Lien de la plateforme : n'écrit que si modifié et non vide (jamais
    // d'effacement par erreur ; les collecteurs le réécrivent de toute façon).
    if (lienTexte) {
      if (estCanal) {
        if (lienCanalId && lienCanalId !== String(film.canalContentId || "").trim()) {
          fields.canalContentId = lienCanalId;
          fields.urlPlateforme = /^https?:\/\//i.test(lienTexte) ? lienTexte : urlCanalPlusFiche_(lienCanalId, type);
        }
      } else if (lienTexte !== String(film.urlPlateforme || "").trim()) {
        fields.urlPlateforme = lienTexte;
      }
    }

    const result = await apiWrite("/api/update-film", { id: film.id, fields });
    setSaving(false);
    if (!result.ok) {
      setError(result.error || "Impossible d'enregistrer les modifications");
      return;
    }
    onSaved({ ...film, ...fields });
  };

  return (
    <div className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="MODIFIER" onBack={onCancel} />

      <SectionLabel>IDENTIFICATION</SectionLabel>
      <div className="mb-4">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>N° DE FICHE (non modifiable)</span>
        <button type="button" onClick={copierId} className="w-full mt-1.5 rounded-lg px-3 py-2.5 text-left"
          style={{ background: T.surfaceRaised, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.muted }}>
          {film.id}{idCopie ? "  ✓ copié" : ""}
        </button>
      </div>
      <label className="block mb-4">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary, letterSpacing: 1 }}>TITRE *</span>
        <input value={titre} onChange={(e) => setTitre(e.target.value)} className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }} />
      </label>
      <label className="block mb-4">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary, letterSpacing: 1 }}>{anneeObligatoire_(type) ? "ANNÉE *" : "ANNÉE (facultatif)"}</span>
        <input value={annee} onChange={(e) => setAnnee(e.target.value)} className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
      </label>

      <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>AFFICHE</p>
      <div className="mb-5 rounded-lg p-2.5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
        <div className="flex gap-3 items-center">
          <Poster film={{ affiche: afficheChoisie || film.affiche, titre: film.titre }} className="flex-shrink-0" style={{ width: 48, height: 70, borderRadius: 4 }} />
          <div className="flex-1 min-w-0">
            <p style={{ fontFamily: F.mono, fontSize: 10.5, color: T.mutedDim }}>
              {afficheChoisie ? "Nouvelle affiche (enregistrée avec le bouton du bas)" : "Affiche actuelle"}
            </p>
            {!afficheOuverte && (
              <button type="button" onClick={() => setAfficheOuverte(true)} className="mt-2 rounded-md px-3 py-1.5"
                style={{ border: `1px solid ${T.accent}`, fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, color: T.accent }}>
                CHANGER L'AFFICHE
              </button>
            )}
          </div>
        </div>
        {afficheOuverte && (
          <div className="mt-3">
            <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>LIEN DE L'IMAGE</span>
            <input
              value={afficheSaisie}
              onChange={(e) => { setAfficheSaisie(e.target.value); setApercuEtat(""); }}
              // 22/12/2026 : texte à 16 px (12 avant) -- sous 16 px, iPhone zoome sur le champ au toucher.
              placeholder="https://…"
              inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
              style={{ background: T.surfaceRaised, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }}
            />
            {afficheLien && !afficheLienValide && (
              <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>Le lien doit commencer par https://</p>
            )}
            {afficheLienValide && (
              <div className="flex gap-3 items-center mt-3">
                <img
                  key={afficheLien}
                  src={afficheLien}
                  alt=""
                  referrerPolicy="no-referrer"
                  onLoad={() => setApercuEtat("ok")}
                  onError={() => setApercuEtat("erreur")}
                  style={{ width: 48, height: 70, objectFit: "cover", borderRadius: 4, background: T.surfaceRaised }}
                />
                <p style={{ fontFamily: F.mono, fontSize: 10.5, lineHeight: 1.5, color: apercuEtat === "erreur" ? T.alert : T.mutedDim }}>
                  {apercuEtat === "ok" ? "Aperçu de la nouvelle affiche." : apercuEtat === "erreur" ? "Cette image ne s'affiche pas : le lien ne marche pas." : "Chargement de l'aperçu…"}
                </p>
              </div>
            )}
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={() => { setAfficheOuverte(false); setAfficheSaisie(""); setApercuEtat(""); }}
                className="flex-1 rounded-lg py-2.5" style={{ background: T.surfaceRaised, fontFamily: F.mono, fontSize: 10.5, color: T.muted }}>ANNULER</button>
              <button type="button"
                onClick={() => { setAfficheChoisie(afficheLien); setAfficheOuverte(false); setAfficheSaisie(""); setApercuEtat(""); }}
                disabled={!afficheLienValide || apercuEtat !== "ok"}
                className="flex-1 rounded-lg py-2.5"
                style={{ background: T.accent, fontFamily: F.mono, fontSize: 10.5, color: T.bg, opacity: afficheLienValide && apercuEtat === "ok" ? 1 : 0.4 }}>UTILISER CETTE AFFICHE</button>
            </div>
          </div>
        )}
      </div>

      <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>CATÉGORIE</p>
      <div className="flex gap-2 flex-wrap mb-5">
        {CATEGORIES_LIST.map((t) => (
          <button key={t} onClick={() => setType(t)} className="rounded-full px-3 py-1.5"
            style={{ background: type === t ? T.accentSoft : T.surface, border: `1px solid ${type === t ? T.accent + "66" : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10.5, color: type === t ? T.accent : T.muted }}>{t}</span>
          </button>
        ))}
      </div>

      <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>STATUT</p>
      <div className="flex gap-2 flex-wrap mb-5">
        {STATUTS_LIST.map((s) => (
          <button key={s} onClick={() => setStatutAcces(s)} className="rounded-full px-3 py-1.5"
            style={{ background: statutAcces === s ? T.accentSoft : T.surface, border: `1px solid ${statutAcces === s ? T.accent + "66" : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10.5, color: statutAcces === s ? T.accent : T.muted }}>{s}</span>
          </button>
        ))}
      </div>

      <SectionLabel>OÙ LE REGARDER</SectionLabel>
      <div className="grid grid-cols-2 gap-2 mb-5">
        {PLATFORMS_LIST.map((p) => (
          <button key={p} onClick={() => setPlateforme(p)} className="rounded-lg py-2.5 text-center"
            style={{ fontFamily: F.serif, fontSize: 13, background: plateforme.toUpperCase() === p.toUpperCase() ? T.accentSoft : T.surface, color: plateforme.toUpperCase() === p.toUpperCase() ? T.accent : T.muted, border: `1px solid ${plateforme.toUpperCase() === p.toUpperCase() ? T.accent + "55" : T.line}` }}>
            {p}
          </button>
        ))}
      </div>

      <label className="block mb-5">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>
          {estCanal ? "LIEN CANAL+ DE LA FICHE (page du film)" : "LIEN DE LA FICHE SUR LA PLATEFORME"}
        </span>
        <input value={lienPlateforme} onChange={(e) => setLienPlateforme(e.target.value)}
          placeholder={estCanal ? "https://www.canalplus.com/cinema/…/h/41998099_50889" : "https://…"}
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
          style={{ background: T.surface, border: `1px solid ${lienErreur ? T.alert : T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
        {lienErreur && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{lienErreur}</p>
        )}
        {estCanal && lienCanalId && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.mutedDim }}>
            Identifiant lu : {lienCanalId}. Relance ensuite le contrôle des dates Canal+ pour mettre la date à jour.
          </p>
        )}
      </label>

      <SectionLabel>À VOIR</SectionLabel>
      <div className="flex gap-2 flex-wrap mb-5">
        {TAG_LIST().map((t) => {
          const active = tag === t.id;
          return (
            <button key={t.id} onClick={() => setTag(active ? null : t.id)}
              className="rounded-full px-3 py-2"
              style={{ background: active ? T.accentSoft : T.surface, border: `1px solid ${active ? T.accent + "66" : T.line}`, fontFamily: F.serif, fontSize: 12.5, color: active ? T.accent : T.muted }}>
              {t.label}
            </button>
          );
        })}
      </div>

      <SectionLabel>FACULTATIF</SectionLabel>
      <label className="block mb-5">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>URL LETTERBOXD</span>
        <input value={urlLetterboxd} onChange={(e) => setUrlLetterboxd(e.target.value)} placeholder="https://letterboxd.com/film/…"
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
      </label>
      <label className="block mb-5">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>ID TMDB (si la recherche automatique échoue)</span>
        <input value={tmdbId} onChange={(e) => setTmdbId(e.target.value)} placeholder="ex : 107596 (themoviedb.org/movie/107596)"
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
          style={{ background: T.surface, border: `1px solid ${tmdbIdInfo.erreur ? T.alert : T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
        {tmdbIdInfo.erreur && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{tmdbIdInfo.erreur}</p>
        )}
      </label>
      <label className="block mb-5">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>ID IMDB (si tu n'as que celui-ci)</span>
        <input value={imdbId} onChange={(e) => setImdbId(e.target.value)} placeholder="ex : tt0126771"
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
          style={{ background: T.surface, border: `1px solid ${imdbIdInfo.erreur ? T.alert : T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
        {imdbIdInfo.erreur && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{imdbIdInfo.erreur}</p>
        )}
      </label>

      {error && (
        <div className="rounded-lg p-3 mb-3" style={{ background: T.alertSoft, border: `1px solid ${T.alert}44` }}>
          <p style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{error}</p>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={onCancel} className="flex-1 rounded-lg py-3" style={{ background: T.surface, fontFamily: F.mono, fontSize: 11, color: T.muted }}>ANNULER</button>
        <button onClick={handleSave} disabled={!canSaveVraiment || saving} className="flex-1 rounded-lg py-3"
          style={{ background: canSaveVraiment ? T.accent : T.surfaceRaised, fontFamily: F.mono, fontSize: 11, letterSpacing: 0.5, color: canSaveVraiment ? T.bg : T.mutedDim, fontWeight: 700, opacity: saving ? 0.7 : 1 }}>
          {saving ? "ENREGISTREMENT…" : "ENREGISTRER"}
        </button>
      </div>
      <p className="mt-3 text-center" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim }}>
        Modifier le titre, l'année, le type ou l'URL Letterboxd relancera l'enrichissement automatique une fois le script rattaché à ce Sheet.
      </p>
    </div>
  );
}

// Petit label de section dans la fiche détail (SYNOPSIS, DISTRIBUTION...).
/* NOUVEAU (19/10/2026) -- avis de Ben sur un film : 5 niveaux, utilisés pour
   affiner les suggestions ("Pour toi"). Donné à la suppression d'une fiche
   ou depuis le bouton "Mon avis" d'une fiche gardée. 2 = Neutre, sans effet. */
/* MODIFIÉ (20/12/2026) -- nouvelle échelle voulue par Ben : 5 niveaux de 2
   demi-étoiles chacun (0,5-1 / 1,5-2 / 2,5-3 / 3,5-4 / 4,5-5), donc 5 segments de
   même largeur ; le niveau 5 s'appelle « Coup de cœur ». Les avis déjà donnés
   gardent leur niveau (1 à 5) : seule la tranche affichée change. Doit rester
   identique à conversionNoteLetterboxdV1_ (Apps Script, 28_IMPORT_LETTERBOXD.js)
   et à api/confirm.js. */
const AVIS_NIVEAUX = [
  { v: 1, emoji: "👎", label: "J'aime pas", notes: [0.5, 1], plage: "0,5 – 1 ★" },
  { v: 2, emoji: "😐", label: "Neutre", notes: [1.5, 2], plage: "1,5 – 2 ★" },
  { v: 3, emoji: "🙂", label: "J'aime bien", notes: [2.5, 3], plage: "2,5 – 3 ★" },
  { v: 4, emoji: "😍", label: "J'adore", notes: [3.5, 4], plage: "3,5 – 4 ★" },
  { v: 5, emoji: "🤩", label: "Coup de cœur", notes: [4.5, 5], plage: "4,5 – 5 ★" },
];

// Étoiles Letterboxd d'une tranche : partie basse pleine, reste de la tranche pâle.
function AvisEtoiles({ niveau, color }) {
  const lo = niveau.notes[0], hi = niveau.notes[niveau.notes.length - 1];
  const fr = (x) => Math.max(0, Math.min(1, x)) * 100;
  return (
    <span aria-hidden="true" style={{ display: "inline-flex", fontSize: 16, lineHeight: 1, letterSpacing: 1 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const b = fr(lo - i), s2 = fr(hi - i);
        return (
          <span key={i} style={{
            background: `linear-gradient(90deg, ${color} ${b}%, ${color}60 ${b}%, ${color}60 ${s2}%, ${"#8884"} ${s2}%)`,
            WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
          }}>★</span>
        );
      })}
    </span>
  );
}

/* Jauge d'avis (rendu "D1", 27/10/2026) : 5 visages au-dessus d'une barre dont
   chaque segment couvre 2 demi-étoiles Letterboxd ; sous la barre, les notes
   de la tranche choisie ressortent en gras. */
function AvisChoix({ value, onChange, disabled, pasVu }) {
  const couleurs = { 1: T.alert, 2: T.muted, 3: T.accentSecondary, 4: T.accent, 5: T.gold };
  const colonnes = "repeat(5, 1fr)";
  const choisi = value ? AVIS_NIVEAUX[value - 1] : null;
  const couleurChoisie = choisi ? couleurs[choisi.v] : T.mutedDim;
  return (
    <div style={{ opacity: disabled ? 0.6 : 1 }}>
      <div style={{ display: "grid", gridTemplateColumns: colonnes, gap: 4, alignItems: "start" }}>
        {AVIS_NIVEAUX.map((n) => {
          const actif = value === n.v, rempli = value != null && n.v <= value;
          return (
            <button key={n.v} type="button" disabled={disabled} onClick={() => onChange(n.v)} aria-pressed={actif}
              aria-label={n.label + ", " + n.plage}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, background: "transparent", border: "none", padding: 0, minWidth: 0 }}>
              <span style={{ fontSize: actif ? 26 : 22, lineHeight: 1, opacity: actif ? 1 : 0.6 }}>{n.emoji}</span>
              <span style={{ display: "block", width: "100%", height: 16, borderRadius: 4, background: rempli ? couleurs[n.v] : T.line,
                boxShadow: actif ? `0 0 0 2px ${T.surfaceRaised}, 0 0 0 3.5px ${couleurs[n.v]}` : "none" }} />
            </button>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: colonnes, gap: 4, marginTop: 8 }}>
        {AVIS_NIVEAUX.map((n) => {
          const actif = value === n.v;
          return (
            <button key={n.v} type="button" disabled={disabled} onClick={() => onChange(n.v)} tabIndex={-1} aria-hidden="true"
              style={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "1fr", textAlign: "center", minWidth: 0, background: "transparent", border: "none",
                borderTop: `3px solid ${actif ? couleurs[n.v] : T.line}`, padding: "6px 0 2px", fontFamily: F.mono,
                fontSize: actif ? 12 : 10, fontWeight: actif ? 700 : 400, color: actif ? couleurs[n.v] : T.mutedDim }}>
              {n.notes.map((x) => <span key={x}>{String(x).replace(".", ",")}</span>)}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2" style={{ borderTop: `1px dashed ${T.line}`, paddingTop: 10, marginTop: 12 }}>
        <span style={{ fontFamily: F.serif, fontSize: 17, fontWeight: 600, color: choisi ? T.cream : T.mutedDim }}>{choisi ? choisi.label : pasVu ? "Pas vu" : "Choisis un avis"}</span>
        {choisi && <AvisEtoiles niveau={choisi} color="#3DBE7A" />}
        <span style={{ fontFamily: F.mono, fontSize: 13, fontWeight: 700, color: couleurChoisie }}>{choisi ? choisi.plage : pasVu ? "sans effet" : ""}</span>
      </div>
    </div>
  );
}

// En Minitel, préfixe "▸" bleu au lieu des petites majuscules grises.
function FicheLabel({ children, className }) {
    return <h4 className={className} style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.4, color: T.mutedDim }}>{children}</h4>;
}

/* NOUVEAU (11/11/2026) -- « Films proposés » en bas de la fiche, à la Canal+ :
   uniquement des films déjà dans CinéMaison, toutes plateformes confondues
   (un film présent sur 2 plateformes n'apparaît qu'une fois). Rangées :
   même réalisateur, acteurs principaux, même ambiance (genres communs),
   mieux notés / bientôt partis. Un film ne se répète pas d'une rangée à l'autre. */
function nomsListe_(texte) {
  return String(texte || "").split(/[,;/|]+/).map((x) => x.trim()).filter((x) => x && x !== "∅");
}
function noteSur5_(f) {
  const lb = parseRating(f.noteLetterboxd);
  if (lb != null) return lb;
  const tm = noteTmdb_(f);
  return tm != null ? tm / 2 : 0;
}
function calculerRangees_(film, allFilms) {
  const vus = [];
  (allFilms || []).forEach((f) => {
    if (!f || f.id === film.id || memeFilm_(f, film)) return;
    if (vus.some((g) => memeFilm_(g, f))) return; // même film sur une autre plateforme
    vus.push(f);
  });
  const pris = new Set();
  const garder = (liste) => liste.filter((f) => !pris.has(f.id)).slice(0, 12);
  const marquer = (liste) => { liste.forEach((f) => pris.add(f.id)); return liste; };
  const rangees = [];
  const ajouter = (id, titre, sous, liste, showJours) => {
    if (liste.length >= 2) rangees.push({ id, titre, sous, films: marquer(liste), showJours });
  };

  const real = normalizeSearch(film.realisateur || "");
  if (real) {
    const l = vus.filter((f) => nomsListe_(f.realisateur).some((n) => normalizeSearch(n) === real));
    ajouter("real", "Du même réalisateur", film.realisateur, garder(l));
  }

  const acteurs = nomsListe_(film.casting).slice(0, 3);
  if (acteurs.length) {
    const cles = acteurs.map((a) => normalizeSearch(a));
    const l = vus.map((f) => {
      const c = nomsListe_(f.casting).map((n) => normalizeSearch(n));
      return { f, n: cles.filter((k) => c.includes(k)).length };
    }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || noteSur5_(b.f) - noteSur5_(a.f)).map((x) => x.f);
    ajouter("acteurs", "Avec " + acteurs.join(", "), "", garder(l));
  }

  const genres = nomsListe_(film.genre).map((g) => normalizeSearch(g));
  const communs = (f) => { const g = nomsListe_(f.genre).map((x) => normalizeSearch(x)); return genres.filter((k) => g.includes(k)).length; };
  if (genres.length) {
    const seuil = genres.length >= 2 ? 2 : 1;
    const l = vus.map((f) => ({ f, n: communs(f) })).filter((x) => x.n >= seuil)
      .sort((a, b) => b.n - a.n || noteSur5_(b.f) - noteSur5_(a.f)).map((x) => x.f);
    const prisAvantAmbiance = new Set(pris); // réalisateur + acteurs
    ajouter("ambiance", "Dans la même ambiance", nomsListe_(film.genre).slice(0, 2).join(" · "), garder(l));

    const bientot = (f) => { const d = computeExpiryDays(f); return d != null && d >= 0 && d <= 30 && f.statutAcces !== "Bientôt disponible"; };
    // Même exigence de genres que « ambiance » ; peut reprendre ses films (on ne retire que réalisateur/acteurs).
    const l2 = vus.filter((f) => !prisAvantAmbiance.has(f.id) && communs(f) >= seuil && (bientot(f) || noteSur5_(f) >= 3.5))
      .sort((a, b) => {
        const ba = bientot(a), bb = bientot(b);
        if (ba !== bb) return ba ? -1 : 1;
        if (ba && bb) return computeExpiryDays(a) - computeExpiryDays(b);
        return noteSur5_(b) - noteSur5_(a);
      });
    ajouter("top", "Mieux notés et bientôt partis", "", l2.slice(0, 12), true);
  }
  return rangees;
}
function FichePropositions_({ film, allFilms, onOpen }) {
  const rangees = useMemo(() => calculerRangees_(film, allFilms), [film.id, allFilms]);
  if (!rangees.length) return null;
  return (
    <div className="mt-6 flex flex-col gap-5">
      {rangees.map((r) => (
        <div key={r.id}>
          <p className="mb-2" style={{ fontFamily: F.serif, fontSize: 15, fontWeight: 700, color: T.cream }}>
            {r.titre}{r.sous && <span style={{ fontFamily: F.mono, fontSize: 10, fontWeight: 400, color: T.mutedDim, marginLeft: 8 }}>{r.sous}</span>}
          </p>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {r.films.map((f) => <MiniCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={allFilms} showJours sub={noteAffichable_(f) ? <NoteInline film={f} /> : null} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function FicheDetailScreen({ film: filmProp, onBack, onFilmUpdated, onDelete, onFilmRemoved, onOpenPerson, onOpenFiche, onSupprimerEnFond, initialEditing, allFilms }) {
  const [film, setFilm] = useState(filmProp);
  // NOUVEAU (26/09/2026) -- initialEditing permet d'ouvrir la fiche
  // directement en mode édition (lien profond ?film=ID&edit=1, voir
  // App() plus bas) -- sans ça, l'édition démarrait toujours fermée.
  const [editing, setEditing] = useState(!!initialEditing);
  // Thème Netflix : onglet actif sous le synopsis (Suggestions / Plus de détails).
  const [ongletNetflix, setOngletNetflix] = useState("suggestions");
  const expiryDays = computeExpiryDays(film);
  const archived = isArchived(film);
  const cast = (film.casting || "").split(",").map((s) => s.trim()).filter(Boolean);
  // NOUVEAU (29/09/2026) -- "également disponible sur" (option G) :
  // fiches sœurs du même film sur une AUTRE plateforme, même logique
  // de correspondance que handleDelete/handleDeleteLiees plus bas.
  // Objets complets (pas juste le nom de la plateforme) pour pouvoir
  // ouvrir directement la fiche sœur au clic.
  const fichesAutresPlateformes = useMemo(() => {
    return (allFilms || []).filter((f) =>
      f.id !== film.id &&
      memeFilm_(f, film) &&
      ficheSoeurASignaler_(f, film)
    );
  }, [film.id, film.titre, film.annee, film.plateforme, film.canalContentId, film.tmdbId, film.imdbId, allFilms]);
  const [deleting, setDeleting] = useState(false);
  // NOUVEAU (27/09/2026) -- demandé par Ben : à la suppression d'une
  // fiche, propose aussi de supprimer les AUTRES fiches du même film
  // (même titre+année, plateforme différente -- typiquement un film
  // suivi à la fois sur CANAL+ et Prime). fichesLiees = candidates
  // trouvées après la suppression de la fiche courante ; confirmLiees
  // ouvre le second écran de confirmation.
  const [fichesLiees, setFichesLiees] = useState([]);
  const [confirmLiees, setConfirmLiees] = useState(false);
  const [suppressionLiees, setSuppressionLiees] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // NOUVEAU (19/10/2026) -- avis (1 à 5) : celui demandé à la suppression
  // (Neutre par défaut) et celui d'une fiche gardée (bouton "Mon avis").
  const [avisSuppression, setAvisSuppression] = useState(2);
  const [avisFiche, setAvisFiche] = useState(null);
  const [avisOuvert, setAvisOuvert] = useState(false);
  const [avisEnvoi, setAvisEnvoi] = useState(false);
  useEffect(() => {
    let vivant = true;
    fetch("/api/get-films?avis=1&id=" + encodeURIComponent(film.id))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivant && d && d.avis) setAvisFiche(d.avis); })
      .catch(() => {});
    return () => { vivant = false; };
  }, [film.id]);
  const handleAvisFiche = async (v) => {
    setAvisEnvoi(true);
    const result = await apiWrite("/api/add-film", { action: "avisFilm", id: film.id, avis: v });
    setAvisEnvoi(false);
    if (!result.ok) {
      window.alert(result.error || "Impossible d'enregistrer l'avis");
      return;
    }
    setAvisFiche(v);
    setAvisOuvert(false);
  };
  const [revising, setRevising] = useState(false);
  const [revised, setRevised] = useState(false);
  // Envoi vers CinéRadar (21/11/2026) : "", "envoi", "ok" ou "erreur"
  const [radarEtat, setRadarEtat] = useState("");
  const [radarMessage, setRadarMessage] = useState("");

  // "Redemander une vérification" — remplace le Mode Vacances de la V1.
  // Vide EtatEnrichissement/StatutEnrichissement : le script d'enrichissement
  // (module 05, déjà actif) reprend la fiche tout seul au cycle suivant,
  // sans effacer l'affiche/synopsis déjà récupérés entre-temps.
  const handleAskReview = async () => {
    setRevising(true);
    const result = await apiWrite("/api/update-film", { id: film.id, fields: { etatEnrichissement: "", statutEnrichissement: "" } });
    setRevising(false);
    if (!result.ok) {
      window.alert(result.error || "Impossible de redemander une vérification");
      return;
    }
    setRevised(true);
    setTimeout(() => setRevised(false), 4000);
  };

  const handleSendToRadar = async () => {
    setRadarEtat("envoi");
    setRadarMessage("");
    const result = await apiWrite("/api/send-to-cineradar", { id: film.id });
    if (!result.ok) {
      setRadarEtat("erreur");
      setRadarMessage(result.error || "Envoi impossible pour le moment");
      return;
    }
    setRadarEtat("ok");
  };

  // MODIFIÉ (25/11/2026) -- suppression en arrière-plan : la fiche disparaît
  // tout de suite, l'appel au serveur part ensuite (file, 3 essais, reprise
  // si l'appli est fermée) -- voir "SUPPRESSION FIABLE" plus haut.
  const handleDelete = () => {
    // Cherche d'autres fiches du même film (même titre+année normalisés,
    // peu importe la plateforme) parmi les films déjà chargés -- pas
    // besoin d'appel réseau, tout est déjà en mémoire. Si on en trouve,
    // on retarde le retour à l'accueil pour proposer de les supprimer
    // aussi ; sinon on revient directement comme avant. (Calculé AVANT
    // de retirer la fiche de la liste.)
    const liees = (allFilms || []).filter((f) =>
      f.id !== film.id &&
      memeFilm_(f, film)
    );
    onSupprimerEnFond(film, avisSuppression);
    setConfirmDelete(false);
    if (liees.length > 0) {
      setFichesLiees(liees);
      setConfirmLiees(true);
    } else {
      onBack();
    }
  };

  const handleDeleteLiees = (fiches) => {
    fiches.forEach((f) => onSupprimerEnFond(f, null));
    setConfirmLiees(false);
    setFichesLiees([]);
    setConfirmationFinaleLiees(null);
    onBack();
  };
  // NOUVEAU (30/09/2026) -- second palier de confirmation (voir plus
  // bas) : null = pas affiché, tableau = fiches à confirmer avant la
  // vraie suppression.
  const [confirmationFinaleLiees, setConfirmationFinaleLiees] = useState(null);
  const [posterOpen, setPosterOpen] = useState(false);
  // CORRECTIF (30/09/2026) -- décochées par défaut désormais (signalé
  // par Ben : sélectionner par défaut une action destructrice est
  // risqué, mieux vaut du "opt-in" explicite).
  const [selectionLiees, setSelectionLiees] = useState({});
  useEffect(() => {
    if (confirmLiees) {
      const initial = {};
      fichesLiees.forEach((f) => { initial[f.id] = false; });
      setSelectionLiees(initial);
    }
  }, [confirmLiees]);

  // Chaîne Cryptée : lance la bande-annonce en muet ~3.5s après l'arrivée
  // sur la fiche, façon myCanal — seulement si un lien YouTube exploitable
  // est disponible. Réinitialisé à chaque changement de fiche (film.id).
  const [showTrailer, setShowTrailer] = useState(false);
  const [trailerMuted, setTrailerMuted] = useState(true);
  const [trailerFullscreen, setTrailerFullscreen] = useState(false);
  const youtubeId = extractYoutubeId_(film.urlBandeAnnonce);
  useEffect(() => {
    setShowTrailer(false);
    setTrailerMuted(true);
    setTrailerFullscreen(false);
    if (CURRENT_THEME !== "canalplus" || !youtubeId) return;
    const t = setTimeout(() => setShowTrailer(true), 3500);
    return () => clearTimeout(t);
  }, [film.id, youtubeId]);

  if (editing) {
    return (
      <EditFilmScreen
        film={film}
        onCancel={() => setEditing(false)}
        onSaved={(updatedFilm) => {
          setFilm(updatedFilm);
          setEditing(false);
          if (onFilmUpdated) onFilmUpdated(film.id, updatedFilm);
        }}
      />
    );
  }

  return (
    <>
      {/* Barre retour/édition/suppression FIXE — en position:fixed réelle,   */}
      {/* donc ancrée à l'écran indépendamment de la hauteur du conteneur     */}
      {/* parent (contrairement à un "h-full" dans un parent flex, qui s'est  */}
      {/* révélé fragile). Toujours accessible même tout en bas d'une fiche.  */}
      <div className="fixed left-0 right-0 z-30 flex items-center justify-between px-4" style={{ top: "max(16px, env(safe-area-inset-top))" }}>
        <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(6px)" }}>
          <ChevronLeft size={18} color="#fff" />
        </button>
        <div className="flex gap-2">
          <button onClick={() => setEditing(true)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(6px)" }}><Pencil size={15} color="#fff" /></button>
          <button onClick={() => setConfirmDelete(true)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(6px)" }}><Trash2 size={16} color="#FF6B6B" /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pull-scroll relative pb-6">
      {CURRENT_THEME === "cacartoon" ? (
        /* Ça Cartoon : liseré arc-en-ciel (rouge/jaune/bleu/vert) en haut  */
        /* de la couverture — clin d'œil discret au générique multicolore, */
        /* sans surcharger le reste de la fiche.                           */
        <div className="relative" style={{ height: 340 }}>
          <div style={{ height: 7, background: `linear-gradient(90deg, ${T.accent}, ${T.gold}, ${T.accentSecondary}, ${T.accentTertiary})` }} />
          <div onClick={() => setPosterOpen(true)} className="relative" style={{ height: 333, cursor: "pointer" }}>
            <Poster film={film} className="w-full h-full" style={archived ? { filter: "grayscale(45%)" } : undefined} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, rgba(13,13,13,0.1) 40%, ${T.bg} 100%)` }} />
          </div>
        </div>
      ) : CURRENT_THEME === "netflix" ? (
        /* Thème Netflix : fond flou de l'affiche + affiche centrée en carte. */
        <div className="relative" style={{ height: 400 }}>
          <div className="absolute inset-0 overflow-hidden">
            <Poster film={film} className="w-full h-full" style={{ filter: "blur(28px) brightness(0.55)", transform: "scale(1.3)" }} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, rgba(20,20,20,0.2) 0%, ${T.bg} 97%)` }} />
          </div>
          <div className="relative flex justify-center" style={{ paddingTop: 64 }}>
            <button onClick={() => setPosterOpen(true)} aria-label="Agrandir l'affiche" style={{ width: 200, height: 300, borderRadius: 6, overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,0.7)", filter: archived ? "grayscale(45%)" : undefined }}>
              <Poster film={film} className="w-full h-full" />
            </button>
          </div>
        </div>
      ) : CURRENT_THEME === "canalplus" ? (
        /* Chaîne Cryptée : bande-annonce en lecture automatique après       */
        /* quelques secondes, à la place de l'affiche — comme sur myCanal.   */
        /* Taper sur la vidéo l'ouvre en plein écran (voir onExpand).        */
        <div className="relative" style={{ height: 340 }}>
          <div onClick={() => !showTrailer && setPosterOpen(true)} className="relative w-full h-full" style={{ cursor: showTrailer ? "default" : "pointer" }}>
            <Poster film={film} className="w-full h-full" style={archived ? { filter: "grayscale(45%)" } : undefined} />
            {showTrailer && youtubeId && !trailerFullscreen && (
              <InlineTrailer youtubeId={youtubeId} muted={trailerMuted} onToggleMute={() => setTrailerMuted((v) => !v)} onExpand={() => setTrailerFullscreen(true)} />
            )}
            <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, rgba(20,16,12,0.1) 40%, ${T.bg} 100%)`, pointerEvents: "none" }} />
          </div>
        </div>
      ) : (
        <div onClick={() => setPosterOpen(true)} className="relative" style={{ height: 340, cursor: "pointer" }}>
          {/* Table lumineuse : sprockets masqués ici — le titre remonte    */}
          {/* par-dessus le bas du poster (-mt-10 plus bas) et les faisait  */}
          {/* tomber dans le texte. */}
          <Poster film={film} className="w-full h-full" style={archived ? { filter: "grayscale(45%)" } : undefined} hideSprockets={CURRENT_THEME === "table"} />
          <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, rgba(20,16,12,0.1) 40%, ${T.bg} 100%)` }} />
        </div>
      )}

      <div className="px-5 -mt-10 relative">
        <div className="flex items-end justify-between mb-1">
          <h2 style={{ fontFamily: F.marquee, fontSize: 27, color: T.cream, letterSpacing: CURRENT_THEME === "netflix" ? 0 : 0.5, lineHeight: 1, fontWeight: CURRENT_THEME === "netflix" ? 800 : undefined }}>{film.titre}</h2>
          {/* Taper sur la note Letterboxd ouvre aussi la page Letterboxd (en plus du
              bouton « Voir sur Letterboxd »). Seulement si la note vient de Letterboxd
              et que la fiche a une vraie adresse http(s). */}
          {parseRating(film.noteLetterboxd) != null && /^https?:\/\//i.test(String(film.urlLetterboxd || "").trim())
            ? <a href={film.urlLetterboxd} target="_blank" rel="noreferrer" aria-label="Ouvrir sur Letterboxd" className="flex-shrink-0" style={{ display: "block" }}><NoteBadge film={film} /></a>
            : <NoteBadge film={film} />}
        </div>
        <p style={{ fontFamily: F.mono, fontSize: 12, color: T.muted, letterSpacing: 0.6, fontWeight: 600 }}>
          {(film.type || "").toUpperCase()} · {film.annee} · {film.duree || "—"}
        </p>
        {fichesAutresPlateformes.length > 0 && (
          <button
            onClick={() => onOpenFiche && onOpenFiche(fichesAutresPlateformes[0])}
            className="text-left"
            style={{ fontFamily: F.mono, fontSize: 11, color: T.accent, marginTop: 3, textDecoration: "underline", textUnderlineOffset: 3 }}
          >
            également disponible sur {fichesAutresPlateformes.map((f) => libelleFicheSoeur_(f, film)).join(", ")}
          </button>
        )}
        {STATUT_DISPO_BADGE_V1[film.statutAcces] && (
          <div style={{ marginTop: 8 }}>
            <BadgeExplosion type={film.statutAcces} size={44} />
          </div>
        )}
        <div className="flex items-center gap-2.5 mt-2 flex-wrap">
          <PlatformIcon label={film.plateforme} canalContentId={film.canalContentId} urlPlateforme={film.urlPlateforme} type={film.type} />
          {(film.plateforme || "").toUpperCase() === "CANAL+" && <ChaineCanalBadge canalContentId={film.canalContentId} />}
          {film.langue && (
            <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.8, color: T.muted, border: `1px solid ${T.line}`, borderRadius: 6, padding: "3px 8px" }}>
              {film.langue}
            </span>
          )}
          {CURRENT_THEME !== "canalplus" && CURRENT_THEME !== "netflix" && <TrailerButton url={film.urlBandeAnnonce} />}
        </div>
        {CURRENT_THEME === "netflix" && youtubeId && <div className="mt-4"><TrailerButton url={film.urlBandeAnnonce} /></div>}

        {/* Chaîne Cryptée : en plus du bouton "TRAILER" ci-dessus (présent   */}
        {/* sur tous les thèmes), la lecture s'enchaîne aussi automatiquement */}
        {/* à l'arrivée sur la fiche — spécificité propre à ce thème.         */}
        {CURRENT_THEME === "canalplus" && youtubeId && (
          <button onClick={() => setShowTrailer(true)} className="flex items-center justify-center gap-2 mt-4 py-3.5 rounded-lg w-full" style={{ background: T.accent }}>
            <Play size={15} color="#fff" fill="#fff" strokeWidth={0} />
            <span style={{ fontFamily: F.marquee, fontSize: 15, color: "#fff", letterSpacing: 1 }}>{showTrailer ? "REVOIR LA BANDE-ANNONCE" : "VOIR LA BANDE-ANNONCE"}</span>
          </button>
        )}

        <div className="flex flex-wrap items-end gap-2">
        {archived ? (
          <div className="rounded-xl p-3 mt-4" style={{ background: T.surfaceRaised, border: `1px solid ${T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>
              ARCHIVÉ — DATE DÉPASSÉE DEPUIS {joursDepuisArchivage_(film)} JOURS
            </span>
          </div>
        ) : expiryDays != null && expiryDays >= 0 && (() => {
          // Urgence visuelle : au-delà des couleurs habituelles du thème, la
          // couleur du badge J-x vire au rouge (≤2j) ou orange (≤5j) — même
          // logique que sur les affiches de l'Accueil.
          const estArrivee = film.statutAcces === "Bientôt disponible";
          const signeJours = estArrivee ? "J+" : "J-";
          const urg = estArrivee ? ARRIVEE_COULEUR_V1 : urgencyColor_(expiryDays);
          return CURRENT_THEME === "affiche" ? (
            <div className="inline-flex items-center gap-2 mt-4 px-3 py-2" style={{ background: urg || T.gold, border: `${T.borderWidth}px solid ${T.cream}`, boxShadow: T.shadow, transform: "rotate(-1deg)" }}>
              <span style={{ fontFamily: F.marquee, fontSize: 15, color: T.cream }}><Jx_ signe={signeJours} days={expiryDays} /> · {estArrivee ? "BIENTÔT DISPONIBLE" : "DERNIÈRE SÉANCE"}</span>
            </div>
          ) : CURRENT_THEME === "salle" ? (
            <div className="flex items-center gap-2.5 rounded-2xl px-4 py-3 mt-5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: urg || T.alert, flexShrink: 0 }} />
              <span style={{ fontFamily: F.mono, fontSize: 11.5, color: T.cream }}>{estArrivee ? "Disponible dans" : "Disponible encore"} <span style={{ color: urg || T.alert, fontWeight: 600 }}>{expiryDays} jours</span></span>
            </div>
          ) : CURRENT_THEME === "letterboxd" ? (
            <span className="inline-flex items-center rounded px-2.5 py-1 mt-4" style={{ background: `${urg || T.alert}1F` }}>
              <span style={{ fontFamily: F.mono, fontSize: 11, color: urg || T.alert, fontWeight: 700 }}><Jx_ signe={signeJours} days={expiryDays} /> · {estArrivee ? "bientôt disponible" : "dernière séance"}</span>
            </span>
          ) : CURRENT_THEME === "canalplus" ? (
            <div className="inline-flex items-center gap-2 mt-5 px-3.5 py-2" style={{ background: urg || T.accent, borderRadius: 6 }}>
              <span style={{ fontFamily: F.serif, fontWeight: 800, fontSize: 12, color: "#fff" }}><Jx_ signe={signeJours} days={expiryDays} /> avant {estArrivee ? "disponibilité" : "retrait"}</span>
            </div>
          ) : CURRENT_THEME === "netflix" ? (
            <span className="mt-4 inline-block" style={{ fontFamily: F.serif, fontSize: 13, fontWeight: 700, color: estArrivee ? ARRIVEE_COULEUR_V1 : (urg || T.accent) }}>
              {estArrivee ? (expiryDays === 0 ? "Disponible aujourd'hui" : `Disponible dans ${expiryDays} jour${expiryDays > 1 ? "s" : ""}`) : (expiryDays === 0 ? "Part aujourd'hui" : `Part dans ${expiryDays} jour${expiryDays > 1 ? "s" : ""}`)}
            </span>
          ) : CURRENT_THEME === "cacartoon" ? (
            <div className="inline-flex items-center gap-2 mt-5 px-3.5 py-2" style={{ background: urg || T.accent, borderRadius: 20, border: `2px solid ${T.cream}` }}>
              <span style={{ fontFamily: F.marquee, fontSize: 15, color: "#fff" }}><Jx_ signe={signeJours} days={expiryDays} /> avant la {estArrivee ? "première" : "dernière"} séance</span>
            </div>
          )   : CURRENT_THEME === "popbrutal" ? (
            <div className="inline-block mt-5 px-4 py-2" style={{ background: urg || T.accent, color: "#fff", border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: "rotate(-1.5deg)" }}>
              <span style={{ fontFamily: F.marquee, fontSize: 14 }}><Jx_ signe={signeJours} days={expiryDays} /> AVANT {estArrivee ? "DISPONIBILITÉ" : "DISPARITION"}</span>
            </div>
          ) : CURRENT_THEME === "ticket" ? (
            <div className="relative inline-flex items-center gap-3 mt-4 rounded-xl p-3" style={{ background: urg ? `${urg}22` : T.alertSoft, border: `1px dashed ${urg || T.alert}66` }}>
              <span style={{ fontFamily: F.marquee, fontSize: 22, color: urg || T.alert }}><Jx_ signe={signeJours} days={expiryDays} /></span>
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: urg || T.alert }}>{estArrivee ? "BIENTÔT DISPONIBLE" : "DERNIÈRE SÉANCE PRÉVUE"}</span>
              <span className="absolute" style={{ left: -6, top: "50%", width: 12, height: 12, borderRadius: "50%", background: T.bg, transform: "translateY(-50%)" }} />
              <span className="absolute" style={{ right: -6, top: "50%", width: 12, height: 12, borderRadius: "50%", background: T.bg, transform: "translateY(-50%)" }} />
            </div>
          ) : CURRENT_THEME === "bleu" ? (
            <div className="inline-flex items-center gap-3 mt-4 rounded-full px-4 py-2.5" style={{ background: urg ? `${urg}22` : T.alertSoft, boxShadow: `0 0 16px ${urg || T.alert}33` }}>
              <span style={{ fontFamily: F.marquee, fontSize: 18, color: urg || T.alert }}><Jx_ signe={signeJours} days={expiryDays} /></span>
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: urg || T.alert, letterSpacing: 0.5 }}>{estArrivee ? "BIENTÔT DISPONIBLE" : "DERNIÈRE SÉANCE PRÉVUE"}</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl p-3 mt-4" style={{ background: urg ? `${urg}22` : T.alertSoft, border: `1px solid ${urg || T.alert}44` }}>
              <span style={{ fontFamily: F.marquee, fontSize: 22, color: urg || T.alert }}><Jx_ signe={signeJours} days={expiryDays} /></span>
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: urg || T.alert }}>{estArrivee ? "BIENTÔT DISPONIBLE" : "DERNIÈRE SÉANCE PRÉVUE"}</span>
            </div>
          );
        })()}
        <TagChipFiche_ film={film} />
        </div>

        {/* Dates de fin de disponibilité — manuelle et auto — toujours       */}
        {/* affichées ensemble, juste avant le synopsis, quel que soit le     */}
        {/* thème (pas de variante par thème ici, contrairement au badge      */}
        {/* d'expiration ci-dessus qui reste stylé par thème).                */}
        {film.dateAuto && (
          <div className="flex gap-2 mt-4 flex-wrap">
            {film.dateAuto && (
              <div className="flex-1" style={{ minWidth: 130, background: T.surface, border: `1px solid ${T.line}`, borderRadius: 10, padding: "8px 12px" }}>
                <p style={{ fontFamily: F.mono, fontSize: 8.5, letterSpacing: 1, color: T.mutedDim, fontWeight: 700 }}>{film.statutAcces === "Bientôt disponible" ? "DISPONIBLE LE" : "FIN · AUTO"}</p>
                <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream, marginTop: 2 }}>{film.dateAuto}{film.heureAuto && film.statutAcces !== "Bientôt disponible" ? ` · ${film.heureAuto}` : ""}</p>
              </div>
            )}
          </div>
        )}

        {film.synopsis && (
          <>
            <FicheLabel className="mt-5 mb-1">SYNOPSIS</FicheLabel>
            <p style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 1.6, color: T.muted }}>{film.synopsis}</p>
          </>
        )}

        {cast.length > 0 && (
          <>
            <FicheLabel className="mt-5 mb-2">DISTRIBUTION</FicheLabel>
            {CURRENT_THEME === "letterboxd" ? (
              <div className="flex gap-3 overflow-x-auto mb-2 pb-1">
                {cast.map((c) => {
                  const initials = c.split(" ").map((n) => n[0]).join("").slice(0, 2);
                  return (
                    <button key={c} onClick={() => onOpenPerson(c)} className="flex-shrink-0 text-center" style={{ width: 64 }}>
                      <div className="rounded-full mx-auto flex items-center justify-center" style={{ width: 52, height: 52, background: T.surfaceRaised, border: `1.5px solid ${T.line}` }}>
                        <span style={{ fontFamily: F.mono, fontSize: 14, color: T.muted, fontWeight: 700 }}>{initials}</span>
                      </div>
                      <p className="mt-1.5 truncate" style={{ fontFamily: F.marquee, fontSize: 9.5, color: T.cream }}>{c}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex gap-2 flex-wrap mb-2">
                {cast.map((c, i) =>
                  CURRENT_THEME === "affiche" ? (
                    <button key={c} onClick={() => onOpenPerson(c)} className="px-3 py-1.5" style={{ background: T[AFFICHE_BLOCKS[i % AFFICHE_BLOCKS.length]], border: `2px solid ${T.cream}`, fontFamily: F.mono, fontSize: 10.5, color: T.cream, fontWeight: 700 }}>{c}</button>
                  ) : (
                    <button key={c} onClick={() => onOpenPerson(c)} className="rounded-full px-3 py-1.5" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 12, color: T.muted }}>{c}</button>
                  )
                )}
              </div>
            )}
          </>
        )}

        {CURRENT_THEME === "netflix" && (
          <div className="flex gap-6 mt-5" style={{ borderTop: `1px solid ${T.line}` }}>
            {[["suggestions", "Suggestions"], ["details", "Plus de détails"]].map(([id, label]) => (
              <button key={id} onClick={() => setOngletNetflix(id)} style={{ fontFamily: F.serif, padding: "10px 0", marginTop: -1, borderTop: `3px solid ${ongletNetflix === id ? T.accent : "transparent"}`, fontSize: 14, fontWeight: 700, color: ongletNetflix === id ? "#fff" : T.mutedDim }}>{label}</button>
            ))}
          </div>
        )}
        {(CURRENT_THEME !== "netflix" || ongletNetflix === "details") && (<>
        <FicheLabel className="mt-4 mb-1">FICHE TECHNIQUE</FicheLabel>
        <Row label="Réalisateur" value={film.realisateur} onClick={film.realisateur ? () => onOpenPerson(film.realisateur) : undefined} />
        <Row label="Genre" value={film.genre} />
        <Row label={film.statutAcces === "Bientôt disponible" ? "Disponible le (auto)" : "Date de dispo. (auto)"} value={film.heureAuto && film.statutAcces !== "Bientôt disponible" && film.dateAuto ? `${film.dateAuto} · ${film.heureAuto}` : film.dateAuto} />
        <Row label="Votes Letterboxd" value={film.votesLetterboxd} />

        {/* Le Sheet contient « PAS DE LETTERBOXD » quand il n'y a pas de fiche :
            ce n'est pas un lien -- sans ce test, le bouton ouvrait une adresse
            invalide et faisait planter l'app. Seule une vraie adresse http(s)
            affiche le bouton. */}
        {/^https?:\/\//i.test(String(film.urlLetterboxd || "").trim()) && (
          <div className="mt-4">
            {/* Correctif : la zone tapable élargie (padding invisible) reste
                en place, mais le lien est maintenant un vrai bouton visible
                (fond + bordure), plus facile à repérer du premier coup d'œil
                qu'une simple icône flottante — même principe que les autres
                pastilles de l'appli (tags, acteurs...). */}
            <a href={film.urlLetterboxd} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full"
              style={{ padding: "9px 16px", minHeight: 44, background: T.surface, border: `1px solid ${T.line}` }}>
              <LetterboxdMark size={14} avecTexte={false} />
              <span style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1, color: T.cream, fontWeight: 600 }}>VOIR SUR LETTERBOXD</span>
              <ExternalLink size={13} color={T.muted} />
            </a>
          </div>
        )}

        <button onClick={handleAskReview} disabled={revising} className="flex items-center justify-center gap-2 w-full rounded-lg py-3 mt-6"
          style={{ background: T.surface, border: `1px solid ${T.line}`, opacity: revising ? 0.6 : 1 }}>
          <RefreshCw size={13} color={T.accentSecondary} style={{ animation: revising ? "spin 0.8s linear infinite" : "none" }} />
          <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, color: T.accentSecondary, fontWeight: 600 }}>
            {revised ? "DEMANDE ENVOYÉE — REPRISE AU PROCHAIN CYCLE" : revising ? "ENVOI…" : "REDEMANDER UNE VÉRIFICATION"}
          </span>
        </button>
        <p className="mt-2 text-center" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim }}>
          Si l'affiche, le synopsis ou la note te semblent faux — le script les recalculera d'ici quelques minutes.
        </p>

        {/* 21/11/2026 -- « Envoyer vers CinéRadar » : sur la fiche de chaque film (pas les
            séries). 22/11/2026 : plus limité aux « Indispo » -- une date de fin dépassée
            (fiche archivée) ne change pas le statut. Un clic = un film envoyé ; renvoyer
            ne crée pas de doublon côté CinéRadar. */}
        {film.type !== "Série" && (<>
          <button onClick={handleSendToRadar} disabled={radarEtat === "envoi"} className="flex items-center justify-center gap-2 w-full rounded-lg py-3 mt-6"
            style={{
              background: radarEtat === "erreur" ? T.alertSoft : T.surface,
              border: `1px solid ${radarEtat === "ok" ? T.gold : radarEtat === "erreur" ? T.alert : radarEtat === "envoi" ? T.line : T.accent}`,
              minHeight: 44, opacity: radarEtat === "envoi" ? 0.7 : 1,
            }}>
            {radarEtat === "ok" ? <Check size={14} color={T.gold} />
              : radarEtat === "erreur" ? <Info size={14} color={T.alert} />
              : radarEtat === "envoi" ? <RefreshCw size={14} color={T.accentSecondary} style={{ animation: "spin 0.8s linear infinite" }} />
              : <Rocket size={14} color={T.accent} />}
            <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, fontWeight: 700, color: radarEtat === "ok" ? T.gold : radarEtat === "envoi" ? T.accentSecondary : T.cream }}>
              {radarEtat === "ok" ? "ENVOYÉ À CINÉRADAR" : radarEtat === "envoi" ? "ENVOI…" : radarEtat === "erreur" ? "ENVOI IMPOSSIBLE" : "ENVOYER VERS CINÉRADAR"}
            </span>
          </button>
          <p className="mt-2 text-center" style={{ fontFamily: F.mono, fontSize: 8.5, color: radarEtat === "erreur" ? T.accentSecondary : T.mutedDim }}>
            {radarEtat === "ok" ? "CinéRadar cherche maintenant où ce film est visible. Renvoyer ne crée pas de doublon."
              : radarEtat === "erreur" ? radarMessage
              : "CinéRadar suivra ce film pour toi (utile s'il n'est plus disponible)."}
          </p>
        </>)}

        <button onClick={() => setAvisOuvert(true)} className="flex items-center justify-center gap-2 w-full rounded-lg py-3 mt-6"
          style={{ background: T.surface, border: `1px solid ${avisFiche ? T.accent : T.line}` }}>
          <span style={{ fontSize: 16 }}>{avisFiche ? AVIS_NIVEAUX[avisFiche - 1].emoji : "⭐"}</span>
          <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, color: T.accent, fontWeight: 600 }}>
            {avisFiche ? "MON AVIS : " + AVIS_NIVEAUX[avisFiche - 1].label.toUpperCase() : "DONNER MON AVIS"}
          </span>
        </button>
        <p className="mt-2 text-center" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim }}>
          Ton avis aide à mieux choisir les suggestions « Pour toi ».
        </p>
        </>)}
      </div>

      {(CURRENT_THEME !== "netflix" || ongletNetflix === "suggestions") && (
      <div className="px-5 pb-6">
        <FichePropositions_ film={film} allFilms={allFilms} onOpen={(f) => onOpenFiche && onOpenFiche(f)} />
      </div>
      )}

      {avisOuvert && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(20,16,12,0.7)" }} onClick={() => !avisEnvoi && setAvisOuvert(false)}>
          <div className="w-full rounded-t-2xl p-5" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460, background: T.surfaceRaised, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>TON AVIS</p>
            <p className="mt-1 mb-4" style={{ fontFamily: F.serif, fontSize: 13, color: T.muted }}>« {film.titre} »</p>
            <AvisChoix value={avisFiche} onChange={handleAvisFiche} disabled={avisEnvoi} />
            <button onClick={() => setAvisOuvert(false)} disabled={avisEnvoi} className="w-full rounded-lg py-2.5 mt-4" style={{ background: T.surface, fontFamily: F.mono, fontSize: 11, color: T.muted }}>FERMER</button>
          </div>
        </div>
      )}

      {posterOpen && (
        <div onClick={() => setPosterOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(10,8,6,0.92)", padding: 20 }}>
          <button onClick={() => setPosterOpen(false)} className="absolute right-4 w-9 h-9 rounded-full flex items-center justify-center"
            style={{ top: "max(16px, env(safe-area-inset-top))", background: "rgba(255,255,255,0.12)" }}>
            <X size={18} color={T.cream} />
          </button>
          {film.affiche ? (
            <img src={film.affiche} alt={film.titre} className="max-w-full max-h-full rounded-lg" style={{ objectFit: "contain" }} />
          ) : (
            <span style={{ fontFamily: F.marquee, fontSize: 16, color: T.accent, textAlign: "center" }}>{film.titre}</span>
          )}
        </div>
      )}

      {/* Chaîne Cryptée : plein écran de la bande-annonce (taper sur la     */}
      {/* vidéo intégrée en haut de fiche l'ouvre ici) — son réactivé par    */}
      {/* défaut, comme le fait myCanal en plein écran. */}
      {trailerFullscreen && youtubeId && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center" style={{ background: "#000" }}>
          <button onClick={() => setTrailerFullscreen(false)} className="absolute right-4 w-9 h-9 rounded-full flex items-center justify-center"
            style={{ top: "max(16px, env(safe-area-inset-top))", background: "rgba(255,255,255,0.12)", zIndex: 2 }}>
            <X size={18} color="#fff" />
          </button>
          <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=0&playsinline=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3`}
              title="Bande-annonce"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
            />
          </div>
          <LienOuvrirYoutube youtubeId={youtubeId} />
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(20,16,12,0.7)" }}>
          <div className="w-full rounded-t-2xl p-5" style={{ maxWidth: 460, background: T.surfaceRaised, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>SUPPRIMER CETTE FICHE ?</p>
            <p className="mt-1 mb-4" style={{ fontFamily: F.serif, fontSize: 13, color: T.muted }}>
              « {film.titre} » sera retiré définitivement du Sheet. Cette action est irréversible.
            </p>
            <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1, color: T.mutedDim }}>TON AVIS SUR CE FILM (AFFINE LES SUGGESTIONS)</p>
            <AvisChoix value={avisSuppression} onChange={setAvisSuppression} disabled={deleting} pasVu={avisSuppression == null} />
            {/* NOUVEAU (27/10/2026) -- "Pas vu" : aucun avis n'est enregistré
                (api/delete-film ignore un avis absent), donc ce film
                n'influence pas les futures suggestions. */}
            <button type="button" onClick={() => setAvisSuppression(avisSuppression == null ? 2 : null)} disabled={deleting} aria-pressed={avisSuppression == null}
              className="w-full rounded-lg py-2.5 mt-3 mb-4 flex items-center justify-center gap-2"
              style={{ background: avisSuppression == null ? T.accentSoft : T.surface, border: `1px solid ${avisSuppression == null ? T.accent : T.line}` }}>
              <span style={{ fontSize: 15 }}>🚫</span>
              <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 0.5, fontWeight: avisSuppression == null ? 700 : 400, color: avisSuppression == null ? T.accent : T.muted }}>
                PAS VU : NE PAS INFLUENCER LES SUGGESTIONS
              </span>
            </button>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(false)} disabled={deleting} className="flex-1 rounded-lg py-2.5" style={{ background: T.surface, fontFamily: F.mono, fontSize: 11, color: T.muted }}>ANNULER</button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 rounded-lg py-2.5" style={{ background: T.alert, fontFamily: F.mono, fontSize: 11, color: T.cream, opacity: deleting ? 0.7 : 1 }}>
                {deleting ? "SUPPRESSION…" : "SUPPRIMER"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOUVEAU (27/09/2026) -- après suppression, propose de supprimer
          aussi les autres fiches du même film (même titre+année) trouvées
          sur d'autres plateformes, pour éviter d'en oublier une (demandé
          par Ben : un film retiré sur CANAL+ dont la fiche Prime restait
          orpheline, sans qu'il sache qu'elle existait encore). */}
      {confirmLiees && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(20,16,12,0.7)" }}>
          <div className="w-full rounded-t-2xl p-5" style={{ maxWidth: 460, background: T.surfaceRaised, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>AUSSI SUR D'AUTRES FICHES</p>
            <p className="mt-1 mb-3" style={{ fontFamily: F.serif, fontSize: 13, color: T.muted }}>
              « {film.titre} » a aussi {fichesLiees.length > 1 ? "ces fiches" : "cette fiche"} :
            </p>
            <div className="mb-4" style={{ maxHeight: 220, overflowY: "auto" }}>
              {fichesLiees.map((f) => (
                <label key={f.id} className="flex items-center gap-2.5 py-2" style={{ borderBottom: `1px solid ${T.surface}` }}>
                  <input
                    type="checkbox"
                    checked={!!selectionLiees[f.id]}
                    onChange={(e) => setSelectionLiees((prev) => ({ ...prev, [f.id]: e.target.checked }))}
                    style={{ width: 18, height: 18, accentColor: T.accent }}
                  />
                  <span style={{ fontFamily: F.serif, fontSize: 13, color: T.cream }}>
                    {f.plateforme}{chaineCanalLabel_(f) ? ` · chaîne ${chaineCanalLabel_(f)}` : ""}{f.duree ? ` · ${f.duree}` : ""}
                  </span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setConfirmLiees(false); setFichesLiees([]); onBack(); }} disabled={suppressionLiees} className="flex-1 rounded-lg py-2.5" style={{ background: T.surface, fontFamily: F.mono, fontSize: 11, color: T.muted }}>NE PAS TOUCHER</button>
              <button
                onClick={() => setConfirmationFinaleLiees(fichesLiees.filter((f) => selectionLiees[f.id]))}
                disabled={suppressionLiees || fichesLiees.every((f) => !selectionLiees[f.id])}
                className="flex-1 rounded-lg py-2.5"
                style={{ background: T.alert, fontFamily: F.mono, fontSize: 11, color: T.cream, opacity: suppressionLiees ? 0.7 : 1 }}
              >
                {suppressionLiees ? "SUPPRESSION…" : "SUPPRIMER LA SÉLECTION"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOUVEAU (30/09/2026) -- second palier de confirmation avant la
          suppression réelle des fiches liées, avec le titre de chacune
          affiché explicitement (signalé par Ben : "SUPPRIMER LA
          SÉLECTION" agissait tout de suite, sans dernier regard sur ce
          qui allait vraiment disparaître). */}
      {confirmationFinaleLiees && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(20,16,12,0.7)" }}>
          <div className="w-full rounded-t-2xl p-5" style={{ maxWidth: 460, background: T.surfaceRaised, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <p style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>CONFIRMER LA SUPPRESSION</p>
            <p className="mt-1 mb-3" style={{ fontFamily: F.serif, fontSize: 13, color: T.muted }}>
              {confirmationFinaleLiees.length > 1 ? "Ces fiches vont être supprimées définitivement :" : "Cette fiche va être supprimée définitivement :"}
            </p>
            <div className="mb-4" style={{ maxHeight: 220, overflowY: "auto" }}>
              {confirmationFinaleLiees.map((f) => (
                <p key={f.id} className="py-1.5" style={{ fontFamily: F.serif, fontSize: 13, color: T.cream, borderBottom: `1px solid ${T.surface}` }}>
                  « {film.titre} » — {f.plateforme}{f.duree ? ` · ${f.duree}` : ""}
                </p>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setConfirmationFinaleLiees(null)} disabled={suppressionLiees} className="flex-1 rounded-lg py-2.5" style={{ background: T.surface, fontFamily: F.mono, fontSize: 11, color: T.muted }}>ANNULER</button>
              <button
                onClick={() => handleDeleteLiees(confirmationFinaleLiees)}
                disabled={suppressionLiees}
                className="flex-1 rounded-lg py-2.5"
                style={{ background: T.alert, fontFamily: F.mono, fontSize: 11, color: T.cream, opacity: suppressionLiees ? 0.7 : 1 }}
              >
                {suppressionLiees ? "SUPPRESSION…" : "VALIDER"}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN RECHERCHE — titre, réalisateur, casting                       */
/* ------------------------------------------------------------------ */
function normalizeSearch(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // Apostrophe droite (') vs courbe (') vs accent grave (`) -- le
    // clavier tape systématiquement la droite, TMDb utilise souvent la
    // courbe dans les titres. Ignorées toutes les deux pour la
    // recherche (bug trouvé le 09/09/2026 : "L'attaque" ne trouvait pas
    // "L'Attaque du métro 123").
    .replace(/['’ʼ`]/g, "");
}

// NOUVEAU (29/09/2026) -- "aussi disponible sur" : repère les AUTRES
// plateformes suivant le même film (même titre+année normalisés, même
// logique que le contrôle de doublons de la fiche détail -- voir
// handleDelete/handleDeleteLiees plus bas), en excluant la plateforme
// de la fiche elle-même. Retourne un tableau de noms de plateformes
// (chaîne vide si aucune autre). Prend directement le tableau complet
// des films (pas de structure pré-calculée à maintenir) -- suffisant
// vu le nombre de fiches en jeu, appelé une fois par carte affichée.
// Année : obligatoire pour un Film uniquement. Séries, documentaires et
// spectacles peuvent être enregistrés sans année (ex. série Canal+ sans date).
function anneeObligatoire_(type) { return type === "Film"; }

function autresPlateformesPourFilm_(film, tousLesFilms) {
  if (!film || !Array.isArray(tousLesFilms)) return [];
  const trouvees = new Set();
  tousLesFilms.forEach((f) => {
    if (f.id === film.id) return;
    if (!memeFilm_(f, film)) return;
    if (ficheSoeurASignaler_(f, film)) trouvees.add(libelleFicheSoeur_(f, film));
  });
  return Array.from(trouvees);
}

// NOUVEAU (08/12/2026) -- demandé par Ben (cas « Super 8 » : 2 fiches Canal+ sur
// 2 chaînes différentes, sans aucun message « aussi sur »). Une fiche sœur est
// signalée si elle est sur une AUTRE plateforme, OU sur Canal+ mais sur une
// AUTRE chaîne que la fiche courante. Deux fiches sur la même plateforme et la
// même chaîne (ou hors Canal+) ne sont toujours pas signalées.
function memePlateforme_(a, b) {
  return String((a && a.plateforme) || "").toUpperCase() === String((b && b.plateforme) || "").toUpperCase();
}
function estCanalPlus_(f) {
  return String((f && f.plateforme) || "").toUpperCase() === "CANAL+";
}
// Nom de la chaîne Canal+ d'une fiche (CINÉ+OCS, HBO MAX...) ; "" si inconnue ou hors Canal+.
function chaineCanalLabel_(f) {
  if (!estCanalPlus_(f)) return "";
  const id = String((f && f.canalContentId) || "").trim();
  if (!id || !id.includes("_")) return "";
  const code = id.split("_").pop();
  const chaine = CANAL_CHAINES_V1[code];
  return chaine ? chaine.label : "CHAÎNE " + code;
}
function ficheSoeurASignaler_(f, film) {
  if (!f || !film || f.id === film.id || !f.plateforme) return false;
  // 16/12/2026 -- demandé par Ben (cas « Miskina, la pauvre » : 2 fiches Prime,
  // aucun message) : une autre fiche du même film est TOUJOURS signalée, même
  // sur la même plateforme. Sa durée n'est ajoutée au libellé que si elle est
  // DIFFÉRENTE (version voulue, ex. Blade Runner 1h52 / 1h57 ; voir
  // libelleFicheSoeur_). Les appelants ont déjà vérifié memeFilm_.
  return true;
}
function dureeDifferente_(f, film) {
  const m1 = Number(f && f.dureeMinutes), m2 = Number(film && film.dureeMinutes);
  if (m1 > 0 && m2 > 0) return m1 !== m2;
  const d1 = String((f && f.duree) || "").trim(), d2 = String((film && film.duree) || "").trim();
  return !!d1 && !!d2 && d1 !== d2;
}
// Libellé court d'une fiche sœur : plateforme, et pour Canal+ la chaîne entre
// parenthèses (sauf la chaîne CANAL+ elle-même, redondante).
// 16/12/2026 : si la fiche sœur est sur la MÊME plateforme que la fiche
// courante (`film`) ET de durée différente, on ajoute sa durée : « Prime Video · 1h57 ».
function libelleFicheSoeur_(f, film) {
  const ch = chaineCanalLabel_(f);
  const base = ch && ch !== "CANAL+" ? f.plateforme + " (" + ch + ")" : f.plateforme;
  if (film && memePlateforme_(f, film) && f.duree && dureeDifferente_(f, film)) return base + " · " + f.duree;
  return base;
}

// NOUVEAU (28/10/2026) -- deux fiches (plateformes différentes) désignent-elles
// le MÊME film ? Cas réel : FILM0654 (Prime, Foxcatcher 2015) et FILM1257
// (Canal+, Foxcatcher 2014) n'étaient pas rapprochées parce que l'année diffère
// d'un an selon la plateforme, alors que leur identifiant TMDb est le même.
// Ordre : même identifiant TMDb -> même film ; sinon même identifiant IMDb ;
// sinon l'ancienne règle (même titre + même année).
function memeFilm_(a, b) {
  if (!a || !b) return false;
  const tmdbA = String(a.tmdbId || "").trim();
  const tmdbB = String(b.tmdbId || "").trim();
  // Un identifiant de série et un identifiant de film de même numéro ne sont PAS le même film.
  const serieA = String(a.tmdbSerie || "").trim() !== "";
  const serieB = String(b.tmdbSerie || "").trim() !== "";
  if (tmdbA && tmdbB && tmdbA === tmdbB && serieA === serieB) return true;
  const imdbA = String(a.imdbId || "").trim().toLowerCase();
  const imdbB = String(b.imdbId || "").trim().toLowerCase();
  if (imdbA && imdbB && imdbA === imdbB) return true;
  return normalizeSearch(a.titre) + "|" + (a.annee || "") === normalizeSearch(b.titre) + "|" + (b.annee || "");
}

function matchFilm(film, query) {
  const q = normalizeSearch(query);
  if (!q) return null;
  if (normalizeSearch(film.titre).includes(q)) return { field: "titre" };
  if (normalizeSearch(film.realisateur).includes(q)) return { field: "realisateur", value: film.realisateur };
  const castHit = (film.casting || "").split(",").map((c) => c.trim()).find((c) => normalizeSearch(c).includes(q));
  if (castHit) return { field: "casting", value: castHit };
  return null;
}

function MatchTag({ match }) {
  if (!match || match.field === "titre") return null;
  const label = match.field === "realisateur" ? "RÉALISATEUR" : "CASTING";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 mt-1.5" style={{ background: T.accentSecondarySoft, width: "fit-content" }}>
      <span style={{ fontFamily: F.mono, fontSize: 8.5, letterSpacing: 0.6, color: T.accentSecondary, fontWeight: 600 }}>
        {label} · {match.value}
      </span>
    </span>
  );
}

function SearchResultCard({ film, match, onOpen, tousLesFilms }) {
  const statutInfo = STATUT_DISPO_BADGE_V1[film.statutAcces];
  const autresPlateformes = autresPlateformesPourFilm_(film, tousLesFilms);
  return (
    <button onClick={() => onOpen(film)} className="flex text-left overflow-hidden w-full" style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, borderRadius: T.radius, boxShadow: T.shadow }}>
      <div className="relative flex-shrink-0"><Poster film={film} className="w-20 h-28 flex-shrink-0" /><TagPastille_ film={film} /></div>
      <div className="flex-1 min-w-0 p-3 flex flex-col justify-center">
        <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 15, color: T.cream }}>{film.titre}</p>
        <p style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.4 }}>
          {film.annee} · {(film.plateforme || "").toUpperCase()}{film.duree ? ` · ${film.duree}` : ""}
        </p>
        {autresPlateformes.length > 0 && (
          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformes.join(", ")}</p>
        )}
        <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 10, color: T.accent, marginTop: 2 }}>
          {noteTexte_(film)}<TagMot_ film={film} />
        </p>
        <MatchTag match={match} />
      </div>
      {statutInfo && (
        <div className="flex items-center pr-3">
          <BadgeExplosion type={film.statutAcces} size={44} />
        </div>
      )}
    </button>
  );
}

/* NOUVEAU (12/10/2026) -- historique des recherches, façon Google.   */
/* Stocké sur l'appareil (localStorage), 10 entrées max, commun à tous */
/* les thèmes (un seul écran de recherche).                            */
const CLE_HISTORIQUE_RECHERCHE_V1 = "cinemaison_historique_recherche_v1";
function lireHistoriqueRecherche_() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE_HISTORIQUE_RECHERCHE_V1) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 10) : [];
  } catch (e) { return []; }
}
function ecrireHistoriqueRecherche_(liste) {
  try { localStorage.setItem(CLE_HISTORIQUE_RECHERCHE_V1, JSON.stringify(liste)); } catch (e) { /* stockage indisponible : on ignore */ }
}

function RechercheScreen({ films, onOpen, onBack, onMenu, initialQuery, onQueryChange }) {
  const scrollM = useScrollMemoire_("recherche");
  const [query, setQuery] = useState(initialQuery || "");
  const [historique, setHistorique] = useState(lireHistoriqueRecherche_);

  const memoriser = (texte) => {
    const t = String(texte || "").trim();
    if (t.length < 2) return;
    const nouvelle = [t, ...historique.filter((h) => h.toLowerCase() !== t.toLowerCase())].slice(0, 10);
    setHistorique(nouvelle);
    ecrireHistoriqueRecherche_(nouvelle);
  };
  const oublier = (texte) => {
    const nouvelle = historique.filter((h) => h !== texte);
    setHistorique(nouvelle);
    ecrireHistoriqueRecherche_(nouvelle);
  };
  const toutOublier = () => { setHistorique([]); ecrireHistoriqueRecherche_([]); };

  // Répercute chaque frappe dans les params de l'écran courant, pour que
  // la recherche survive au passage par une fiche puis au retour.
  useEffect(() => {
    if (onQueryChange) onQueryChange(query);
  }, [query]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    // Tri par pertinence (demandé par Ben, 13/12/2026) : titre exact, puis titre
    // qui commence par la recherche, puis titre qui la contient, puis
    // réalisateur, puis casting. À rang égal, l'ordre d'origine est conservé.
    const q = normalizeSearch(query);
    const rang = (r) => {
      if (r.match.field === "titre") {
        const t = normalizeSearch(r.film.titre).trim();
        if (t === q.trim()) return 0;
        return t.startsWith(q) ? 1 : 2;
      }
      return r.match.field === "realisateur" ? 3 : 4;
    };
    return films
      .map((f) => ({ film: f, match: matchFilm(f, query) }))
      .filter((r) => r.match)
      .map((r, i) => ({ r, i, k: rang(r) }))
      .sort((a, b) => a.k - b.k || a.i - b.i)
      .map((x) => x.r);
  }, [films, query]);

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <div className="sticky top-0 z-20 -mx-5 px-5 flex items-center justify-between" style={{ background: T.bg, paddingTop: "max(16px, env(safe-area-inset-top))", paddingBottom: 16 }}>
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
            <ChevronLeft size={16} color={T.muted} />
          </button>
          <h1 style={{ fontFamily: F.marquee, fontSize: 24, color: T.cream, letterSpacing: 0.5, lineHeight: 1 }}>RECHERCHE</h1>
        </div>
        {onMenu && (
          <button onClick={onMenu} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: T.surface, border: `1px solid ${T.accentSecondary}55` }}>
            <Menu size={16} color={T.accentSecondary} />
          </button>
        )}
      </div>

      <div className="relative mb-4">
        <Search size={16} color={T.mutedDim} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { memoriser(query); e.currentTarget.blur(); } }}
          enterKeyHint="search"
          placeholder="Titre, réalisateur, acteur…"
          className="w-full rounded-xl pl-10 pr-9 py-3 outline-none"
          style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }}
        />
        {query && (
          <button onClick={() => setQuery("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)" }}>
            <X size={15} color={T.mutedDim} />
          </button>
        )}
      </div>

      {!query.trim() && historique.length > 0 && (
        <div className="mb-2">
          <div className="flex items-center justify-between mb-1">
            <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>RECHERCHES RÉCENTES</span>
            <button onClick={toutOublier} style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, letterSpacing: 1 }}>TOUT EFFACER</button>
          </div>
          {historique.map((h) => (
            <div key={h} className="flex items-center" style={{ borderBottom: `1px solid ${T.surface}` }}>
              <button onClick={() => setQuery(h)} className="flex-1 flex items-center gap-3 py-3 text-left">
                <Clock size={15} color={T.mutedDim} />
                <span style={{ fontFamily: F.serif, fontSize: 15, color: T.cream }}>{h}</span>
              </button>
              <button onClick={() => oublier(h)} className="p-2" aria-label="Supprimer de l'historique">
                <X size={15} color={T.mutedDim} />
              </button>
            </div>
          ))}
        </div>
      )}

      {!query.trim() && historique.length === 0 && (
        <p className="text-center mt-16 px-6" style={{ fontFamily: F.serif, fontSize: 13.5, color: T.mutedDim, fontStyle: "italic", lineHeight: 1.5 }}>
          Tapez un titre, un nom de réalisateur, ou un acteur pour retrouver une fiche.
        </p>
      )}

      {query.trim() && results.length === 0 && (
        <p className="text-center mt-10" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>
          Aucune fiche ne correspond à « {query} ».
        </p>
      )}

      {results.length > 0 && (
        <div className="flex flex-col gap-2">
          {results.map(({ film, match }) => (
            <SearchResultCard key={film.id} film={film} match={match} onOpen={(f) => { memoriser(query); onOpen(f); }} tousLesFilms={films} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN FILMOGRAPHIE — tous les films/séries de la bibliothèque où     */
/* cette personne apparaît (casting ou réalisateur). Ouvert en tapant   */
/* un nom dans une fiche détail — voir onOpenPerson dans App().        */
/* ------------------------------------------------------------------ */
function personneMatch_(film, nomNormalise) {
  if (normalizeSearch(film.realisateur || "") === nomNormalise) return true;
  return (film.casting || "").split(",").map((c) => normalizeSearch(c.trim())).includes(nomNormalise);
}

function PersonScreen({ films, nom, onOpen, onBack, onMenu, onExplorer }) {
  const scrollM = useScrollMemoire_("personne|" + nom);
  const list = useMemo(() => {
    const q = normalizeSearch(nom);
    return films.filter((f) => personneMatch_(f, q));
  }, [films, nom]);
  const asRealisateur = useMemo(() => list.filter((f) => normalizeSearch(f.realisateur || "") === normalizeSearch(nom)).length, [list, nom]);

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title={nom} onBack={onBack} onMenu={onMenu} />
      <p className="mb-3" style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>
        {list.length} FICHE{list.length > 1 ? "S" : ""} DANS TA BIBLIOTHÈQUE{asRealisateur > 0 ? ` · ${asRealisateur} EN TANT QUE RÉALISATEUR` : ""}
      </p>
      {list.length > 1 && onExplorer && (
        <button onClick={onExplorer} className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 mb-3" style={{ background: T.accentSoft, border: `1px solid ${T.accent}55` }}>
          <SlidersHorizontal size={14} color={T.accent} />
          <span style={{ fontFamily: F.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: 0.6, color: T.accent }}>AFFINER AVEC LES FILTRES</span>
        </button>
      )}
      <div className="flex flex-col gap-2">
        {list.map((f) => <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films} />)}
        {list.length === 0 && (
          <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>
            Aucune autre fiche avec « {nom} » pour l'instant.
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CHAMP DATE AVEC CALENDRIER — saisie manuelle JJ/MM/AAAA (comme avant)  */
/* + bouton calendrier qui ouvre le sélecteur natif du téléphone, au     */
/* choix. Le picker natif <input type="date"> reste cliquable mais       */
/* invisible (opacity 0, 1x1px) ; seul le bouton calendrier le déclenche */
/* via showPicker()/click(), pour ne jamais imposer son format d'affichage*/
/* par-dessus le champ texte existant.                                   */
/* ------------------------------------------------------------------ */
function DateFieldWithCalendar({ value, onChange }) {
  // JJ/MM/AAAA -> AAAA-MM-JJ, pour que le picker natif s'ouvre déjà sur la
  // date en cours si le champ texte en contient une valide.
  const isoValue = (() => {
    const m = String(value || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
  })();
  return (
    <div className="relative mt-1.5">
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="14/08/2026"
        className="w-full rounded-lg pl-3 pr-11 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
      {/* Correctif : Safari iOS ne supporte pas showPicker() (contrairement
          à Safari desktop) -- l'ancienne version comptait dessus, avec un
          repli sur click() qui n'ouvrait pas fiablement le picker natif sur
          iPhone. Ici le vrai <input type="date"> est superposé EXACTEMENT
          sur le bouton calendrier visible, pointer-events actif -- le doigt
          tape directement sur le vrai champ natif, sans JS intermédiaire. */}
      <div className="absolute" style={{ right: 7, top: "50%", transform: "translateY(-50%)", width: 30, height: 30 }}>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ borderRadius: 8, background: T.surfaceRaised }}>
          <CalendarDays size={15} color={T.mutedDim} />
        </div>
        <input
          type="date"
          value={isoValue}
          onChange={(e) => {
            if (!e.target.value) return;
            const [y, m, d] = e.target.value.split("-");
            onChange(`${d}/${m}/${y}`);
          }}
          className="absolute inset-0 opacity-0"
          style={{ width: "100%", height: "100%", fontSize: 16 }}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AIDE — libellé générique de section (écrans filtres / réglages)     */
/* ------------------------------------------------------------------ */
function SectionLabel({ children }) {
  return (
    <div className="flex items-center gap-2 mb-2.5 mt-5">
      <span style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.4, color: T.mutedDim, whiteSpace: "nowrap" }}>{children}</span>
      <div style={{ flex: 1, height: 1, background: T.line }} />
    </div>
  );
}

// Section repliable — utilisée dans Réglages pour alléger l'écran (tout
// n'est plus affiché en permanence). Fermée par défaut sauf indication
// contraire ; l'état de chaque section n'est volontairement pas mémorisé
// d'une ouverture d'écran à l'autre (on repart replié à chaque fois).
function CollapsibleSection({ title, subtitle, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-1">
      <button onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between py-3 mt-2"
        style={{ borderBottom: `1px solid ${T.line}` }}>
        <span className="text-left">
          <span className="block" style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.4, color: T.mutedDim }}>{title}</span>
          {subtitle && !open && <span className="block mt-0.5" style={{ fontFamily: F.serif, fontSize: 12, color: T.cream }}>{subtitle}</span>}
        </span>
        <ChevronRight size={15} color={T.mutedDim} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </button>
      {open && <div className="pt-3 pb-1">{children}</div>}
    </div>
  );
}

// Sticky : reste visible en haut de l'écran pendant le défilement de la
// liste (via -mx-5 px-5, le fond couvre toute la largeur malgré le padding
// horizontal du conteneur parent). Le bouton menu (GUICHET) est optionnel :
// il n'apparaît que si onMenu est fourni par l'écran appelant.
function ScreenHeader({ title, onBack, onMenu, right }) {
  return (
    <div className="sticky top-0 z-20 -mx-5 px-5 flex items-center justify-between" style={{ background: T.bg, paddingTop: "max(16px, env(safe-area-inset-top))", paddingBottom: 16 }}>
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <ChevronLeft size={16} color={T.muted} />
        </button>
        <h1 style={{ fontFamily: F.marquee, fontSize: 24, color: T.cream, letterSpacing: 0.5, lineHeight: 1 }}>{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        {right}
        {onMenu && (
          <button onClick={onMenu} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: T.surface, border: `1px solid ${T.accentSecondary}55` }}>
            <Menu size={16} color={T.accentSecondary} />
          </button>
        )}
      </div>
    </div>
  );
}

function ListResultCard({ film, onOpen, right, tousLesFilms }) {
  // Pop Art / Ça Cartoon : cadre coloré flashy, stable par film (basé sur
  // son id) pour qu'il ne change pas de couleur selon l'écran ou le tri.
  let borderColor = T.line;
  if (CURRENT_THEME === "cacartoon") {
    const frameColors = [T.accent, T.accentSecondary, T.gold, T.accentTertiary];
    const hash = String(film.id || film.titre || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    borderColor = frameColors[hash % frameColors.length];
  }
  // Pastille J-x — uniquement quand l'appelant n'a pas déjà fourni son
  // propre slot "right" (Alertes/Archives ont leur propre badge dédié),
  // pour ne jamais en afficher deux à la fois. Utilisée dans les écrans
  // Bibliothèque (Film/Série/Documentaire/...), Recherche, Explorer, etc.
  // Pastille de statut (VOD/Indispo/Bientôt disponible) OU pastille J-x
  // -- naturellement exclusives en pratique (un film Indispo/VOD/Bientôt
  // disponible n'a pas de date de départ à compter). Priorité au statut
  // s'il y en a un. Slot "right" fourni par l'appelant (Alertes/Archives)
  // prioritaire sur les deux.
  let expiryBadge = right;
  if (!right && !isArchived(film) && STATUT_DISPO_BADGE_V1[film.statutAcces]) {
    expiryBadge = (
      <div className="flex items-center pr-3">
        <BadgeExplosion type={film.statutAcces} size={44} />
      </div>
    );
  }
  if (!right && !expiryBadge && !isArchived(film)) {
    const days = computeExpiryDays(film);
    if (days != null && days >= 0) {
      const color = urgencyColor_(days) || T.accent;
      expiryBadge = (
        <div className="flex items-center pr-3">
          <BadgeTampon days={days} couleur={color} />
        </div>
      );
    }
  }
  return (
    <button onClick={() => onOpen(film)} className="flex text-left overflow-hidden w-full" style={{ background: T.surface, border: `${T.borderWidth}px solid ${borderColor}`, borderRadius: T.radius, boxShadow: T.shadow }}>
      <div className="relative flex-shrink-0"><Poster film={film} className="w-20 h-28 flex-shrink-0" style={isArchived(film) ? { filter: "grayscale(55%)", opacity: 0.75 } : undefined} /><TagPastille_ film={film} /></div>
      <div className="flex-1 min-w-0 p-3 flex flex-col justify-center">
        <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 15, color: isArchived(film) ? T.muted : T.cream }}>{film.titre}</p>
        <p style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.4 }}>{film.annee} · {(film.plateforme || "").toUpperCase()}{film.duree ? ` · ${film.duree}` : ""}</p>
        {autresPlateformesPourFilm_(film, tousLesFilms).length > 0 && (
          <p className="truncate" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, marginTop: 1 }}>+ aussi sur {autresPlateformesPourFilm_(film, tousLesFilms).join(", ")}</p>
        )}
        <p className="flex items-center gap-1.5" style={{ fontFamily: F.mono, fontSize: 10, color: T.accent, marginTop: 2 }}>
          {noteTexte_(film)}<TagMot_ film={film} />
        </p>
      </div>
      {expiryBadge}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN BIBLIOTHÈQUE — une par Type, avec tri                         */
/* ------------------------------------------------------------------ */
const SORTS = [
  { id: "az", label: "A → Z" },
  { id: "za", label: "Z → A" },
  { id: "note_desc", label: "Note ↓" },
  { id: "note_asc", label: "Note ↑" },
];

// Bibliothèque (Film/Série/Documentaire/... OU VOD/Indispo/Bientôt
// disponible/Abonnement complémentaire depuis la Phase D, 19/09/2026)
// est démonté/remonté à chaque navigation vers une fiche puis retour --
// même mécanisme que Explorer et Accueil : position de scroll + tri
// mémorisés par bibliothèque en dehors du composant pour survivre à
// l'aller-retour.
let bibliothequeState_ = {}; // { [type|statut]: { scrollTop, sort } }

function BibliothequeScreen({ films, type, statut, onOpen, onBack, onMenu }) {
  // NOUVEAU (19/09/2026) -- Phase D (Étape 5) : un seul composant pour
  // les deux genres de bibliothèque (par Catégorie ou par Statut) --
  // filtre sur l'un OU l'autre, jamais les deux à la fois (voir les 2
  // sections distinctes du menu, MenuDrawer plus bas). "cle" identifie
  // la bibliothèque pour la mémorisation scroll/tri, peu importe
  // laquelle des deux dimensions elle représente.
  const cle = type || statut;
  const remembered = bibliothequeState_[cle] || {};
  const [sort, setSortState] = useState(remembered.sort || "az");
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = remembered.scrollTop || 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  const handleScroll = () => {
    if (scrollRef.current) {
      bibliothequeState_[cle] = { ...(bibliothequeState_[cle] || {}), scrollTop: scrollRef.current.scrollTop };
    }
  };
  const changeSort = (s) => {
    setSortState(s);
    bibliothequeState_[cle] = { ...(bibliothequeState_[cle] || {}), sort: s };
  };

  const list = useMemo(() => {
    const arr = films.filter((f) => {
      if (isArchived(f)) return false;
      if (type) return f.type === type;
      if (statut) return (f.statutAcces || "Inclus") === statut;
      return false;
    });
    if (sort === "az") arr.sort((a, b) => (a.titre || "").localeCompare(b.titre || ""));
    if (sort === "za") arr.sort((a, b) => (b.titre || "").localeCompare(a.titre || ""));
    if (sort === "note_desc") arr.sort((a, b) => (parseRating(b.noteLetterboxd) ?? -1) - (parseRating(a.noteLetterboxd) ?? -1));
    if (sort === "note_asc") arr.sort((a, b) => (parseRating(a.noteLetterboxd) ?? 99) - (parseRating(b.noteLetterboxd) ?? 99));
    return arr;
  }, [films, type, statut, sort]);

  return (
    <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title={(type || statut || "").toUpperCase()} onBack={onBack} onMenu={onMenu} />
      <div className="flex gap-1.5 mb-4">
        {SORTS.map((s) => {
          const active = sort === s.id;
          return (
            <button key={s.id} onClick={() => changeSort(s.id)} className="flex-1 rounded-lg py-2"
              style={{ background: active ? T.accentSoft : T.surface, border: `1px solid ${active ? T.accent + "55" : T.line}` }}>
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: active ? T.accent : T.mutedDim, letterSpacing: 0.3 }}>{s.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mb-3" style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>{list.length} FICHE{list.length > 1 ? "S" : ""}</p>
      <div className="flex flex-col gap-2">
        {list.map((f) => <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films} />)}
        {list.length === 0 && <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Aucune fiche pour l'instant.</p>}
      </div>
    </div>
  );
}

const MOIS_LABELS = ["JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE"];
const JOURS_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

/* ------------------------------------------------------------------ */
/* ECRAN ALERTES — calendrier mensuel, disparaît bientôt (manuel) / sortie théorique (auto) */
/* ------------------------------------------------------------------ */
// 05/11/2026 -- date de fin utilisée par l'écran Alertes (liste "Bientôt"
// et calendrier) : Ben ne saisit plus de date à la main, les contrôles
// remplissent la date auto. On prend la manuelle si elle existe encore
// et n'est pas passée, sinon l'automatique (si elle n'est pas passée).
function dateFinAlerte_(film) {
  const m = parseDateFR(film.dateManuelle);
  if (m && daysUntil(m) >= 0) return film.dateManuelle;
  const a = parseDateFR(film.dateAuto);
  if (a && daysUntil(a) >= 0 && !departAutoAtteint_(film, a)) return film.dateAuto;
  return "";
}
// 31/12/2026 -- compteur J-x de la liste Alertes : même règle que partout ailleurs (heure de départ
// tôt = dernière séance la veille). La date affichée / le calendrier restent le vrai jour de départ.
function joursFinAlerte_(film, raw, date) {
  if (raw && raw === film.dateAuto && raw !== film.dateManuelle) return joursAutoAvecHeure_(film, date);
  return daysUntil(date);
}

// 05/11/2026 -- un film "Bientôt disponible" arrive (J+x, bleu), il ne
// part pas (J-x, rouge/orange) : même logique que la fiche détaillée.
function signeAlerte_(film) {
  return film.statutAcces === "Bientôt disponible" ? "J+" : "J-";
}
function couleurAlerte_(film, days) {
  return film.statutAcces === "Bientôt disponible" ? ARRIVEE_COULEUR_V1 : urgencyColor_(days);
}

function AlertesListe({ films, field, onOpen }) {
  const groups = useMemo(() => {
    const list = films
      .map((f) => {
        const raw = dateFinAlerte_(f);
        const date = parseDateFR(raw);
        const days = joursFinAlerte_(f, raw, date);
        return { f, days, date, raw };
      })
      .filter((x) => x.days != null && x.days >= 0)
      .sort((a, b) => a.date - b.date || heureDepartMin_(a.f) - heureDepartMin_(b.f));

    const m = [];
    list.forEach((item) => {
      const last = m[m.length - 1];
      if (last && last.label === item.raw) last.items.push(item);
      else m.push({ label: item.raw, items: [item] });
    });
    return m;
  }, [films, field]);

  // Minitel : rangées façon page vidéotex — blocs de couleur pleins,
  // curseur clignotant sur la ligne la plus urgente.

  // Salle Privée : programme de soirée élégant, filet doré, typographie
  // raffinée — esprit affichage de salle de projection.
  if (CURRENT_THEME === "salle") {
    const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, _label: g.label }))).sort((a, b) => a.days - b.days);
    if (flat.length === 0) {
      return <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>;
    }
    return (
      <div className="flex flex-col">
        {flat.map(({ f, days, _label }, i) => {
          const showHeader = i === 0 || flat[i - 1]._label !== _label;
          return (
            <div key={f.id} className="contents">
              {showHeader && <p className="mt-4 mb-1" style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: T.mutedDim, textTransform: "uppercase" }}>{_label}</p>}
              <button onClick={() => onOpen(f)} className="w-full flex items-center gap-3 text-left py-3"
                style={{ borderBottom: i < flat.length - 1 ? `1px solid ${T.line}` : "none" }}>
                <span className="flex items-center justify-center flex-shrink-0" style={{ width: 34, height: 34, borderRadius: "50%", border: `1px solid ${couleurAlerte_(f, days) || T.accent}` }}>
                  <span style={{ fontFamily: F.mono, fontSize: 10, color: couleurAlerte_(f, days) || T.accent, fontWeight: 600 }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontFamily: F.serif, fontSize: 14, color: T.cream, fontStyle: "italic" }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 1 }}>{f.plateforme}{f.duree ? ` · ${f.duree}` : ""}</p>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // Jardin d'Hiver : cartes organiques, arrondis très généreux, esprit
  // galet — pas de ligne dure, tout en douceur.

  // Le Projectionniste : bande de pellicule verticale perforée, même
  // langage visuel que le rail "Ça part bientôt" de l'Accueil.

  // Studio Pop Brutal : cartes sticker pivotées, ombre dure.
  if (CURRENT_THEME === "popbrutal") {
    const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, _label: g.label }))).sort((a, b) => a.days - b.days);
    if (flat.length === 0) {
      return <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>;
    }
    return (
      <div className="flex flex-col gap-3">
        {flat.map(({ f, days, _label }, i) => {
          const rot = i % 2 === 0 ? -1 : 1;
          const showHeader = i === 0 || flat[i - 1]._label !== _label;
          return (
            <div key={f.id} className="contents">
              {showHeader && <p className="mt-4 mb-1" style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: T.mutedDim, textTransform: "uppercase" }}>{_label}</p>}
              <button onClick={() => onOpen(f)} className="w-full flex items-center gap-3 text-left p-2.5"
                style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, boxShadow: T.shadow, transform: `rotate(${rot}deg)` }}>
                <div className="relative flex-shrink-0"><Poster film={f} className="flex-shrink-0" style={{ width: 40, height: 56, border: `2px solid ${T.line}` }} /><TagPastille_ film={f} petit /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 11, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: "'Archivo', sans-serif", fontSize: 8, color: T.muted, marginTop: 1, fontWeight: 700 }}>{f.plateforme}{f.duree ? ` · ${f.duree}` : ""}</p>
                </div>
                <span className="flex-shrink-0 px-2 py-1" style={{ background: couleurAlerte_(f, days) || T.accent, color: "#fff", fontFamily: F.marquee, fontSize: 11 }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // Table lumineuse : liste sur fond noir façon visionneuse, filet rouge.

  // Affiche de festival : cartes ticket, ombre dure, bordure noire.
  if (CURRENT_THEME === "affiche") {
    const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, _label: g.label }))).sort((a, b) => a.days - b.days);
    if (flat.length === 0) {
      return <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>;
    }
    return (
      <div className="flex flex-col gap-3">
        {flat.map(({ f, days, _label }, i) => {
          const showHeader = i === 0 || flat[i - 1]._label !== _label;
          return (
            <div key={f.id} className="contents">
              {showHeader && <p className="mt-4 mb-1" style={{ fontFamily: F.marquee, fontSize: 12, letterSpacing: 0.5, color: T.cream }}>{_label}</p>}
              <button onClick={() => onOpen(f)} className="w-full flex items-center gap-3 text-left p-2.5"
                style={{ background: T.surface, border: `2px solid ${T.cream}`, boxShadow: T.shadow }}>
                <div className="relative flex-shrink-0"><Poster film={f} className="flex-shrink-0" style={{ width: 42, height: 58, objectFit: "cover" }} /><TagPastille_ film={f} petit /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 11, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8, color: T.mutedDim, marginTop: 2 }}>{f.plateforme}{f.duree ? ` · ${f.duree}` : ""}</p>
                </div>
                <span className="flex-shrink-0 px-2 py-1" style={{ background: couleurAlerte_(f, days) ? `${couleurAlerte_(f, days)}22` : T.accentSoft, fontFamily: F.marquee, fontSize: 10, color: couleurAlerte_(f, days) || T.cream, borderRadius: 999, border: `1px solid ${T.cream}` }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // Letterboxd : liste sombre, note en étoiles vertes.
  if (CURRENT_THEME === "letterboxd") {
    const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, _label: g.label }))).sort((a, b) => a.days - b.days);
    if (flat.length === 0) {
      return <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>;
    }
    return (
      <div className="flex flex-col gap-2.5">
        {flat.map(({ f, days, _label }, i) => {
          const rating = parseRating(f.noteLetterboxd);
          const showHeader = i === 0 || flat[i - 1]._label !== _label;
          return (
            <div key={f.id} className="contents">
              {showHeader && <p className="mt-4 mb-1" style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.2, color: T.mutedDim, textTransform: "uppercase" }}>{_label}</p>}
              <button onClick={() => onOpen(f)} className="w-full flex items-center gap-3 text-left p-2" style={{ background: T.surface, borderRadius: T.radiusSm }}>
                <div className="relative flex-shrink-0"><Poster film={f} className="flex-shrink-0" style={{ width: 40, height: 56, borderRadius: 4 }} /><TagPastille_ film={f} petit /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 12.5, color: T.cream }}>{f.titre}</p>
                  {(noteAffichable_(f) || tagInfo_(f)) && <p className="flex items-center gap-1.5" style={{ color: T.accent, fontSize: 9, marginTop: 2, fontFamily: F.mono, fontWeight: 700 }}>{noteAffichable_(f) && <NoteInline film={f} />}<TagMot_ film={f} /></p>}
                </div>
                <span style={{ fontFamily: F.mono, fontSize: 10, color: couleurAlerte_(f, days) || T.alert, fontWeight: 700, flexShrink: 0 }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // Guichet Nocturne : liste feutrée, halo chaud sur l'échéance.

  // Vidéoclub 88 : cartes néon, esprit rayonnage de location.

  // Film Noir : liste en filets, badge rouge sang.

  // Pellicule Vintage : liste sépia, filets dorés.

  // Salle IMAX : cartes techniques, halo bleu.

  // Pop Art / Ça Cartoon : cadres colorés flashy en rotation, texte sobre.
  if (CURRENT_THEME === "cacartoon") {
    const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, _label: g.label }))).sort((a, b) => a.days - b.days);
    if (flat.length === 0) {
      return <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>;
    }
    const frameColors = [T.accent, T.accentSecondary, T.gold, T.accentTertiary];
    return (
      <div className="flex flex-col gap-3">
        {flat.map(({ f, days, _label }, i) => {
          const urg = couleurAlerte_(f, days);
          const frameColor = urg || frameColors[i % frameColors.length];
          const showHeader = i === 0 || flat[i - 1]._label !== _label;
          return (
            <div key={f.id} className="contents">
              {showHeader && <p className="mt-4 mb-1" style={{ fontFamily: F.marquee, fontSize: 12, letterSpacing: 0.5, color: T.cream }}>{_label}</p>}
              <button onClick={() => onOpen(f)} className="w-full flex items-center gap-3 text-left p-2" style={{ background: T.surface, border: `${T.borderWidth}px solid ${frameColor}`, borderRadius: T.radius }}>
                <div className="relative flex-shrink-0"><Poster film={f} className="flex-shrink-0" style={{ width: 42, height: 58, objectFit: "cover" }} /><TagPastille_ film={f} petit /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate" style={{ fontFamily: F.marquee, fontSize: 12.5, color: T.cream }}>{f.titre}</p>
                  <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.muted, marginTop: 1 }}>{f.plateforme}{f.duree ? ` · ${f.duree}` : ""}</p>
                </div>
                <span className="flex-shrink-0 px-2 py-1" style={{ background: frameColor, color: (urg || CURRENT_THEME === "cacartoon") ? "#fff" : "#000", fontFamily: F.mono, fontSize: 10, fontWeight: 700, borderRadius: CURRENT_THEME === "cacartoon" ? 999 : 2 }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // Bulle BD : liste en cases avec ombre dure décalée, éclat onomatopée
  // pour l'échéance — même esprit que l'Accueil, pas de rail générique.

  // Kanso Héritage / Kanso Neo : ligne temporelle verticale (pastilles J-X
  // reliées), au lieu de la liste groupée par date classique — bien plus
  // proche de la maquette validée pour ces deux thèmes.

  return (
    <>
      {groups.map((g) => (
        <div key={g.label} className="mb-4">
          <p className="mb-2" style={{ fontFamily: F.marquee, fontSize: 17, color: T.cream, letterSpacing: 0.5 }}>{g.label}</p>
          <div className="flex flex-col gap-2">
            {g.items.map(({ f, days }) => (
              <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
                right={<div className="flex items-center pr-3"><span className="rounded-full px-2.5 py-1" style={{ background: couleurAlerte_(f, days) ? `${couleurAlerte_(f, days)}22` : T.accentSoft }}>
                  <span style={{ fontFamily: F.mono, fontSize: 10, color: couleurAlerte_(f, days) || T.accent, fontWeight: 700 }}><Jx_ signe={signeAlerte_(f)} days={days} /></span>
                </span></div>} />
            ))}
          </div>
        </div>
      ))}
      {groups.length === 0 && <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir pour l'instant.</p>}
    </>
  );
}

function AlertesCalendrier({ films, onOpen }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(null);

  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), 1);
  const year = base.getFullYear();
  const month = base.getMonth() + monthOffset;
  const cells = useMemo(() => buildMonthGrid(year, month), [year, month]);

  // Le calendrier utilise la date de fin effective (manuelle sinon auto)
  const alertsByDay = useMemo(() => {
    const map = {};
    films.forEach((f) => {
      const date = parseDateFR(dateFinAlerte_(f));
      if (!date) return;
      if (date.getFullYear() !== year || date.getMonth() !== month) return;
      const days = daysUntil(date);
      if (days == null || days < 0) return;
      const d = date.getDate();
      (map[d] = map[d] || []).push(f);
    });
    Object.keys(map).forEach((d) => map[d].sort((a, b) => heureDepartMin_(a) - heureDepartMin_(b)));
    return map;
  }, [films, year, month]);

  const sortedDays = Object.keys(alertsByDay).map(Number).sort((a, b) => a - b);

  useEffect(() => {
    if (sortedDays.length === 0) { setSelectedDay(null); return; }
    if (monthOffset === 0) {
      const todayD = now.getDate();
      setSelectedDay(sortedDays.find((d) => d >= todayD) ?? sortedDays[0]);
    } else {
      setSelectedDay(sortedDays[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthOffset, year, month, films]);

  const dayItems = selectedDay != null ? (alertsByDay[selectedDay] || []) : [];
  const today = monthOffset === 0 ? now.getDate() : null;

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setMonthOffset((m) => m - 1)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.surface }}>
          <ChevronLeft size={13} color={T.muted} />
        </button>
        <span style={{ fontFamily: F.marquee, fontSize: 18, color: T.accent, letterSpacing: 1 }}>{MOIS_LABELS[month]} {year}</span>
        <button onClick={() => setMonthOffset((m) => m + 1)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.surface }}>
          <ChevronRight size={13} color={T.muted} />
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1.5">
        {JOURS_LABELS.map((j, i) => (
          <span key={i} className="text-center" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim }}>{j}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1.5 mb-5">
        {cells.map((d, i) => {
          if (d == null) return <div key={i} />;
          const hasAlert = !!alertsByDay[d];
          const isSelected = d === selectedDay;
          const isToday = d === today;
          return (
            <button key={i} onClick={() => hasAlert && setSelectedDay(d)} className="flex flex-col items-center justify-center mx-auto" style={{ width: 36, height: 36 }}>
              <div className="flex items-center justify-center rounded-full" style={{
                width: 30, height: 30,
                background: isSelected ? T.accent : "transparent",
                border: isToday && !isSelected ? `1px solid ${T.accent}` : "none",
              }}>
                <span style={{ fontFamily: F.serif, fontSize: 13, fontWeight: hasAlert ? 700 : 400, color: isSelected ? T.bg : hasAlert ? T.cream : T.mutedDim }}>{d}</span>
              </div>
              <div style={{ width: 4, height: 4, borderRadius: "50%", background: hasAlert ? T.accent : "transparent", marginTop: 2 }} />
            </button>
          );
        })}
      </div>

      {selectedDay != null && (
        <div className="flex items-center gap-2 mb-2.5">
          <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>{selectedDay} {MOIS_LABELS[month]}</span>
          <div style={{ flex: 1, height: 1, background: T.line }} />
        </div>
      )}
      <div className="flex flex-col gap-2">
        {dayItems.map((f) => (
          <button key={f.id} onClick={() => onOpen(f)} className="flex items-center gap-3 text-left pr-3 py-2 overflow-hidden" style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.line}`, borderRadius: T.radiusSm, boxShadow: T.shadow }}>
            <div className="relative flex-shrink-0"><Poster film={f} className="flex-shrink-0" style={{ width: 34, height: 48, objectFit: "cover" }} /><TagPastille_ film={f} petit /></div>
            <span className="flex-1 min-w-0">
              <span className="block truncate" style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>{f.titre}</span>
              <span className="block" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, letterSpacing: 0.3 }}>{(f.plateforme || "").toUpperCase()}</span>
            </span>
          </button>
        ))}
        {selectedDay == null && (
          <p className="text-center mt-6" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Rien à venir ce mois-ci.</p>
        )}
      </div>
    </>
  );
}

// Alertes ("Ça part bientôt" / "Théorique" / "Calendrier") — même souci que
// Bibliothèque : remonté à chaque retour depuis une fiche, donc scroll
// mémorisé par onglet en dehors du composant.
let alertesScrollState_ = {}; // { [tab]: scrollTop }

// NOUVEAU (31/12/2026) -- impression de la liste Alertes. Edge/Chrome n'impriment pas une sélection
// dans une appli à écran défilant (seule la vue affichée sortait) : on fabrique donc une page
// d'impression dédiée (tableau simple, noir sur blanc, sans menus), limitée à la période choisie.
// Le CSS @media print (index.css) masque l'appli et n'affiche que ce bloc.
function lignesImpressionAlertes_(films, limite) {
  const lignes = [];
  films.forEach((f) => {
    const raw = dateFinAlerte_(f);
    const date = parseDateFR(raw);
    if (!date) return;
    const days = joursFinAlerte_(f, raw, date);
    if (days == null || days < 0) return;
    if (limite && date > limite) return;
    const heure = raw === f.dateAuto && raw !== f.dateManuelle && f.heureAuto ? String(f.heureAuto) : "";
    lignes.push({ f, date, raw, days, heure });
  });
  return lignes.sort((a, b) => a.date - b.date || heureDepartMin_(a.f) - heureDepartMin_(b.f));
}

function ImpressionAlertes_({ films, limite, libellePeriode, onDone }) {
  const lignes = useMemo(() => lignesImpressionAlertes_(films, limite), [films, limite]);
  useEffect(() => {
    const fin = () => onDone();
    window.addEventListener("afterprint", fin);
    // On attend que les petites affiches soient chargées (4 s maximum) avant d'ouvrir l'impression.
    let annule = false;
    const imgs = Array.from(document.querySelectorAll("#impression-alertes img"));
    const attente = Promise.all(imgs.map((im) => (im.complete ? null : new Promise((r) => { im.onload = r; im.onerror = r; }))));
    Promise.race([attente, new Promise((r) => setTimeout(r, 4000))]).then(() => { if (!annule) window.print(); });
    return () => { annule = true; window.removeEventListener("afterprint", fin); };
  }, []);
  const th = { textAlign: "left", borderBottom: "2px solid #000", padding: "4px 6px", fontSize: 11 };
  const td = { borderBottom: "1px solid #bbb", padding: "4px 6px", fontSize: 12, verticalAlign: "top" };
  return createPortal(
    <div id="impression-alertes">
      <h1 style={{ fontSize: 18, margin: "0 0 2px" }}>CinéMaison — Alertes</h1>
      <p style={{ fontSize: 12, margin: "0 0 10px" }}>{libellePeriode} · imprimé le {new Date().toLocaleDateString("fr-FR")} · {lignes.length} film{lignes.length > 1 ? "s" : ""}</p>
      {lignes.length === 0 ? <p>Rien à imprimer pour cette période.</p> : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={th}>Date</th><th style={th}>Heure</th><th style={th}>Titre</th><th style={th}>Plateforme</th><th style={th}>Durée</th><th style={th}>Note</th><th style={th}></th></tr></thead>
          <tbody>
            {lignes.map(({ f, raw, days, heure }, i) => {
              const nouvelleDate = i === 0 || lignes[i - 1].raw !== raw;
              const arrivee = f.statutAcces === "Bientôt disponible";
              return (
                <tr key={f.id} style={{ breakInside: "avoid" }}>
                  <td style={{ ...td, fontWeight: nouvelleDate ? 700 : 400, whiteSpace: "nowrap" }}>{nouvelleDate ? raw : ""}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{heure}</td>
                  <td style={td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {f.affiche ? <img src={f.affiche} alt="" style={{ width: 28, height: 42, objectFit: "cover", flexShrink: 0 }} /> : <span style={{ width: 28, height: 42, flexShrink: 0, border: "1px solid #ccc" }} />}
                      <span>{f.titre}{f.annee ? ` (${f.annee})` : ""}</span>
                    </div>
                  </td>
                  <td style={td}>{f.plateforme}{arrivee ? " · arrive" : ""}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{f.duree || ""}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{noteAffichable_(f) ? noteTexte_(f) : ""}</td>
                  <td style={{ ...td, whiteSpace: "nowrap", textAlign: "right" }}>{arrivee ? "J+" : "J-"}{days}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>,
    document.body
  );
}

// Choix de la période puis impression (bouton de l'onglet « Bientôt »).
function BoutonImprimerAlertes_({ films }) {
  const [ouvert, setOuvert] = useState(false);
  const [jusquau, setJusquau] = useState("");
  const [lancer, setLancer] = useState(null); // { limite, libelle }
  const lancerAvecJours = (n) => {
    const l = new Date(); l.setHours(0, 0, 0, 0); l.setDate(l.getDate() + n);
    setLancer({ limite: l, libelle: `Départs et arrivées des ${n} prochains jours` });
  };
  const lancerTout = () => setLancer({ limite: null, libelle: "Toutes les alertes" });
  const lancerDate = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(jusquau);
    if (!m) return;
    setLancer({ limite: new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])), libelle: `Jusqu'au ${m[3]}/${m[2]}/${m[1]}` });
  };
  const bouton = { fontFamily: F.mono, fontSize: 11, color: T.cream, background: T.surface, border: `1px solid ${T.line}`, borderRadius: 8, padding: "8px 12px" };
  return (
    <div className="mb-4">
      <button onClick={() => setOuvert((o) => !o)} style={{ ...bouton, color: T.accent, borderColor: `${T.accent}55` }}>IMPRIMER…</button>
      {ouvert && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl p-3" style={{ background: T.surfaceRaised, border: `1px solid ${T.line}` }}>
          <button onClick={() => lancerAvecJours(7)} style={bouton}>7 jours</button>
          <button onClick={() => lancerAvecJours(14)} style={bouton}>14 jours</button>
          <button onClick={() => lancerAvecJours(30)} style={bouton}>30 jours</button>
          <button onClick={lancerTout} style={bouton}>Tout</button>
          <span style={{ fontFamily: F.mono, fontSize: 11, color: T.muted }}>ou jusqu'au</span>
          <input type="date" value={jusquau} onChange={(e) => setJusquau(e.target.value)} style={{ ...bouton, fontSize: 16 }} />
          <button onClick={lancerDate} disabled={!jusquau} style={{ ...bouton, opacity: jusquau ? 1 : 0.4 }}>Imprimer</button>
        </div>
      )}
      {lancer && <ImpressionAlertes_ films={films} limite={lancer.limite} libellePeriode={lancer.libelle} onDone={() => setLancer(null)} />}
    </div>
  );
}

function AlertesScreen({ films, mode: initialMode, onOpen, onBack, onMenu }) {
  const [tab, setTab] = useState(initialMode === "calendrier" ? "calendrier" : "manuel"); // "manuel" (= Bientôt) | "calendrier"
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = alertesScrollState_[tab] || 0;
  }, [tab]);
  const handleScroll = () => {
    if (scrollRef.current) alertesScrollState_[tab] = scrollRef.current.scrollTop;
  };

  const TABS = [
    { id: "manuel", label: "BIENTÔT", icon: Clock },
    { id: "calendrier", label: "CALENDRIER", icon: CalendarDays },
  ];

  return (
    <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="ALERTES" onBack={onBack} onMenu={onMenu} />
      <div className="flex gap-1.5 mb-5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className="flex-1 flex flex-col items-center gap-1 rounded-lg py-2"
              style={{ background: active ? T.accentSoft : T.surface, border: `1px solid ${active ? T.accent + "55" : T.line}` }}>
              <Icon size={13} color={active ? T.accent : T.muted} />
              <span style={{ fontFamily: F.mono, fontSize: 8, color: active ? T.accent : T.mutedDim, letterSpacing: 0.3 }}>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "manuel" && <BoutonImprimerAlertes_ films={films} />}
      {tab === "manuel" && <AlertesListe films={films} field="dateManuelle" onOpen={onOpen} />}
      {tab === "calendrier" && <AlertesCalendrier films={films} onOpen={onOpen} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN EXPLORER                                                       */
/* ------------------------------------------------------------------ */
// MODIFIÉ (19/09/2026) -- Phase D (Étape 5) du chantier "Séparer
// Catégorie et Statut dans Type" : deux listes distinctes au lieu
// d'une seule mélangeant les deux notions. CATEGORIES_LIST pour Type,
// STATUTS_LIST pour StatutAcces (nouveau champ, voir get-films.js/
// update-film.js).
const CATEGORIES_LIST = ["Film", "Série", "Documentaire", "Spectacle"];
const STATUTS_LIST = ["Inclus", "VOD", "Indispo", "Bientôt disponible", "Abonnement complémentaire"];
// Ancien nom gardé en alias le temps de la transition -- TYPES_LIST ne
// désignait déjà QUE les catégories dans la plupart des usages
// existants (Bibliothèques, comptage), jamais vraiment les 3 statuts
// avec toute leur richesse (Bientôt disponible/Abonnement complémentaire
// manquaient déjà à l'appel).
const TYPES_LIST = CATEGORIES_LIST;

/**
 * Badge visuel sur la fiche détaillée -- affiché selon StatutAcces
 * (Phase D, 19/09/2026 -- lisait Type avant la séparation Catégorie/
 * Statut). T (thème actif) passé en paramètre car couleur() est
 * évalué au moment du rendu, pas à la définition de cet objet.
 */
const EXPLOSION_CLIP_PATH_V1 =
  "polygon(50% 0%,61% 18%,80% 8%,79% 29%,100% 35%,86% 50%,100% 65%,79% 71%,80% 92%,61% 82%,50% 100%,39% 82%,20% 92%,21% 71%,0% 65%,14% 50%,0% 35%,21% 29%,20% 8%,39% 18%)";

const STATUT_DISPO_BADGE_V1 = {
  // MODIFIÉ (24/09/2026) -- nouvelles formes validées par Ben (tableau
  // "actuellement / nouvelle version") : anneau barré pour Indispo,
  // croix pour Abo, anneau simple pour Bientôt, nuage pour VOD. Voir
  // BadgeExplosion plus bas pour le détail de chaque forme.
  "Indispo": { label: "INDISPO", couleur: () => "#6B7280", forme: "anneauBarre" },
  // MODIFIÉ (24/09/2026) -- VOD passe du violet au vert (#92D050),
  // demandé par Ben.
  // 05/11/2026 -- VOD passe du vert au violet clair (#C084FC), le vert
  // étant réservé aux arrivées (J+x / Bientôt), choisi par Ben.
  "VOD": { label: "VOD", couleur: () => "#C084FC", forme: "nuage" },
  "Bientôt disponible": { label: "BIENTÔT", couleur: () => ARRIVEE_COULEUR_V1, forme: "anneau" },
  // MODIFIÉ (24/09/2026) -- libellé "ABO" -> "ABO ++", demandé par Ben.
  // 05/11/2026 -- ABO ++ passe du doré au turquoise : le doré se confondait
  // avec l'orange de J-6 à J-15 (choix de Ben).
  "Abonnement complémentaire": { label: "ABO ++", couleur: () => "#1FC8C8", forme: "croix" },
};

/**
 * Noir ou blanc selon la luminosité de la couleur de fond (V2,
 * 09/09/2026) -- calculé à chaque rendu à partir de la couleur RÉELLE
 * du badge, pas du thème lui-même, pour rester lisible même si un
 * futur thème a un accent très clair ou très foncé.
 */
function texteLisibleSur_(hex) {
  const c = String(hex || "").replace("#", "");
  if (c.length !== 6) return "#fff";
  const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#14100C" : "#fff";
}

/**
 * Badges de statut (refonte V3, 24/09/2026) -- une forme dédiée par
 * statut plutôt qu'un même éclat générique réutilisé partout, sur
 * demande de Ben (tableau "actuellement / nouvelle version" validé
 * le 24/09/2026, y compris la correction du couplage couleur/forme
 * inversé entre Abo et Bientôt sur son premier jet). Composant
 * partagé, un seul endroit à maintenir, couvre tous les thèmes
 * automatiquement (contrairement à l'accueil).
 */
function BadgeExplosion({ type, size = 52 }) {
  const info = STATUT_DISPO_BADGE_V1[type];
  if (!info) return null;
  const couleur = info.couleur(T);
  const texte = texteLisibleSur_(couleur);
  const taillePolice = info.label.length > 6 ? size * 0.15 : size * 0.19;

  // Indispo -- anneau avec une barre pleine traversant le centre
  // (façon panneau "interdit"), le libellé écrit sur cette barre.
  // Épaisseur d'anneau (15) alignée sur celle de "Bientôt" ci-dessous
  // -- même famille de forme, même épaisseur, pour rester cohérent.
  // dominantBaseline volontairement évité (support inégal sur les
  // anciennes versions de Safari/WebKit, pertinent en PWA iOS) --
  // décalage vertical calculé à la place (repère standard : centre +
  // taille de police × 0.35).
  if (info.forme === "anneauBarre") {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
        <circle cx="50" cy="50" r="42" fill="none" stroke={couleur} strokeWidth="15" />
        <rect x="6" y="42.5" width="88" height="15" fill={couleur} />
        <text x="50" y="54.5" textAnchor="middle" fill={texte} fontSize="13" fontWeight="900" fontFamily={F.mono} letterSpacing="0.3">{info.label}</text>
      </svg>
    );
  }

  // Bientôt disponible -- anneau simple, libellé au centre (fond clair
  // pour rester lisible -- pas de fond sombre, signalé par Ben).
  if (info.forme === "anneau") {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
        <circle cx="50" cy="50" r="42" fill={T.cream} stroke={couleur} strokeWidth="15" />
        <text x="50" y="54.5" textAnchor="middle" fill={couleur} fontSize="13" fontWeight="900" fontFamily={F.mono} letterSpacing="0.3">{info.label}</text>
      </svg>
    );
  }

  // Abonnement complémentaire -- croix pleine (parfaitement symétrique
  // autour du centre), libellé au centre.
  if (info.forme === "croix") {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
        <path d="M36 4 H64 V36 H96 V64 H64 V96 H36 V64 H4 V36 H36 Z" fill={couleur} />
        <text x="50" y="54" textAnchor="middle" fill={texte} fontSize="12.5" fontWeight="900" fontFamily={F.mono} letterSpacing="0.2">{info.label}</text>
      </svg>
    );
  }

  // VOD -- nuage plein (3 bosses parfaitement symétriques + base
  // arrondie), libellé remonté dans le corps du nuage.
  if (info.forme === "nuage") {
    return (
      <svg width={size} height={size} viewBox="0 0 100 76" style={{ flexShrink: 0 }}>
        <circle cx="27" cy="43" r="19" fill={couleur} />
        <circle cx="50" cy="25" r="24" fill={couleur} />
        <circle cx="73" cy="43" r="19" fill={couleur} />
        <rect x="19" y="41" width="62" height="26" rx="13" fill={couleur} />
        <text x="50" y="48" textAnchor="middle" fill={texte} fontSize="14" fontWeight="900" fontFamily={F.mono}>{info.label}</text>
      </svg>
    );
  }

  // Repli (ancienne forme éclat) -- gardé au cas où un statut futur
  // n'aurait pas encore de forme dédiée assignée ci-dessus.
  return (
    <div style={{
      width: size, height: size, background: couleur, clipPath: EXPLOSION_CLIP_PATH_V1,
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    }}>
      <span style={{ color: texte, fontSize: taillePolice, fontWeight: 900, letterSpacing: 0.2, textAlign: "center", lineHeight: 1 }}>
        {info.label}
      </span>
    </div>
  );
}

/**
 * Badge "tampon" (V2, 09/09/2026) -- jours restants avant départ, double
 * contour légèrement incliné façon cachet. Remplace l'ancienne pastille
 * pleine. Composant partagé, même principe que BadgeExplosion.
 */
function BadgeTampon({ days, couleur }) {
  if (days == null) return null;
  return (
    <div style={{ border: `2px solid ${couleur}`, borderRadius: 6, padding: 2, transform: "rotate(-6deg)", display: "inline-block", flexShrink: 0 }}>
      <div style={{ border: `1px solid ${couleur}`, borderRadius: 3, padding: "4px 9px" }}>
        <span style={{ color: couleur, fontFamily: F.mono, fontSize: 12, fontWeight: 800, letterSpacing: 0.5 }}><Jx_ signe="J-" days={days} /></span>
      </div>
    </div>
  );
}

const PLATFORMS_LIST = ["Canal+", "Netflix", "Prime Video", "Disney+", "Paramount+", "Shadowz"];
const DUREE_BUCKETS = [
  { id: "court", label: "Court", hint: "-60min", min: 0, max: 59 },
  { id: "standard", label: "Standard", hint: "60-110", min: 60, max: 110 },
  { id: "long", label: "Long", hint: "110-149", min: 111, max: 149 },
  { id: "tres_long", label: "Très long", hint: "+150", min: 150, max: 9999 },
];
function parseDureeMinutes(d) {
  if (!d) return null;
  const s = String(d).trim();
  // Format "1h48" / "2h" — heures (+ minutes optionnelles)
  const hm = s.match(/(\d+)\s*h\s*(\d+)?/i);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2] || 0);
  // Format "23min" / "18 min" — courts-métrages sans heure, ignorés avant
  // ce correctif (donc invisibles dans tous les filtres de durée).
  const m = s.match(/(\d+)\s*min/i);
  if (m) return Number(m[1]);
  return null;
}

// MODIFIÉ (29/10/2026) -- deux options facultatives :
//  - multi : plusieurs pastilles cochables à la fois (value = tableau) ;
//  - counts : fonction (option) -> nombre de fiches obtenues si on choisit
//    cette pastille ; une pastille à 0 est affichée grisée (jamais bloquée).
function PillGroup({ label, options, value, onChange, renderLabel, multi, counts }) {
  const sel = multi ? (Array.isArray(value) ? value : []) : null;
  return (
    <div className="mb-5">
      <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>{label.toUpperCase()}</p>
      <div className="flex gap-2 flex-wrap">
        {["Tous", ...options].map((opt) => {
          const key = typeof opt === "object" ? opt.id : opt;
          // Les options peuvent être des chaînes (Type, Plateforme) ou des
          // objets {id, label, ...} (Durée) — la comparaison doit gérer les
          // deux cas, sinon la sélection ne s'affiche jamais en couleur
          // pour les groupes à options-objets.
          const active = opt === "Tous"
            ? (multi ? sel.length === 0 : !value)
            : multi ? sel.includes(key) : (typeof opt === "object" ? opt.id === value : opt === value);
          const n = counts && opt !== "Tous" ? counts(opt) : undefined;
          const vide = n === 0 && !active;
          const clic = () => {
            if (multi) {
              if (opt === "Tous") onChange([]);
              else onChange(sel.includes(key) ? sel.filter((x) => x !== key) : [...sel, key]);
            } else onChange(opt === "Tous" ? null : opt);
          };
          return (
            <button key={key} onClick={clic} className="rounded-full px-3.5 py-2"
              style={{ fontFamily: F.serif, fontSize: 12.5, background: active ? T.accentSoft : T.surface, color: active ? T.accent : T.muted, border: `1px solid ${active ? T.accent + "55" : T.line}`, opacity: vide ? 0.4 : 1 }}>
              {renderLabel ? renderLabel(opt) : opt}
              {n != null && <span style={{ fontFamily: F.mono, fontSize: 9.5, marginLeft: 5, opacity: 0.75 }}>{n}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const GENRE_EMOJI = {
  Action: "💥", Animation: "🎨", Aventure: "🧭", Comédie: "😂", Crime: "🔪", Drame: "🎭",
  Fantastique: "🧙", Guerre: "🎖️", Horreur: "👻", Musique: "🎵", Mystère: "🕵️",
  Romance: "❤️", "Science-Fiction": "🛸", Thriller: "🔪", Western: "🤠",
  Documentaire: "🎥", Histoire: "📜", Familial: "👨‍👩‍👧", Téléfilm: "📺",
};
function genreEmoji(g) { return GENRE_EMOJI[g] || "🎞️"; }

function GenreField({ genreCounts, selected, onChange, compterGenre }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = genreCounts.filter(([g]) => g.toLowerCase().includes(search.toLowerCase()));
  const toggle = (g) => onChange(selected.includes(g) ? selected.filter((x) => x !== g) : [...selected, g]);

  return (
    <div className="mb-5">
      <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>GENRE</p>
      <button onClick={() => setOpen(true)} className="w-full rounded-xl px-4 py-3 flex items-center justify-between text-left" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
        <span style={{ fontFamily: F.serif, fontSize: 13.5, color: selected.length ? T.cream : T.mutedDim }}>
          {selected.length === 0 ? "Voir tous les genres…" : `${selected.length} genre${selected.length > 1 ? "s" : ""} sélectionné${selected.length > 1 ? "s" : ""} · voir tous…`}
        </span>
      </button>
      {/* Pastilles rapides : les genres les plus fréquents + ceux déjà choisis, */}
      {/* avec le nombre de fiches (les autres filtres restant en place).       */}
      <div className="flex gap-2 flex-wrap mt-2">
        {[...new Set([...selected, ...genreCounts.slice(0, 8).map(([g]) => g)])].map((g) => {
          const actif = selected.includes(g);
          const n = compterGenre ? compterGenre(g) : null;
          return (
            <button key={g} onClick={() => toggle(g)} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2"
              style={{ background: actif ? T.accentSoft : T.surface, border: `1px solid ${actif ? T.accent + "66" : T.line}` }}>
              <span style={{ fontFamily: F.serif, fontSize: 12.5, color: actif ? T.accent : T.cream, fontWeight: actif ? 700 : 400 }}>{g}</span>
              {n != null && <span style={{ fontFamily: F.mono, fontSize: 9.5, color: actif ? T.accent : T.mutedDim }}>{n}</span>}
            </button>
          );
        })}
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" style={{ background: "rgba(10,8,6,0.75)" }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col rounded-t-2xl" style={{ background: T.bg, border: `1px solid ${T.line}`, borderBottom: "none", maxHeight: "82%" }}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>GENRE</span>
              <button onClick={() => setOpen(false)}><X size={18} color={T.muted} /></button>
            </div>
            <div className="px-5 pb-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un genre…"
                className="w-full rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }} />
            </div>
            <div className="overflow-y-auto pull-scroll px-5" style={{ flex: 1 }}>
              {filtered.map(([g, count]) => {
                const active = selected.includes(g);
                return (
                  <button key={g} onClick={() => toggle(g)} className="w-full flex items-center justify-between py-3" style={{ borderBottom: `1px solid ${T.line}` }}>
                    <span className="flex items-center gap-2.5">
                      <div className="flex items-center justify-center flex-shrink-0 rounded-full" style={{ width: 26, height: 26, border: `1.5px dashed ${T.accent}88`, transform: "rotate(-8deg)" }}>
                        <span style={{ fontSize: 12, transform: "rotate(8deg)" }}>{genreEmoji(g)}</span>
                      </div>
                      <span style={{ fontFamily: F.serif, fontSize: 14, color: T.cream }}>{g}</span>
                      <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim }}>({count})</span>
                    </span>
                    <div className="rounded flex items-center justify-center flex-shrink-0" style={{ width: 20, height: 20, border: `1.5px solid ${active ? T.accent : T.line}`, background: active ? T.accent : "transparent" }}>
                      {active && <Check size={13} color={T.bg} />}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-end px-5 py-4" style={{ borderTop: `1px solid ${T.line}`, paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
              <button onClick={() => setOpen(false)} className="rounded-full px-5 py-2" style={{ background: T.accent, fontFamily: F.mono, fontSize: 11, color: T.bg, fontWeight: 700, letterSpacing: 0.5 }}>TERMINÉ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// MODIFIÉ (28/10/2026) -- Explorer refondu : les filtres vivent dans un
// panneau qui monte du bas (bouton "Filtres"), les filtres actifs sont
// rappelés en pastilles effaçables, et la liste peut être triée. Nouveau
// filtre "Part dans…" (7/15/30 jours) : repose sur la date de départ déjà
// connue de l'appli (computeExpiryDays), uniquement pour les fiches
// "Inclus" -- les statuts VOD / Abo ++ / Bientôt n'ont pas de départ à
// compter (même règle que les pastilles J-x des cartes).
// NOUVEAU (29/10/2026) -- vignette d'affiche pour la vue "grille" d'Explorer :
// affiche, titre, et un petit repère en coin (statut VOD/Abo/Bientôt/Indispo,
// ou J-x quand le départ est proche), comme sur les cartes de la liste.
function GrilleAffiche({ film, onOpen }) {
  const jours = !isArchived(film) ? computeExpiryDays(film) : null;
  const statut = STATUT_DISPO_BADGE_V1[film.statutAcces];
  let coin = null;
  if (statut) coin = { texte: statut.label, couleur: statut.couleur(T) };
  else if (jours != null && jours >= 0 && jours <= 30) coin = { texte: `J-${jours}`, couleur: urgencyColor_(jours) || T.accent };
  return (
    <button onClick={() => onOpen(film)} className="text-left min-w-0">
      <div className="relative">
        <Poster film={film} className="w-full" style={{ aspectRatio: "2 / 3", height: "auto" }} />
        <TagPastille_ film={film} />
        {coin && (
          <span className="absolute rounded-full px-1.5 py-0.5" style={{ top: 4, right: 4, background: coin.couleur, fontFamily: F.mono, fontSize: 8.5, fontWeight: 800, color: texteLisibleSur_(coin.couleur), letterSpacing: 0.3 }}>{coin.texte}</span>
        )}
      </div>
      <p className="truncate mt-1" style={{ fontFamily: F.serif, fontSize: 11.5, color: T.cream }}>{film.titre}</p>
      <p className="truncate" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim }}>{film.annee}{film.plateforme ? ` · ${film.plateforme}` : ""}</p>
    </button>
  );
}

const DEPART_OPTIONS = [
  { id: 7, label: "7 jours" },
  { id: 15, label: "15 jours" },
  { id: 30, label: "30 jours" },
];
const EXPLORER_SORTS = [
  { id: "depart", label: "Part bientôt" },
  { id: "note", label: "Mieux noté" },
  { id: "recent", label: "Plus récent" },
  { id: "court", label: "Durée : plus court" },
  { id: "long", label: "Durée : plus long" },
  { id: "az", label: "A → Z" },
];
const EXPLORER_QUI_ = ["Romy", "Benoit", "À deux", "En famille"];
const EXPLORER_FILTRES_VIDES_ = { type: null, statut: null, plateformes: [], duree: null, depart: null, qui: null, personne: null, decennie: null, langue: null, genresSel: [], noteMin: 0, noteMax: 5 };
const EXPLORER_LANGUES_ = ["VF", "VOST", "VO"];

// NOUVEAU (29/10/2026) -- règle de filtrage unique d'Explorer, utilisée
// à la fois pour la liste ET pour les petits nombres affichés sur les
// pastilles (on rejoue la règle avec "et si je choisissais celle-ci ?").
// F = { type, statut, plateformes[], duree, depart, qui, personneNorm,
//       decennie, langue, genresSel[], noteMin, noteMax }.
function decennieDe_(f) {
  const y = parseInt(f.annee, 10);
  return y ? Math.floor(y / 10) * 10 : null;
}
function langueContient_(f, l) {
  return String(f.langue || "").toUpperCase().split(/[^A-Z]+/).filter(Boolean).includes(l);
}
function passeFiltres_(f, F) {
  if (isArchived(f)) return false;
  if (F.type && f.type !== F.type) return false;
  // "Inclus" == pas de valeur écrite (fiche jamais retouchée depuis
  // la migration Phase C, voir get-films.js) -- traité comme
  // équivalent ici, pas juste une chaîne vide qui ne matcherait rien.
  if (F.statut && (f.statutAcces || "Inclus") !== F.statut) return false;
  if (F.plateformes.length && !F.plateformes.some((p) => (f.plateforme || "").toUpperCase() === p.toUpperCase())) return false;
  if (F.genresSel.length) {
    const fGenres = (f.genre || "").split(",").map((g) => g.trim());
    if (!fGenres.some((g) => F.genresSel.includes(g))) return false;
  }
  if (F.duree) {
    const b = DUREE_BUCKETS.find((d) => d.id === F.duree);
    if (b) {
      const mins = parseDureeMinutes(f.duree);
      if (mins == null || mins < b.min || mins > b.max) return false;
    }
  }
  if (F.noteMin > 0 && (parseRating(f.noteLetterboxd) ?? -1) < F.noteMin) return false;
  if (F.noteMax < 5 && (parseRating(f.noteLetterboxd) ?? 99) > F.noteMax) return false;
  if (F.qui && !tagMatches(f, F.qui)) return false;
  if (F.personneNorm && !personneMatch_(f, F.personneNorm)) return false;
  if (F.decennie != null && decennieDe_(f) !== F.decennie) return false;
  if (F.langue && !langueContient_(f, F.langue)) return false;
  if (F.depart) {
    if ((f.statutAcces || "Inclus") !== "Inclus") return false;
    const d = computeExpiryDays(f);
    if (d == null || d < 0 || d > F.depart) return false;
  }
  return true;
}

// Affichage liste / grille d'affiches, retenu sur le téléphone.
const EXPLORER_AFFICHAGE_CLE_ = "cinemaison_explorer_affichage";
function explorerAffichageLire_() {
  try { return localStorage.getItem(EXPLORER_AFFICHAGE_CLE_) === "grille" ? "grille" : "liste"; } catch { return "liste"; }
}

// NOUVEAU (29/10/2026) -- "Mes recherches" : combinaisons de filtres
// enregistrées sur le téléphone (localStorage, par appareil). Toujours
// protégé par try/catch : si le stockage est indisponible, l'écran marche
// quand même, sans recherches enregistrées.
const EXPLORER_VUES_CLE_ = "cinemaison_explorer_vues";
function explorerVuesLire_() {
  try { return vuesNettoyer(localStorage.getItem(EXPLORER_VUES_CLE_)); } catch { return []; }
}
function explorerVuesEcrire_(vues) {
  try { localStorage.setItem(EXPLORER_VUES_CLE_, JSON.stringify(vues)); } catch {}
}

// Dernières réponses données dans "Ce soir" (gardées tant que l'appli reste ouverte).
let ceSoirState_ = { qui: null, maxMin: null, type: "Film" };

const CE_SOIR_DUREES_ = [
  { id: 90, label: "Moins de 1h30" },
  { id: 120, label: "Moins de 2h" },
  { id: 150, label: "Moins de 2h30" },
];

/**
 * Mode "Ce soir" : on dit avec qui et combien de temps, l'appli propose UN
 * film regardable maintenant (statut Inclus, pas archivé). Les films qui
 * partent bientôt ont plus de chances d'être proposés (poids 3 dans les
 * 14 jours, 2 dans les 30 jours). "Un autre" ne repropose pas le même film.
 */
function CeSoirSheet({ films, onOpen, onClose }) {
  const [qui, setQui] = useState(ceSoirState_.qui);
  const [maxMin, setMaxMin] = useState(ceSoirState_.maxMin);
  const [type, setType] = useState(ceSoirState_.type);
  const [propose, setPropose] = useState(null);
  const [dejaVus, setDejaVus] = useState([]);

  useEffect(() => { ceSoirState_ = { qui, maxMin, type }; }, [qui, maxMin, type]);

  const candidats = useMemo(() => films.filter((f) => {
    if (isArchived(f)) return false;
    if ((f.statutAcces || "Inclus") !== "Inclus") return false;
    if (type && f.type !== type) return false;
    if (qui && !tagMatches(f, qui)) return false;
    if (maxMin) {
      const m = parseDureeMinutes(f.duree);
      if (m == null || m > maxMin) return false;
    }
    return true;
  }), [films, qui, maxMin, type]);

  // Dès qu'un critère change, l'ancienne proposition n'a plus de sens.
  useEffect(() => { setPropose(null); setDejaVus([]); }, [qui, maxMin, type]);

  const tirer = () => {
    const f = tirerPondere(candidats, (x) => poidsCeSoir(computeExpiryDays(x)), (x) => x.id, dejaVus);
    setPropose(f);
    if (f) setDejaVus((prev) => (prev.includes(f.id) ? prev : [...prev, f.id]));
  };

  const jours = propose ? computeExpiryDays(propose) : null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end" style={{ background: "rgba(10,8,6,0.75)" }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex flex-col rounded-t-2xl" style={{ background: T.bg, border: `1px solid ${T.line}`, borderBottom: "none", maxHeight: "92%" }}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>CE SOIR</span>
          <button onClick={onClose} aria-label="Fermer"><X size={18} color={T.muted} /></button>
        </div>
        <div className="overflow-y-auto pull-scroll px-5" style={{ flex: 1 }}>
          <p className="mb-3" style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>
            {candidats.length} POSSIBILITÉ{candidats.length > 1 ? "S" : ""}
          </p>

          {propose && (
            <button onClick={() => onOpen(propose)} className="flex text-left overflow-hidden w-full mb-4" style={{ background: T.surface, border: `${T.borderWidth}px solid ${T.accent}`, borderRadius: T.radius, boxShadow: T.shadow }}>
              <Poster film={propose} className="w-24 h-36 flex-shrink-0" />
              <div className="flex-1 min-w-0 p-3 flex flex-col justify-center">
                <p style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 17, color: T.cream }}>{propose.titre}</p>
                <p style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.4, marginTop: 2 }}>
                  {propose.annee} · {(propose.plateforme || "").toUpperCase()}{propose.duree ? ` · ${propose.duree}` : ""}
                </p>
                <p style={{ fontFamily: F.mono, fontSize: 10, color: T.accent, marginTop: 4 }}>
                  {noteTexte_(propose)}
                </p>
                {jours != null && jours >= 0 && jours <= 30 && (
                  <p style={{ fontFamily: F.mono, fontSize: 10, color: urgencyColor_(jours) || T.accentSecondary, marginTop: 4 }}>
                    {jours === 0 ? "PART AUJOURD'HUI" : `PART DANS ${jours} JOUR${jours > 1 ? "S" : ""}`}
                  </p>
                )}
              </div>
            </button>
          )}
          {candidats.length === 0 && (
            <p className="text-center mb-4" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>
              Rien ne correspond. Élargis la durée ou choisis « Peu importe ».
            </p>
          )}
          <PillGroup label="Avec qui ?" options={EXPLORER_QUI_} value={qui} onChange={setQui}
            renderLabel={(opt) => (opt === "Tous" ? "Peu importe" : opt)} />
          <PillGroup label="Combien de temps ?" options={CE_SOIR_DUREES_} value={maxMin} onChange={(v) => setMaxMin(v === null ? null : v.id)}
            renderLabel={(opt) => (opt === "Tous" ? "Peu importe" : opt.label)} />
          <PillGroup label="Quoi ?" options={["Film", "Série", "Documentaire", "Spectacle"]} value={type} onChange={setType}
            renderLabel={(opt) => (opt === "Tous" ? "Tout" : opt)} />

        </div>
        <div className="px-5 py-4" style={{ borderTop: `1px solid ${T.line}`, paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
          <button onClick={tirer} disabled={candidats.length === 0} className="w-full rounded-full px-5 py-3 flex items-center justify-center gap-2"
            style={{ background: T.accent, opacity: candidats.length ? 1 : 0.4 }}>
            <Shuffle size={15} color={T.bg} />
            <span style={{ fontFamily: F.mono, fontSize: 11, color: T.bg, fontWeight: 700, letterSpacing: 0.5 }}>{propose ? "UN AUTRE" : "SURPRENDS-MOI"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// État des filtres Explorer — persiste en mémoire tant que l'appli reste
// ouverte (pas localStorage, se réinitialise à la fermeture). ExplorerScreen
// est démonté puis remonté à chaque navigation (ouvrir une fiche, revenir
// en arrière), ce qui effacerait ses useState internes sans ce filet.
// MODIFIÉ (29/10/2026) -- à l'ouverture de l'appli, Explorer démarre sur le
// statut « Inclus » (demandé par Ben) ; « Tous » dans le panneau, la croix de la
// pastille ou « Tout effacer » l'enlèvent. Le choix est ensuite retenu tant que
// l'appli reste ouverte. (Arrivée depuis la filmographie d'une personne :
// tous les statuts, voir ExplorerScreen.)
let explorerFiltersState_ = { ...EXPLORER_FILTRES_VIDES_, statut: "Inclus", sort: "depart" };
// Position de défilement mémorisée en dehors de React, pour la restaurer
// au retour d'une fiche ouverte depuis Explorer (au lieu de remonter en
// haut de la liste à chaque fois).
let explorerScrollTop_ = 0;

function ExplorerScreen({ films, initialGenre, initialPerson, onOpen, onBack, onMenu }) {
  // Arrivée depuis la filmographie d'une personne : on repart de filtres
  // vides (sinon d'anciens filtres masqueraient ses films), seul le tri est gardé.
  const base = initialPerson ? { ...EXPLORER_FILTRES_VIDES_, sort: explorerFiltersState_.sort } : explorerFiltersState_;
  const [type, setType] = useState(base.type);
  // Filtre Statut séparé du filtre Catégorie (Phase D, 19/09/2026).
  const [statut, setStatut] = useState(base.statut);
  const [plateformes, setPlateformes] = useState(base.plateformes || []);
  const [duree, setDuree] = useState(base.duree);
  const [depart, setDepart] = useState(base.depart ?? null);
  const [qui, setQui] = useState(base.qui ?? null);
  const [decennie, setDecennie] = useState(base.decennie ?? null);
  const [langue, setLangue] = useState(base.langue ?? null);
  const [affichage, setAffichageState] = useState(explorerAffichageLire_);
  const setAffichage = (v) => { setAffichageState(v); try { localStorage.setItem(EXPLORER_AFFICHAGE_CLE_, v); } catch {} };
  const [personne, setPersonne] = useState(initialPerson || base.personne || null);
  const [sort, setSort] = useState(base.sort || "depart");
  const [genresSel, setGenresSel] = useState(
    base.genresSel.length > 0 ? base.genresSel : (initialGenre ? [initialGenre] : [])
  );
  const [noteMin, setNoteMin] = useState(base.noteMin);
  const [noteMax, setNoteMax] = useState(base.noteMax ?? 5);
  const [panelOpen, setPanelOpen] = useState(false);
  const [ceSoirOpen, setCeSoirOpen] = useState(false);
  const [vues, setVues] = useState(explorerVuesLire_);
  const [nomVue, setNomVue] = useState(null); // null = champ de nom fermé
  const scrollRef = useRef(null);

  // Recopie à chaque changement, pour que le prochain montage reparte d'ici.
  useEffect(() => {
    explorerFiltersState_ = { type, statut, plateformes, duree, depart, qui, personne, decennie, langue, sort, genresSel, noteMin, noteMax };
  }, [type, statut, plateformes, duree, depart, qui, personne, decennie, langue, sort, genresSel, noteMin, noteMax]);

  // Restaure la position de défilement au montage (retour depuis une
  // fiche), et la mémorise en continu pendant le défilement.
  useEffect(() => {
    if (initialPerson) explorerScrollTop_ = 0;
    if (scrollRef.current) scrollRef.current.scrollTop = explorerScrollTop_;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleScroll = () => {
    if (scrollRef.current) explorerScrollTop_ = scrollRef.current.scrollTop;
  };

  const genreCounts = useMemo(() => {
    const m = {};
    films.forEach((f) => (f.genre || "").split(",").map((g) => g.trim()).filter(Boolean).forEach((g) => { m[g] = (m[g] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [films]);

  const personneNorm = personne ? normalizeSearch(personne) : null;
  const dureeBucket = DUREE_BUCKETS.find((d) => d.id === duree);

  // Ensemble des filtres actifs, au format attendu par passeFiltres_.
  const F = { type, statut, plateformes, duree, depart, qui, personneNorm, decennie, langue, genresSel, noteMin, noteMax };
  // Petit nombre affiché sur chaque pastille : combien de fiches on aurait
  // en choisissant cette pastille (les autres filtres restant en place).
  const compter = (groupe, valeur) => films.filter((f) => passeFiltres_(f, { ...F, [groupe]: valeur })).length;

  // Décennies réellement présentes dans la bibliothèque (récentes d'abord).
  const decennies = useMemo(() => {
    const set = new Set();
    films.forEach((f) => { const d = decennieDe_(f); if (d != null) set.add(d); });
    return [...set].sort((a, b) => b - a);
  }, [films]);

  const results = useMemo(() => {
    const arr = films.filter((f) => passeFiltres_(f, F));
    const parTitre = (a, b) => (a.titre || "").localeCompare(b.titre || "", "fr");
    // Sans date / sans note / sans durée : toujours en fin de liste.
    const joursDepart = (f) => {
      if ((f.statutAcces || "Inclus") !== "Inclus") return Infinity;
      const d = computeExpiryDays(f);
      return d == null || d < 0 ? Infinity : d;
    };
    if (sort === "depart") arr.sort((a, b) => (joursDepart(a) - joursDepart(b)) || (heureDepartMin_(a) - heureDepartMin_(b)) || parTitre(a, b));
    else if (sort === "note") arr.sort((a, b) => ((parseRating(b.noteLetterboxd) ?? -1) - (parseRating(a.noteLetterboxd) ?? -1)) || parTitre(a, b));
    else if (sort === "recent") arr.sort((a, b) => ((Number(b.annee) || 0) - (Number(a.annee) || 0)) || parTitre(a, b));
    else if (sort === "court") arr.sort((a, b) => ((parseDureeMinutes(a.duree) ?? 99999) - (parseDureeMinutes(b.duree) ?? 99999)) || parTitre(a, b));
    else if (sort === "long") arr.sort((a, b) => ((parseDureeMinutes(b.duree) ?? -1) - (parseDureeMinutes(a.duree) ?? -1)) || parTitre(a, b));
    else arr.sort(parTitre);
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [films, type, statut, plateformes, genresSel, duree, noteMin, noteMax, depart, qui, personneNorm, decennie, langue, sort]);

  // Rappel des filtres actifs, sous forme de pastilles qu'on peut retirer une à une.
  const actifs = [];
  if (type) actifs.push({ key: "type", label: type, clear: () => setType(null) });
  if (statut) actifs.push({ key: "statut", label: statut, clear: () => setStatut(null) });
  plateformes.forEach((pf) => actifs.push({ key: "pf_" + pf, label: pf, clear: () => setPlateformes(plateformes.filter((x) => x !== pf)) }));
  if (decennie != null) actifs.push({ key: "decennie", label: `Années ${decennie}`, clear: () => setDecennie(null) });
  if (langue) actifs.push({ key: "langue", label: langue, clear: () => setLangue(null) });
  genresSel.forEach((g) => actifs.push({ key: "genre_" + g, label: g, clear: () => setGenresSel(genresSel.filter((x) => x !== g)) }));
  if (dureeBucket) actifs.push({ key: "duree", label: `${dureeBucket.label} (${dureeBucket.hint})`, clear: () => setDuree(null) });
  if (depart) actifs.push({ key: "depart", label: `Part dans ${depart} j`, clear: () => setDepart(null) });
  if (qui) actifs.push({ key: "qui", label: `Pour : ${qui}`, clear: () => setQui(null) });
  if (personne) actifs.push({ key: "personne", label: personne, clear: () => setPersonne(null) });
  if (noteMin > 0) actifs.push({ key: "noteMin", label: `★ ≥ ${noteMin.toFixed(1)}`, clear: () => setNoteMin(0) });
  if (noteMax < 5) actifs.push({ key: "noteMax", label: `★ ≤ ${noteMax.toFixed(1)}`, clear: () => setNoteMax(5) });

  const toutEffacer = () => {
    setType(null); setStatut(null); setPlateformes([]); setDuree(null); setDepart(null);
    setQui(null); setPersonne(null); setDecennie(null); setLangue(null); setGenresSel([]); setNoteMin(0); setNoteMax(5);
  };

  // "Mes recherches" : applique une combinaison enregistrée (tout ce qui
  // manque dans l'enregistrement revient à sa valeur par défaut).
  const appliquerVue = (v) => {
    const f = { ...EXPLORER_FILTRES_VIDES_, ...(v.filtres || {}) };
    // Anciennes recherches enregistrées : une seule plateforme (texte).
    setType(f.type); setStatut(f.statut); setPlateformes(Array.isArray(v.filtres && v.filtres.plateformes) ? v.filtres.plateformes : (v.filtres && v.filtres.plateforme ? [v.filtres.plateforme] : [])); setDuree(f.duree);
    setDepart(f.depart); setQui(f.qui); setPersonne(f.personne); setDecennie(f.decennie ?? null); setLangue(f.langue ?? null);
    setGenresSel(Array.isArray(f.genresSel) ? f.genresSel : []);
    setNoteMin(Number(f.noteMin) || 0); setNoteMax(f.noteMax == null ? 5 : Number(f.noteMax));
    if (v.filtres && v.filtres.sort) setSort(v.filtres.sort);
  };
  const enregistrerVue = () => {
    const nom = (nomVue || "").trim();
    if (!nom) return;
    const suivantes = vuesAjouter(vues, nom, { type, statut, plateformes, duree, depart, qui, personne, decennie, langue, genresSel, noteMin, noteMax, sort });
    setVues(suivantes);
    explorerVuesEcrire_(suivantes);
    setNomVue(null);
  };
  const supprimerVue = (nom) => {
    const suivantes = vues.filter((v) => v.nom !== nom);
    setVues(suivantes);
    explorerVuesEcrire_(suivantes);
  };

  return (
    <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="EXPLORER" onBack={onBack} onMenu={onMenu} />

      {/* Mode "Ce soir" : un film proposé selon avec qui / combien de temps */}
      <button onClick={() => setCeSoirOpen(true)} className="w-full flex items-center justify-center gap-2 rounded-xl py-3 mb-3"
        style={{ background: T.accentSoft, border: `1px solid ${T.accent}55` }}>
        <Moon size={16} color={T.accent} />
        <span style={{ fontFamily: F.mono, fontSize: 11.5, fontWeight: 700, letterSpacing: 0.8, color: T.accent }}>CE SOIR · SURPRENDS-MOI</span>
      </button>
      {vues.length > 0 && (
        <div className="mb-3">
          <p className="mb-1.5" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>MES RECHERCHES</p>
          <div className="flex gap-2 overflow-x-auto pull-scroll">
            {vues.map((v) => (
              <button key={v.nom} onClick={() => appliquerVue(v)} className="rounded-full px-3.5 py-2 flex-shrink-0"
                style={{ fontFamily: F.serif, fontSize: 12.5, background: T.surface, color: T.cream, border: `1px solid ${T.line}`, whiteSpace: "nowrap" }}>
                {v.nom}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Barre collante : reste visible pendant qu'on fait défiler les résultats */}
      <div className="-mx-5 px-5 pb-3" style={{ position: "sticky", top: 0, zIndex: 20, background: T.bg, paddingTop: 4 }}>
        <div className="flex items-center gap-2">
          <button onClick={() => setPanelOpen(true)} className="flex items-center gap-2 rounded-full px-4 py-2.5 flex-shrink-0"
            style={{ background: actifs.length ? T.accentSoft : T.surface, border: `1px solid ${actifs.length ? T.accent + "55" : T.line}` }}>
            <SlidersHorizontal size={15} color={actifs.length ? T.accent : T.muted} />
            <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: actifs.length ? T.accent : T.muted }}>
              FILTRES{actifs.length ? ` (${actifs.length})` : ""}
            </span>
          </button>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier par"
            className="flex-1 min-w-0 rounded-full px-3 py-2.5 outline-none"
            style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }}>
            {EXPLORER_SORTS.map((s) => <option key={s.id} value={s.id}>{`Trier : ${s.label}`}</option>)}
          </select>
          <button onClick={() => setAffichage(affichage === "grille" ? "liste" : "grille")} className="flex-shrink-0 rounded-full flex items-center justify-center"
            aria-label={affichage === "grille" ? "Afficher en liste" : "Afficher en grille d'affiches"}
            style={{ width: 42, height: 42, background: T.surface, border: `1px solid ${T.line}` }}>
            {affichage === "grille" ? <List size={17} color={T.muted} /> : <LayoutGrid size={17} color={T.muted} />}
          </button>
        </div>
        {actifs.length > 0 && (
          <div className="flex gap-1.5 mt-2 overflow-x-auto pull-scroll items-center" style={{ paddingBottom: 2 }}>
            {actifs.map((a) => (
              <button key={a.key} onClick={a.clear} className="inline-flex items-center gap-1 rounded-full pl-2.5 pr-2 py-1 flex-shrink-0" style={{ background: T.accentSoft }}>
                <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent, whiteSpace: "nowrap" }}>{a.label}</span>
                <X size={11} color={T.accent} />
              </button>
            ))}
            <button onClick={toutEffacer} className="flex-shrink-0 px-2 py-1">
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.muted, letterSpacing: 0.5, whiteSpace: "nowrap", textDecoration: "underline" }}>TOUT EFFACER</span>
            </button>
          </div>
        )}
        <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>{results.length} RÉSULTAT{results.length > 1 ? "S" : ""}</p>
      </div>

      {affichage === "grille" ? (
        <div className="grid grid-cols-3 gap-2.5">
          {results.map((f) => <GrilleAffiche key={f.id} film={f} onOpen={onOpen} />)}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {results.map((f) => <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films} />)}
        </div>
      )}
      {results.length === 0 && <p className="text-center mt-6" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Aucune fiche ne correspond à ces critères.</p>}

      {panelOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end" style={{ background: "rgba(10,8,6,0.75)" }} onClick={() => setPanelOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col rounded-t-2xl" style={{ background: T.bg, border: `1px solid ${T.line}`, borderBottom: "none", maxHeight: "90%" }}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>FILTRES</span>
              <button onClick={() => setPanelOpen(false)} aria-label="Fermer"><X size={18} color={T.muted} /></button>
            </div>
            <div className="overflow-y-auto pull-scroll px-5" style={{ flex: 1 }}>
              <div className="mb-5">
                <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>MES RECHERCHES</p>
                {vues.length > 0 && (
                  <div className="flex gap-2 flex-wrap mb-2">
                    {vues.map((v) => (
                      <span key={v.nom} className="inline-flex items-center rounded-full" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
                        <button onClick={() => appliquerVue(v)} className="pl-3.5 pr-2 py-2" style={{ fontFamily: F.serif, fontSize: 12.5, color: T.cream }}>{v.nom}</button>
                        <button onClick={() => supprimerVue(v.nom)} aria-label={`Supprimer ${v.nom}`} className="pr-3 pl-1 py-2"><X size={12} color={T.mutedDim} /></button>
                      </span>
                    ))}
                  </div>
                )}
                {nomVue === null ? (
                  <button onClick={() => setNomVue("")} disabled={actifs.length === 0} className="rounded-full px-3.5 py-2"
                    style={{ border: `1px dashed ${T.accent}88`, opacity: actifs.length ? 1 : 0.4 }}>
                    <span style={{ fontFamily: F.mono, fontSize: 10.5, color: T.accent, letterSpacing: 0.4 }}>+ ENREGISTRER LES FILTRES ACTUELS</span>
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <input value={nomVue} onChange={(e) => setNomVue(e.target.value)} maxLength={30} autoFocus placeholder="Nom (ex. Soirée à deux)"
                      onKeyDown={(e) => { if (e.key === "Enter") enregistrerVue(); }}
                      className="flex-1 min-w-0 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }} />
                    <button onClick={enregistrerVue} className="rounded-lg px-4" style={{ background: T.accent }}>
                      <span style={{ fontFamily: F.mono, fontSize: 11, color: T.bg, fontWeight: 700 }}>OK</span>
                    </button>
                  </div>
                )}
              </div>
              <PillGroup label="Part dans…" options={DEPART_OPTIONS} value={depart} onChange={(v) => setDepart(v === null ? null : v.id)}
                renderLabel={(opt) => (opt === "Tous" ? "Peu importe" : opt.label)} counts={(o) => compter("depart", o.id)} />
              <PillGroup label="Pour qui" options={EXPLORER_QUI_} value={qui} onChange={setQui} counts={(o) => compter("qui", o)} />
              <PillGroup label="Catégorie" options={CATEGORIES_LIST} value={type} onChange={setType} counts={(o) => compter("type", o)} />
              <PillGroup label="Statut" options={STATUTS_LIST} value={statut} onChange={setStatut} counts={(o) => compter("statut", o)} />
              <GenreField genreCounts={genreCounts} selected={genresSel} onChange={setGenresSel}
                compterGenre={(g) => compter("genresSel", genresSel.includes(g) ? genresSel : [...genresSel, g])} />
              <PillGroup label="Plateformes (plusieurs possibles)" options={PLATFORMS_LIST} value={plateformes} onChange={setPlateformes} multi counts={(o) => compter("plateformes", [o])} />
              <PillGroup label="Années" options={decennies.map((d) => ({ id: d, label: `${d}s` }))} value={decennie} onChange={(v) => setDecennie(v === null ? null : v.id)}
                renderLabel={(opt) => (opt === "Tous" ? "Toutes" : opt.label)} counts={(o) => compter("decennie", o.id)} />
              <PillGroup label="Langue (si connue)" options={EXPLORER_LANGUES_} value={langue} onChange={setLangue} counts={(o) => compter("langue", o)} />
              <PillGroup label="Durée" options={DUREE_BUCKETS} value={duree} onChange={(v) => setDuree(v === null ? null : v.id)}
                renderLabel={(opt) => (opt === "Tous" ? "Toutes" : `${opt.label} (${opt.hint})`)} counts={(o) => compter("duree", o.id)} />
              <div className="mb-5">
                <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>NOTE MINIMUM</p>
                <div className="flex items-center justify-between rounded-xl px-4 py-2.5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
                  <button onClick={() => setNoteMin((v) => Math.max(0, +(v - 0.5).toFixed(1)))} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.surfaceRaised }}><Minus size={14} color={T.muted} /></button>
                  <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>{noteMin === 0 ? "TOUTES" : `★ ${noteMin.toFixed(1)}`}</span>
                  <button onClick={() => setNoteMin((v) => Math.min(5, +(v + 0.5).toFixed(1)))} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.surfaceRaised }}><Plus size={14} color={T.muted} /></button>
                </div>
              </div>
              <div className="mb-5">
                <p className="mb-2" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.2, color: T.accentSecondary }}>NOTE MAXIMUM</p>
                <div className="flex items-center justify-between rounded-xl px-4 py-2.5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
                  <button onClick={() => setNoteMax((v) => Math.max(0, +(v - 0.5).toFixed(1)))} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.surfaceRaised }}><Minus size={14} color={T.muted} /></button>
                  <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.cream, letterSpacing: 0.5 }}>{noteMax >= 5 ? "TOUTES" : `★ ${noteMax.toFixed(1)}`}</span>
                  <button onClick={() => setNoteMax((v) => Math.min(5, +(v + 0.5).toFixed(1)))} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.surfaceRaised }}><Plus size={14} color={T.muted} /></button>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-4" style={{ borderTop: `1px solid ${T.line}`, paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
              <button onClick={toutEffacer} disabled={actifs.length === 0} className="px-2 py-2" style={{ opacity: actifs.length ? 1 : 0.4 }}>
                <span style={{ fontFamily: F.mono, fontSize: 11, color: T.muted, letterSpacing: 0.5, textDecoration: "underline" }}>EFFACER</span>
              </button>
              <button onClick={() => setPanelOpen(false)} className="flex-1 rounded-full px-5 py-2.5" style={{ background: T.accent, fontFamily: F.mono, fontSize: 11, color: T.bg, fontWeight: 700, letterSpacing: 0.5 }}>
                {`VOIR ${results.length} RÉSULTAT${results.length > 1 ? "S" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}
      {ceSoirOpen && <CeSoirSheet films={films} onOpen={onOpen} onClose={() => setCeSoirOpen(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN GENRES — grille, raccourci vers Explorer                      */
/* ------------------------------------------------------------------ */
function GenresScreen({ films, onNavigate, onBack, onMenu }) {
  const genreCounts = useMemo(() => {
    const m = {};
    films.forEach((f) => (f.genre || "").split(",").map((g) => g.trim()).filter(Boolean).forEach((g) => { m[g] = (m[g] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [films]);

  return (
    <div className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="GENRES" onBack={onBack} onMenu={onMenu} />
      <div className="grid grid-cols-2 gap-2.5">
        {genreCounts.map(([g, count]) => (
          <button key={g} onClick={() => onNavigate({ name: "explorer", params: { initialGenre: g } })}
            className="flex items-center gap-2.5 rounded-xl p-3" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
            <div className="flex items-center justify-center flex-shrink-0 rounded-full" style={{ width: 34, height: 34, border: `1.5px dashed ${T.accent}88`, transform: "rotate(-8deg)" }}>
              <span style={{ fontSize: 15, transform: "rotate(8deg)" }}>{genreEmoji(g)}</span>
            </div>
            <span>
              <p style={{ fontFamily: F.serif, fontSize: 13, fontWeight: 600, color: T.cream, lineHeight: 1.2 }}>{g}</p>
              <p style={{ fontFamily: F.mono, fontSize: 9, color: T.accentSecondary }}>{count} FICHES</p>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN AJOUTER — visuel complet, PAS ENCORE branché à /api/add-film   */
/* ------------------------------------------------------------------ */
// MODIFIÉ (19/09/2026) -- Phase D (Étape 5) : ne propose plus que les 4
// catégories (le "ticket" = quelle sorte de contenu, jamais un statut
// de disponibilité -- c'était le même mélange que l'ancien deviverType_
// de prime.js, ici côté app). Le statut (facultatif, "Inclus" par
// défaut) se choisit maintenant dans le formulaire lui-même, section
// FACULTATIF, voir plus bas.
const AJOUT_TYPES = [
  { id: "Film", label: "Film" }, { id: "Série", label: "Série" }, { id: "Documentaire", label: "Documentaire" },
  { id: "Spectacle", label: "Spectacle" },
];

function AjouterScreen({ onBack, onAdded, onMenu }) {
  const [type, setType] = useState(null);
  const [titre, setTitre] = useState("");
  const [annee, setAnnee] = useState("");
  const [plateforme, setPlateforme] = useState("");
  const [dateManuelle, setDateManuelle] = useState("");
  const [urlLetterboxd, setUrlLetterboxd] = useState("");
  // 28/12/2026 -- demandé par Ben : lien Canal+ de la fiche, facultatif, à l'ajout d'un film Canal+.
  const [lienCanal, setLienCanal] = useState("");
  // NOUVEAU (19/09/2026) -- Phase D (Étape 5). "Inclus" par défaut --
  // la quasi-totalité des ajouts manuels sont des choses qu'on
  // s'apprête à regarder, pas des VOD/Indispo/Bientôt disponible
  // (plutôt le rôle des collecteurs automatiques). Sélecteur facultatif
  // plus bas pour les cas rares où ce n'est pas le cas.
  const [statutAcces, setStatutAcces] = useState("Inclus");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [justAdded, setJustAdded] = useState(null); // titre du film ajouté, pour le toast — null = pas de toast affiché

  // Recherche TMDb en direct (autocomplete) — évite de taper le titre/année
  // à l'aveugle et de devoir attendre le prochain passage du script
  // d'enrichissement pour vérifier qu'on a bien tapé le bon film. Appelle
  // /api/search-tmdb (nouvelle route à ajouter côté Vercel, voir le fichier
  // séparé fourni) ; si la route n'existe pas encore, la recherche échoue
  // silencieusement et l'ajout manuel classique reste disponible.
  const [tmdbResults, setTmdbResults] = useState([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbOpen, setTmdbOpen] = useState(false);
  const [tmdbError, setTmdbError] = useState(null);
  const [titreTouchedByUser, setTitreTouchedByUser] = useState(false);
  // NOUVEAU (26/10/2026) -- titre affiché dans l'appli, distinct du texte
  // tapé pour la recherche TMDb. Cas réel (FILM1393) : le titre de la
  // plateforme ne remontait rien sur TMDb, Ben cherchait donc le nom TMDb
  // et la fiche gardait ce nom. Après le choix d'un résultat, un 2e champ
  // permet de remettre le titre de la plateforme ; l'ID TMDb choisi est
  // envoyé à l'ajout, donc l'enrichissement reste sur le bon film.
  const [titreAffiche, setTitreAffiche] = useState("");
  const [rechercheElargie, setRechercheElargie] = useState(null);
  // NOUVEAU (28/10/2026) -- ajout par lien Letterboxd : on colle un lien de
  // partage (boxd.it/xxxx), le serveur retrouve le film, puis le formulaire se
  // remplit comme si le film avait été choisi dans la liste TMDb (le champ
  // "Titre affiché dans l'appli" reste modifiable). Au moindre doute, rien n'est
  // choisi à ta place : le titre est pré-rempli et la liste de choix s'affiche.
  const [lbStatus, setLbStatus] = useState(null); // null | "loading" | "ok" | "error"
  const [lbMessage, setLbMessage] = useState("");
  useEffect(() => {
    if (!titreTouchedByUser || titre.trim().length < 2) { setTmdbResults([]); setTmdbError(null); return; }
    const controller = new AbortController();
    const t = setTimeout(async () => {
      setTmdbLoading(true);
      setTmdbError(null);
      try {
        const res = await fetch(`/api/search-tmdb?q=${encodeURIComponent(titre.trim())}&type=${encodeURIComponent(type)}`, { signal: controller.signal });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          // On affiche le message renvoyé par la route (ex: clé TMDB_API_KEY
          // manquante côté Vercel) au lieu d'échouer silencieusement — sinon
          // impossible de savoir pourquoi la recherche ne renvoie rien.
          setTmdbError(data.error || `Erreur ${res.status}`);
          setTmdbResults([]);
          return;
        }
        setTmdbResults(Array.isArray(data.results) ? data.results.slice(0, 6) : []);
        setRechercheElargie(data.requeteUtilisee || null);
        setTmdbOpen(true);
      } catch (e) {
        if (e.name !== "AbortError") setTmdbError("Recherche indisponible (connexion ou route /api/search-tmdb manquante)");
      } finally {
        setTmdbLoading(false);
      }
    }, 400);
    return () => { clearTimeout(t); controller.abort(); };
  }, [titre, titreTouchedByUser, type]);

  // ID TMDb retenu au moment du choix — sert à construire un lien
  // Letterboxd fiable via https://letterboxd.com/tmdb/{ID}, la redirection
  // officielle documentée par Letterboxd (letterboxd.com/about/film-data/).
  // Contrairement à l'ancienne estimation de slug à partir du titre, celle-
  // ci s'appuie sur l'ID exact déjà récupéré côté TMDb : fiable à 100%, pas
  // une supposition — donc le pré-remplissage automatique redevient sûr.
  const [tmdbIdPicked, setTmdbIdPicked] = useState(null);
  // 25/11/2026 -- ID TMDb lu dans le lien Letterboxd collé. Contrairement à
  // tmdbIdPicked, il n'est PAS effacé quand on retape le champ « Titre » : avant,
  // retaper le titre faisait oublier le film trouvé, et l'enrichissement prenait
  // un homonyme de la même année (cas « Faceless » / FILM1543).
  const [tmdbIdLb, setTmdbIdLb] = useState(null);
  // NOUVEAU (02/11/2026) -- true quand le film choisi est classé SÉRIE chez TMDb
  // (identifiant de série, à ne pas lire comme un identifiant de film).
  const [tmdbSeriePicked, setTmdbSeriePicked] = useState(false);
  const titreFinal = (tmdbIdPicked && titreAffiche.trim()) ? titreAffiche.trim() : titre.trim();
  const estCanalAjout = (plateforme || "").toUpperCase() === "CANAL+";
  const lienCanalTexte = lienCanal.trim();
  const lienCanalId = estCanalAjout ? extraireCanalContentId_(lienCanalTexte) : "";
  const lienCanalErreur = (estCanalAjout && lienCanalTexte && lienCanalId === null)
    ? "Lien Canal+ non reconnu : colle l'adresse de la page du film (elle contient « /h/12345678_50889 »)."
    : null;
  const canSubmit = titreFinal && (annee.trim() || !anneeObligatoire_(type)) && plateforme && !lienCanalErreur;

  const pickTmdbResult = (r) => {
    setTitre(r.titre);
    setTitreAffiche(r.titre);
    if (r.annee) setAnnee(String(r.annee));
    setTmdbIdPicked(r.tmdbId || null);
    setTmdbSeriePicked(!!r.tmdbSerie);
    if (!urlLetterboxd.trim() && r.tmdbId && !r.tmdbSerie) {
    // Correctif : la redirection letterboxd.com/tmdb/{id} ne fonctionne
    // officiellement QUE pour les films — Letterboxd confirme que les
    // séries ne sont jamais auto-importées ainsi (ajout manuel par leur
    // équipe), et /tmdb/{id}/tv/ ne redirige vers rien de fiable (testé).
    // Pour une série, on ne pré-remplit donc rien : seul le lien "Vérifier
    // sur Letterboxd" (recherche par titre) reste proposé plus bas.
    if (type !== "Série") {
      setUrlLetterboxd(`https://letterboxd.com/tmdb/${r.tmdbId}`);
    }
    }
    setTmdbOpen(false);
    setTitreTouchedByUser(false);
    // NOUVEAU (16/10/2026) -- ferme le clavier : sur iPhone, le champ Titre
    // restait actif après le choix dans la liste et l'écran pouvait ensuite
    // être décalé à gauche/droite (signalé par Ben).
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    setTimeout(() => { try { window.scrollTo(0, 0); } catch (e) {} }, 80);
  };

  // Le résultat s'affiche en haut de l'écran : quand le lien a été collé dans le
  // champ « URL Letterboxd » (tout en bas), on remonte pour qu'il soit visible.
  const remonterEnHaut = () => {
    setTimeout(() => { try { const c = document.querySelector(".pull-scroll"); if (c) c.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {} }, 100);
  };

  const resolveLetterboxdLink = async (text) => {
    remonterEnHaut();
    if (!looksLikeLetterboxdLink(text)) {
      setLbStatus("error");
      setLbMessage("Ce texte ne ressemble pas à un lien Letterboxd (boxd.it/… ou letterboxd.com/film/…).");
      return;
    }
    setLbStatus("loading");
    setLbMessage("");
    let result;
    try {
      result = await apiWrite("/api/add-film", { action: "resoudreLetterboxd", link: text });
    } catch {
      result = { ok: false, error: "Connexion impossible. Réessaie dans un instant." };
    }
    if (!result.ok) {
      setLbStatus("error");
      setLbMessage(result.error);
      return;
    }
    const { tmdbId, title: foundTitle, year: foundYear, letterboxdUrl: foundUrl, source } = result.data;
    setTmdbIdLb(tmdbId && /^\d{1,9}$/.test(String(tmdbId)) ? String(tmdbId) : null);
    remonterEnHaut();
    const noteSource = source === "slug" ? " (Letterboxd n'a pas livré sa page : titre déduit du lien)" : "";
    try {
      let match = null;
      if (tmdbId) {
        const det = await fetch(`/api/search-tmdb?q=${encodeURIComponent("tmdb:" + tmdbId)}&type=${encodeURIComponent(type)}`).then((r) => r.json());
        if (det && Array.isArray(det.results) && det.results[0]) match = det.results[0];
      }
      if (!match && foundTitle) {
        const found = await fetch(`/api/search-tmdb?q=${encodeURIComponent(foundTitle)}&type=${encodeURIComponent(type)}`).then((r) => r.json());
        match = pickBestTmdbMatch(found && found.results, foundTitle, foundYear);
      }
      if (match) {
        pickTmdbResult(match);
        if (foundUrl) setUrlLetterboxd(foundUrl);
        setLbStatus("ok");
        setLbMessage(`✓ Film retrouvé : ${match.titre}${match.annee ? " (" + match.annee + ")" : ""}. Vérifie, choisis la plateforme puis ajoute.${noteSource}`);
        return;
      }
      // Pas de certitude : on pré-remplit la recherche, tu choisis dans la liste.
      if (foundTitle) {
        setTmdbIdPicked(null);
        setTmdbSeriePicked(false);
        setTitreAffiche("");
        setTitre(foundTitle);
        setTitreTouchedByUser(true);
        if (foundYear) setAnnee(String(foundYear));
        if (foundUrl) setUrlLetterboxd(foundUrl);
        setLbStatus("ok");
        setLbMessage(`Film pas identifié avec certitude : choisis le bon dans la liste qui s'affiche sous « Titre ».${noteSource}`);
        return;
      }
      setLbStatus("error");
      setLbMessage("Lien lu, mais le film n'a pas pu être identifié. Saisis le titre à la main.");
    } catch {
      setLbStatus("error");
      setLbMessage("Le lien est valide mais la recherche du film a échoué. Réessaie dans un instant.");
    }
  };

  const pasteLetterboxdLink = async () => {
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      // Presse-papiers non accessible (refus du navigateur, iPhone) : message ci-dessous.
    }
    if (!text) {
      setLbStatus("error");
      setLbMessage("Presse-papiers inaccessible. Colle le lien dans le champ « URL Letterboxd » plus bas : le film sera retrouvé automatiquement.");
      return;
    }
    resolveLetterboxdLink(text);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    const result = await apiWrite("/api/add-film", { titre: titreFinal, tmdbId: tmdbIdPicked || ((type !== "Série" && tmdbIdLb) ? tmdbIdLb : undefined), tmdbSerie: (tmdbIdPicked && tmdbSeriePicked) ? true : undefined, annee: annee.trim(), plateforme, type, statutAcces: statutAcces !== "Inclus" ? statutAcces : undefined, dateManuelle: dateManuelle.trim() || undefined, urlLetterboxd: urlLetterboxd.trim() || undefined, canalContentId: lienCanalId || undefined, urlPlateforme: lienCanalId ? (/^https?:\/\//i.test(lienCanalTexte) ? lienCanalTexte : urlCanalPlusFiche_(lienCanalId, type)) : undefined });
    setSaving(false);
    if (!result.ok) {
      setError(result.error || "Impossible d'ajouter ce film");
      return;
    }
    if (onAdded) onAdded();
    // Toast de confirmation ~2,5s puis retour automatique à l'Accueil —
    // remplace l'ancien écran "TICKET ÉMIS" + bouton manuel, qui obligeait
    // à taper pour revenir. Fonctionne sur tous les thèmes (couleurs T/F
    // génériques, pas de variante par thème nécessaire).
    setJustAdded(titreFinal);
    setTimeout(() => { onBack(); }, 2500);
  };

  if (!type) {
    return (
      <div className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
        <ScreenHeader title="QUEL TICKET ?" onBack={onBack} onMenu={onMenu} />
        <div className="flex flex-col gap-2.5">
          {AJOUT_TYPES.map((t) => (
            <button key={t.id} onClick={() => setType(t.id)} className="rounded-xl px-4 py-4 text-left" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
              <span style={{ fontFamily: F.marquee, fontSize: 18, color: T.cream, letterSpacing: 0.5 }}>{t.label.toUpperCase()}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="NOUVELLE ENTRÉE" onBack={() => setType(null)} onMenu={onMenu} />
      <SectionLabel>IDENTIFICATION</SectionLabel>
      {type !== "Série" && (
        <div className="mb-4">
          <button
            onClick={pasteLetterboxdLink}
            disabled={lbStatus === "loading"}
            className="w-full rounded-lg py-3"
            style={{ border: `1px solid ${T.accent}`, background: "transparent", fontFamily: F.mono, fontSize: 11.5, letterSpacing: 0.8, color: T.accent, opacity: lbStatus === "loading" ? 0.6 : 1 }}>
            {lbStatus === "loading" ? "RECHERCHE DU FILM…" : "📋 COLLER UN LIEN LETTERBOXD"}
          </button>
          {lbMessage && (
            <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 10, lineHeight: 1.5, color: lbStatus === "error" ? T.alert : T.accent }}>{lbMessage}</p>
          )}
        </div>
      )}
      <label className="block mb-4 relative">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary, letterSpacing: 1 }}>TITRE *</span>
        <input
          value={titre}
          onChange={(e) => { setTitre(e.target.value); setTitreTouchedByUser(true); setTmdbIdPicked(null); setTmdbSeriePicked(false); setTitreAffiche(""); }}
          onFocus={() => { if (tmdbResults.length > 0) setTmdbOpen(true); }}
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
          style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }}
        />
        {tmdbLoading && (
          <span className="absolute" style={{ right: 12, top: 38 }}>
            <RefreshCw size={14} color={T.mutedDim} style={{ animation: "spin 0.8s linear infinite" }} />
          </span>
        )}
        {tmdbOpen && tmdbResults.length > 0 && rechercheElargie && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, fontStyle: "italic" }}>Rien sous ce titre exact — résultats pour « {rechercheElargie} ».</p>
        )}
        {tmdbOpen && tmdbResults.length > 0 && (
          <div className="absolute left-0 right-0 z-30 mt-1 rounded-lg overflow-hidden" style={{ background: T.surfaceRaised, border: `1px solid ${T.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}>
            {tmdbResults.map((r, i) => (
              <button key={i} onClick={() => pickTmdbResult(r)} className="w-full flex items-center gap-2.5 px-3 py-2 text-left"
                style={{ borderBottom: i < tmdbResults.length - 1 ? `1px solid ${T.line}` : "none" }}>
                {r.affiche ? (
                  <img src={r.affiche} alt={r.titre} className="flex-shrink-0 rounded" style={{ width: 30, height: 42, objectFit: "cover" }} />
                ) : (
                  <span className="flex-shrink-0 rounded flex items-center justify-center" style={{ width: 30, height: 42, background: T.surface }}>
                    <Film size={12} color={T.mutedDim} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate" style={{ fontFamily: F.serif, fontSize: 13, color: T.cream }}>{r.titre}</span>
                  <span className="block truncate" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim }}>{r.annee || "—"}{r.realisateur ? " · " + r.realisateur : ""}{r.tmdbSerie ? " · classé série chez TMDb" : ""}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {tmdbError && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.alert }}>{tmdbError}</p>
        )}
        {tmdbOpen && !tmdbLoading && !tmdbError && tmdbResults.length === 0 && titre.trim().length >= 2 && (
          <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, fontStyle: "italic" }}>Aucun résultat TMDb pour « {titre.trim()} ».</p>
        )}
      </label>
      {!tmdbIdPicked && (
        <p className="-mt-2 mb-4" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim }}>
          Astuce : si le titre de la plateforme ne donne rien, colle un lien TMDb ou IMDb à la place.
        </p>
      )}
      {tmdbIdPicked && (
        <label className="block mb-4">
          <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary, letterSpacing: 1 }}>TITRE AFFICHÉ DANS L'APPLI</span>
          <input value={titreAffiche} onChange={(e) => setTitreAffiche(e.target.value)} className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
            style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.serif, fontSize: 16, color: T.cream }} />
          <span className="block mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim }}>
            Film TMDb retenu. Tu peux mettre ici le titre exact de la plateforme : les infos du film restent celles de TMDb.
          </span>
        </label>
      )}
      <label className="block mb-4">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary, letterSpacing: 1 }}>{anneeObligatoire_(type) ? "ANNÉE *" : "ANNÉE (facultatif)"}</span>
        <input value={annee} onChange={(e) => setAnnee(e.target.value)} className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
      </label>
      <SectionLabel>OÙ LE REGARDER</SectionLabel>
      <div className="grid grid-cols-2 gap-2 mb-5">
        {PLATFORMS_LIST.map((p) => (
          <button key={p} onClick={() => setPlateforme(p)} className="rounded-lg py-2.5 text-center"
            style={{ fontFamily: F.serif, fontSize: 13, background: plateforme === p ? T.accentSoft : T.surface, color: plateforme === p ? T.accent : T.muted, border: `1px solid ${plateforme === p ? T.accent + "55" : T.line}` }}>
            {p}
          </button>
        ))}
      </div>
      <SectionLabel>FACULTATIF</SectionLabel>
      <label className="block mb-4">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>STATUT</span>
        <div className="flex gap-2 flex-wrap mt-1.5">
          {STATUTS_LIST.map((s) => (
            <button key={s} onClick={() => setStatutAcces(s)} className="rounded-full px-3 py-1.5"
              style={{ background: statutAcces === s ? T.accentSoft : T.surface, border: `1px solid ${statutAcces === s ? T.accent + "66" : T.line}` }}>
              <span style={{ fontFamily: F.mono, fontSize: 10.5, color: statutAcces === s ? T.accent : T.muted }}>{s}</span>
            </button>
          ))}
        </div>
      </label>
      <label className="block mb-5">
        <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>URL LETTERBOXD</span>
        <input value={urlLetterboxd} onChange={(e) => { setUrlLetterboxd(e.target.value); setTmdbIdLb(null); }} placeholder="https://letterboxd.com/film/… ou lien boxd.it"
          onPaste={(e) => {
            // Collage d'un lien de partage Letterboxd : le film est retrouvé tout seul
            // (indispensable sur iPhone, où le bouton du presse-papiers est souvent refusé).
            if (type === "Série") return;
            const pasted = (e.clipboardData && e.clipboardData.getData("text")) || "";
            if (looksLikeLetterboxdLink(pasted)) {
              e.preventDefault();
              setUrlLetterboxd(pasted.trim());
              resolveLetterboxdLink(pasted);
            }
          }}
          className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none" style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
        {/* Redirection officielle Letterboxd basée sur l'ID TMDb (voir      */}
        {/* letterboxd.com/about/film-data/) : letterboxd.com/tmdb/{id}       */}
        {/* renvoie systématiquement vers la bonne fiche — mais UNIQUEMENT    */}
        {/* pour les films (Letterboxd confirme que les séries ne sont pas    */}
        {/* auto-importées ainsi). Repli sur une recherche par titre pour     */}
        {/* les séries, ou si aucun film TMDb n'a été sélectionné. */}
        {(tmdbIdPicked || titre.trim()) && (
          <a
            href={(tmdbIdPicked && type !== "Série")
              ? `https://letterboxd.com/tmdb/${tmdbIdPicked}`
              : `https://letterboxd.com/search/films/${encodeURIComponent(titre.trim())}/`}
            target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 mt-2">
            <ExternalLink size={11} color={T.accentSecondary} />
            <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accentSecondary }}>Vérifier sur Letterboxd</span>
          </a>
        )}
      </label>
      {estCanalAjout && (
        <label className="block mb-5">
          <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim, letterSpacing: 1 }}>LIEN CANAL+ DE LA FICHE (page du film)</span>
          <input value={lienCanal} onChange={(e) => setLienCanal(e.target.value)}
            placeholder="https://www.canalplus.com/cinema/…/h/41998099_50889"
            className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
            style={{ background: T.surface, border: `1px solid ${lienCanalErreur ? T.alert : T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream }} />
          {lienCanalErreur && (
            <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{lienCanalErreur}</p>
          )}
          {lienCanalId && (
            <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 10.5, color: T.mutedDim }}>Identifiant lu : {lienCanalId}.</p>
          )}
        </label>
      )}
      {error && (
        <div className="rounded-lg p-3 mb-3" style={{ background: T.alertSoft, border: `1px solid ${T.alert}44` }}>
          <p style={{ fontFamily: F.mono, fontSize: 10.5, color: T.alert }}>{error}</p>
        </div>
      )}
      <button onClick={handleSubmit} disabled={!canSubmit || saving || !!justAdded} className="w-full rounded-lg py-3.5" style={{ background: canSubmit ? T.accent : T.surfaceRaised, fontFamily: F.mono, fontSize: 12, letterSpacing: 1.2, color: canSubmit ? T.bg : T.mutedDim, fontWeight: 700, opacity: (saving || justAdded) ? 0.7 : 1 }}>
        {saving ? "ENVOI…" : "ÉMETTRE LE TICKET"}
      </button>
      <p className="mt-3 text-center" style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim }}>
        L'enrichissement (affiche, synopsis, note...) ne se fera automatiquement qu'une fois le script Apps Script rattaché à ce Sheet.
      </p>

      {/* Toast de confirmation — glisse depuis le haut, reste ~2,5s puis     */}
      {/* laisse place au retour automatique (déclenché dans handleSubmit).  */}
      {/* Générique T/F : s'adapte tout seul à n'importe quel thème actif.   */}
      {justAdded && (
        <div className="fixed left-0 right-0 z-50 flex justify-center px-4" style={{ top: "max(16px, env(safe-area-inset-top))" }}>
          <div className="flex items-center gap-2.5 rounded-xl px-4 py-3 w-full" style={{ maxWidth: 460, background: T.surfaceRaised, border: `1px solid ${T.accent}55`, boxShadow: "0 8px 24px rgba(0,0,0,0.45)", animation: "toastSlideIn 0.3s ease" }}>
            <span className="flex items-center justify-center flex-shrink-0 rounded-full" style={{ width: 26, height: 26, background: T.accentSoft }}>
              <Check size={14} color={T.accent} />
            </span>
            <span className="min-w-0">
              <span className="block truncate" style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream, fontWeight: 600 }}>« {justAdded} » ajouté</span>
              <span className="block" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 1 }}>Retour à l'accueil…</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN ARCHIVES                                                       */
/* ------------------------------------------------------------------ */
function ArchivesScreen({ films, onOpen, onBack, onMenu }) {
  const scrollM = useScrollMemoire_("archives");
  const [sortRecent, setSortRecent] = useState(true);
  const list = useMemo(() => {
    const arr = films.filter((f) => isArchived(f)).map((f) => ({ f, days: joursDepuisArchivage_(f) }));
    arr.sort((a, b) => sortRecent ? a.days - b.days : b.days - a.days);
    return arr;
  }, [films, sortRecent]);

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="ARCHIVES" onBack={onBack} onMenu={onMenu}
        right={<button onClick={() => setSortRecent((v) => !v)} className="flex items-center gap-1.5 rounded-full px-3 py-1.5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <span style={{ fontFamily: F.mono, fontSize: 9, color: T.muted, letterSpacing: 0.4 }}>{sortRecent ? "PLUS RÉCENT" : "PLUS ANCIEN"}</span>
        </button>} />
      <p className="mb-3" style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.5 }}>{list.length} FICHE{list.length > 1 ? "S" : ""} ARCHIVÉE{list.length > 1 ? "S" : ""}</p>
      <div className="flex flex-col gap-2">
        {list.map(({ f, days }) => (
          <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films}
            right={<div className="flex items-center pr-3"><span className="rounded-full px-2.5 py-1" style={{ background: "rgba(155,146,132,0.12)" }}>
              <span style={{ fontFamily: F.mono, fontSize: 9, letterSpacing: 0.5, color: T.mutedDim, fontWeight: 600 }}>EXPIRÉ IL Y A {days}J</span>
            </span></div>} />
        ))}
        {list.length === 0 && <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Aucune fiche archivée.</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN TAGS                                                           */
/* ------------------------------------------------------------------ */
function tagMatches(film, tag) {
  if (tag === "Romy") return !!film.romy;
  if (tag === "Benoit") return !!film.benoit;
  if (tag === "À deux") return !!film.aDeux;
  if (tag === "En famille") return !!film.enFamille;
  return false;
}

let triTagsMemoire_ = ""; // tri choisi dans l'écran Tags, gardé entre fiche et retour

function TagsScreen({ films, tag: initialTag, onOpen, onBack, onMenu }) {
  const scrollM = useScrollMemoire_("tags");
  const [tag, setTag] = useState(initialTag || "Romy");
  // 26/11/2026 : tri Départ ↑/↓ et Note ↑/↓ (choix mémorisé le temps de la
  // session, comme le tri des bibliothèques). Sans choix : ordre d'origine.
  const [tri, setTriState] = useState(triTagsMemoire_);
  const changeTri = (t) => { const v = tri === t ? "" : t; triTagsMemoire_ = v; setTriState(v); };
  const list = useMemo(() => {
    const arr = films.filter((f) => tagMatches(f, tag) && !isArchived(f));
    if (!tri) return arr;
    const parTitre = (a, b) => (a.titre || "").localeCompare(b.titre || "", "fr");
    // Sans date (ou film qui arrive, ou date passée) / sans note : toujours en bas.
    const jours = (f) => {
      if ((f.statutAcces || "Inclus") !== "Inclus") return null;
      const d = computeExpiryDays(f);
      return d == null || d < 0 ? null : d;
    };
    const sens = tri.endsWith("_asc") ? 1 : -1;
    const cle = tri.startsWith("depart") ? jours : (f) => parseRating(f.noteLetterboxd) ?? null;
    return arr.sort((a, b) => {
      const x = cle(a), y = cle(b);
      if (x == null && y == null) return parTitre(a, b);
      if (x == null) return 1;
      if (y == null) return -1;
      return (x - y) * sens || parTitre(a, b);
    });
  }, [films, tag, tri]);

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="TAGS" onBack={onBack} onMenu={onMenu} />
      <div className="flex gap-2 flex-wrap mb-4">
        {TAG_LIST().map((t) => (
          <button key={t.id} onClick={() => setTag(t.id)} className="rounded-full px-3 py-1.5"
            style={{ background: tag === t.id ? T.accentSoft : T.surface, border: `1px solid ${tag === t.id ? T.accent + "66" : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, color: tag === t.id ? T.accent : T.muted }}>{t.label}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 mb-4">
        {[["depart_asc", "DÉPART ↑"], ["depart_desc", "DÉPART ↓"], ["note_asc", "NOTE ↑"], ["note_desc", "NOTE ↓"]].map(([id, label]) => {
          const active = tri === id;
          return (
            <button key={id} onClick={() => changeTri(id)} className="flex-1 rounded-lg py-2"
              style={{ background: active ? T.accentSoft : T.surface, border: `1px solid ${active ? T.accent + "55" : T.line}` }}>
              <span style={{ fontFamily: F.mono, fontSize: 9.5, color: active ? T.accent : T.mutedDim, letterSpacing: 0.3 }}>{label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-2">
        {list.map((f) => <ListResultCard key={f.id} film={f} onOpen={onOpen} tousLesFilms={films} />)}
        {list.length === 0 && <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Aucune fiche taguée « {tag} » pour l'instant.</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN RÉGLAGES                                                       */
/* ------------------------------------------------------------------ */
// Ordre d'affichage des groupes — du plus "standard" au plus exploratoire.
const GROUPES_THEMES_ORDRE = ["Rituel", "Originaux", "Signature", "Mises en page réinventées", "Six Directions", "Ambiances CinéRadar", "Nouveau"];

function ThemesScreen({ theme, onChangeTheme, onBack, onMenu, leaderEnabled, onToggleLeader }) {
  const parGroupe = useMemo(() => {
    const m = {};
    Object.entries(THEMES).forEach(([key, t]) => {
      const g = t.groupe || "Autres";
      (m[g] = m[g] || []).push([key, t]);
    });
    return m;
  }, []);

  return (
    <div className="flex-1 overflow-y-auto pull-scroll pb-8 px-5">
      <ScreenHeader title="THÈMES" onBack={onBack} onMenu={onMenu} />
      {GROUPES_THEMES_ORDRE.filter((g) => parGroupe[g]).map((groupe) => (
        <div key={groupe} className="mb-5">
          <SectionLabel>{groupe.toUpperCase()}</SectionLabel>
          <div className="flex flex-col gap-2">
            {parGroupe[groupe].map(([key, t]) => {
              const active = theme === key;
              return (
                <div key={key}>
                  <button onClick={() => onChangeTheme(key)} className="w-full flex items-center gap-3 rounded-xl px-4 py-3"
                    style={{ background: active ? T.accentSoft : T.surface, border: `1px solid ${active ? T.accent + "66" : T.line}` }}>
                    {/* Aperçu : 3 pastilles des couleurs clés du thème +     */}
                    {/* échantillon "Aa" dans la police titre du thème —      */}
                    {/* permet de reconnaître un thème sans y entrer.         */}
                    <span className="flex items-center flex-shrink-0" style={{ gap: 3 }}>
                      {[t.colors.accent, t.colors.accentSecondary, t.colors.gold || t.colors.accentSoft].map((c, i) => (
                        <span key={i} style={{ width: 12, height: 12, borderRadius: "50%", background: c, border: `1px solid ${t.colors.bg}55`, flexShrink: 0 }} />
                      ))}
                    </span>
                    <span className="flex items-center justify-center flex-shrink-0 rounded-md" style={{ width: 30, height: 30, background: t.colors.bg }}>
                      <span style={{ fontFamily: t.fonts.marquee, fontSize: 14, color: t.colors.accent }}>Aa</span>
                    </span>
                    <span className="flex-1 text-left" style={{ fontFamily: F.serif, fontSize: 13.5, color: active ? T.accent : T.cream }}>{t.label}</span>
                    {active && <Check size={16} color={T.accent} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="mt-1" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
        Change les couleurs, la police et parfois la mise en page dans toute l'appli. Ton choix est mémorisé sur cet appareil.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ECRAN POUR TOI — suggestions quotidiennes (JustWatch)                */
/* Alimenté par l'onglet SUGGESTIONS (Apps Script 25_SUGGESTIONS_...).  */
/* ------------------------------------------------------------------ */
function SuggestionsScreen({ onBack, onMenu, onAdded }) {
  const scrollM = useScrollMemoire_("suggestions");
  const [items, setItems] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [filtre, setFiltre] = useState("Toutes");
  const [onglet, setOnglet] = useState("jour"); // "jour" = Nouveautés du jour, "hebdo" = Liste hebdo
  const [aujourdhui, setAujourdhui] = useState("");
  const [parPlateforme, setParPlateforme] = useState(10);
  const [saisie, setSaisie] = useState("10");
  const [occupe, setOccupe] = useState({}); // cle -> true pendant un envoi
  const [message, setMessage] = useState(null);
  const [avisSheet, setAvisSheet] = useState(null); // suggestion dont on donne l'avis (« Déjà vu »)
  const [avisChoisi, setAvisChoisi] = useState(2); // Neutre par défaut

  const charger = () => {
    fetch("/api/get-films?suggestions=1")
      .then((r) => { if (!r.ok) throw new Error("Erreur " + r.status); return r.json(); })
      .then((d) => { setItems(d.items || []); setAujourdhui(d.aujourdhui || ""); setParPlateforme(d.parPlateforme || 10); setSaisie(String(d.parPlateforme || 10)); })
      .catch((e) => setErreur(e.message));
  };
  useEffect(() => { charger(); }, []);

  const retirer = (cle) => setItems((prev) => (prev || []).filter((i) => i.Cle !== cle));
  const flash = (t) => { setMessage(t); setTimeout(() => setMessage(null), 2500); };

  const envoyerRetour = async (it, verdict) => {
    const r = await apiWrite("/api/add-film", {
      action: "suggestionRetour", cle: it.Cle, verdict,
      titreSugg: it.Titre, typeSugg: it.Type, genres: it.Genres,
    });
    return r;
  };

  const refuser = async (it, verdict) => {
    setOccupe((o) => ({ ...o, [it.Cle]: true }));
    const r = await envoyerRetour(it, verdict);
    setOccupe((o) => ({ ...o, [it.Cle]: false }));
    if (!r.ok) { flash(r.error || "Échec"); return; }
    retirer(it.Cle);
    flash(verdict === "N_AIME_PAS" ? "Noté : je proposerai moins de ça" : "Masqué");
  };

  // « Déjà vu » : enregistre l'avis (réalisateur + acteurs cherchés côté serveur),
  // n'ajoute rien à CinéMaison, masque la suggestion.
  const ouvrirDejaVu = (it) => { setAvisChoisi(2); setAvisSheet(it); };
  const enregistrerDejaVu = async () => {
    const it = avisSheet;
    if (!it) return;
    setOccupe((o) => ({ ...o, [it.Cle]: true }));
    const r = await apiWrite("/api/add-film", {
      action: "suggestionAvis", cle: it.Cle, titre: it.Titre, annee: String(it.Annee || ""),
      type: it.Type, genres: it.Genres, tmdbId: it.TMDbID, avis: avisChoisi,
    });
    setOccupe((o) => ({ ...o, [it.Cle]: false }));
    if (!r.ok) { flash(r.error || "Échec"); return; }
    setAvisSheet(null);
    retirer(it.Cle);
    const n = AVIS_NIVEAUX[avisChoisi - 1];
    flash("Avis enregistré : " + n.label.toLowerCase() + ".");
  };

  const ajouter = async (it) => {
    if (!window.confirm("Ajouter « " + it.Titre + " » à CinéMaison (" + it.Plateforme + ") ?")) return;
    setOccupe((o) => ({ ...o, [it.Cle]: true }));
    const r = await apiWrite("/api/add-film", {
      titre: it.Titre, annee: String(it.Annee || ""), plateforme: it.Plateforme, type: it.Type || "Film",
    });
    if (!r.ok) { setOccupe((o) => ({ ...o, [it.Cle]: false })); flash(r.error || "Ajout impossible"); return; }
    await envoyerRetour(it, "AJOUTE");
    setOccupe((o) => ({ ...o, [it.Cle]: false }));
    retirer(it.Cle);
    flash("Ajouté à CinéMaison");
    if (onAdded) onAdded();
  };

  const validerNombre = async () => {
    const v = parseInt(saisie, 10);
    if (!Number.isFinite(v) || v < 1 || v > 30) { setSaisie(String(parParPlateformeSafe(parPlateforme))); return; }
    if (v === parPlateforme) return;
    const r = await apiWrite("/api/add-film", { action: "suggestionReglage", parPlateforme: v });
    if (r.ok) { setParPlateforme(v); flash("Pris en compte au prochain passage (demain matin)"); }
    else { setSaisie(String(parPlateforme)); flash(r.error || "Échec"); }
  };
  function parParPlateformeSafe(x) { return x || 10; }

  const estDuJour = (i) => !!aujourdhui && i.PremiereVue === aujourdhui;
  const nbJour = useMemo(() => (items || []).filter(estDuJour).length, [items, aujourdhui]);
  const nbHebdo = (items || []).length - nbJour;
  const ongletItems = useMemo(
    () => (items || []).filter((i) => (onglet === "jour" ? estDuJour(i) : !estDuJour(i))),
    [items, onglet, aujourdhui]
  );
  const plateformes = useMemo(() => ["Toutes", ...Array.from(new Set(ongletItems.map((i) => i.Plateforme)))], [ongletItems]);
  const liste = useMemo(
    () => ongletItems
      .filter((i) => filtre === "Toutes" || i.Plateforme === filtre)
      .sort((a, b) => (parseFloat(b.Score) || 0) - (parseFloat(a.Score) || 0)),
    [ongletItems, filtre]
  );

  const bouton = (label, onClick, couleur, desactive) => (
    <button onClick={onClick} disabled={desactive} className="rounded-full px-3 py-1.5"
      style={{ background: "transparent", border: `1px solid ${couleur}`, opacity: desactive ? 0.4 : 1 }}>
      <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.4, color: couleur, fontWeight: 600 }}>{label}</span>
    </button>
  );

  return (
    <div {...scrollM} className="flex-1 overflow-y-auto pull-scroll pb-6 px-5">
      <ScreenHeader title="POUR TOI" onBack={onBack} onMenu={onMenu} />

      {message && (
        <div className="mb-3 rounded-xl px-4 py-2" style={{ background: T.surfaceRaised, border: `1px solid ${T.accent}55` }}>
          <span style={{ fontFamily: F.serif, fontSize: 13, color: T.cream }}>{message}</span>
        </div>
      )}

      <div className="flex gap-2 mb-3">
        {[["jour", "NOUVEAUTÉS DU JOUR", nbJour], ["hebdo", "LISTE HEBDO", nbHebdo]].map(([id, titre, n]) => (
          <button key={id} onClick={() => { setOnglet(id); setFiltre("Toutes"); }} className="flex-1 rounded-xl py-2"
            style={{ background: onglet === id ? T.accent : T.surface, border: `1px solid ${onglet === id ? T.accent : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 0.4, fontWeight: 700, color: onglet === id ? T.bg : T.muted }}>{titre} ({n})</span>
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto mb-3 pb-1">
        {plateformes.map((p) => (
          <button key={p} onClick={() => setFiltre(p)} className="rounded-full px-3 py-1.5 flex-shrink-0"
            style={{ background: filtre === p ? T.accent : T.surface, border: `1px solid ${filtre === p ? T.accent : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 0.4, color: filtre === p ? T.bg : T.muted, fontWeight: 600 }}>{p.toUpperCase()}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4">
        {/* 24/12/2026 : champ à 16 px (12 px faisait zoomer l'iPhone au toucher). */}
        <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim, letterSpacing: 0.4 }}>DANS LE MAIL : PAR PLATEFORME ET PAR PARTIE</span>
        <input value={saisie} onChange={(e) => setSaisie(e.target.value.replace(/[^\d]/g, ""))} onBlur={validerNombre}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} inputMode="numeric"
          className="rounded-lg text-center" style={{ width: 52, padding: "4px 0", background: T.surface, border: `1px solid ${T.line}`, color: T.cream, fontFamily: F.mono, fontSize: 16 }} />
      </div>

      {erreur && <p style={{ fontFamily: F.serif, fontSize: 13, color: T.accent }}>Impossible de charger : {erreur}</p>}
      {!items && !erreur && <p style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>Chargement…</p>}

      <div className="flex flex-col gap-3">
        {liste.map((it) => (
          <div key={it.Cle + it.Plateforme} className="rounded-xl p-3" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
            <div className="flex gap-3">
              <Poster film={{ affiche: it.Affiche, titre: it.Titre }} className="w-20 h-28 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="truncate" style={{ fontFamily: F.serif, fontSize: 15, color: T.cream, fontWeight: 600 }}>
                  {estDuJour(it) && <span className="rounded-full px-1.5 py-0.5 mr-1.5" style={{ background: T.accent, color: T.bg, fontFamily: F.mono, fontSize: 8.5, letterSpacing: 0.4, verticalAlign: "middle" }}>NOUVEAU</span>}
                  {it.Titre}
                </p>
                <p style={{ fontFamily: F.mono, fontSize: 10, color: T.muted, letterSpacing: 0.3 }}>
                  {it.Annee || "—"} · {it.Type} · {it.Plateforme}{it.DisponibleJusqua ? " · jusqu'au " + it.DisponibleJusqua : ""}
                </p>
                {(parseRating(it.NoteLetterboxd) != null || parseRating(it.NoteTMDb) != null) && (
                  <p style={{ fontFamily: F.mono, fontSize: 10, color: T.gold || T.accentSecondary }}>
                    {parseRating(it.NoteLetterboxd) != null
                      ? <>★ {parseRating(it.NoteLetterboxd).toFixed(1)} <span style={{ color: T.mutedDim }}>Letterboxd</span></>
                      : <>★ {parseRating(it.NoteTMDb).toFixed(1)}/10 <span style={{ color: T.mutedDim }}>TMDb</span></>}
                  </p>
                )}
                {it.Genres && <p style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim }}>{it.Genres}</p>}
                {it.Raison && <p className="mt-1" style={{ fontFamily: F.serif, fontSize: 12, color: T.accentSecondary, fontStyle: "italic" }}>{it.Raison}</p>}
                {it.Synopsis && <p className="mt-1" style={{ fontFamily: F.serif, fontSize: 12, color: T.muted, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{it.Synopsis}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {bouton("AJOUTER", () => ajouter(it), T.accent, occupe[it.Cle])}
              <button onClick={() => ouvrirDejaVu(it)} disabled={occupe[it.Cle]} className="rounded-full px-3 py-1.5"
                style={{ background: "#2A2218", border: `1px solid ${T.gold}`, opacity: occupe[it.Cle] ? 0.4 : 1 }}>
                <span style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.4, color: T.cream, fontWeight: 600 }}>DÉJÀ VU</span>
              </button>
              {bouton("PAS INTÉRESSÉ", () => refuser(it, "PAS_INTERESSE"), T.muted, occupe[it.Cle])}
              {bouton("N'AIME PAS", () => refuser(it, "N_AIME_PAS"), T.mutedDim, occupe[it.Cle])}
              {it.URL && <a href={it.URL} target="_blank" rel="noreferrer" className="rounded-full px-3 py-1.5" style={{ border: `1px solid ${T.line}` }}>
                <span style={{ fontFamily: F.mono, fontSize: 9.5, color: T.muted }}>VOIR ↗</span></a>}
            </div>
          </div>
        ))}
        {items && liste.length === 0 && (
          <p className="text-center mt-8" style={{ fontFamily: F.serif, fontSize: 13, color: T.mutedDim, fontStyle: "italic" }}>{onglet === "jour" ? "Aucune nouveauté aujourd'hui pour l'instant." : "Rien de plus cette semaine."}</p>
        )}
      </div>
      <p className="mt-6 text-center" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim }}>Données : JustWatch</p>

      {avisSheet && (
        <div className="fixed inset-0 flex items-end justify-center z-50" style={{ background: "rgba(20,16,12,0.7)" }}
          onClick={() => !occupe[avisSheet.Cle] && setAvisSheet(null)}>
          <div className="w-full rounded-t-2xl p-5" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460, background: T.surfaceRaised, paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <div className="flex gap-3 items-center mb-4">
              <Poster film={{ affiche: avisSheet.Affiche, titre: avisSheet.Titre }} className="w-11 h-16 flex-shrink-0" />
              <div className="min-w-0">
                <p className="truncate" style={{ fontFamily: F.serif, fontSize: 17, color: T.cream, fontWeight: 600 }}>{avisSheet.Titre}</p>
                <p style={{ fontFamily: F.mono, fontSize: 10, color: T.muted, letterSpacing: 0.3 }}>{avisSheet.Annee || "—"} · {avisSheet.Type} · {avisSheet.Plateforme}</p>
              </div>
            </div>
            <p className="mb-3" style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: T.muted }}>TON AVIS {String(avisSheet.Type) === "Série" ? "SUR CETTE SÉRIE" : "SUR CE FILM"}</p>
            <AvisChoix value={avisChoisi} onChange={setAvisChoisi} disabled={!!occupe[avisSheet.Cle]} />
            <p className="mt-3" style={{ fontFamily: F.serif, fontSize: 12, color: T.mutedDim }}>Ça ne l'ajoute pas à CinéMaison. Je cherche le réalisateur et les acteurs pour mieux deviner ce que tu aimes.</p>
            <button onClick={enregistrerDejaVu} disabled={!!occupe[avisSheet.Cle]} className="w-full rounded-lg py-3 mt-4"
              style={{ background: T.accent, opacity: occupe[avisSheet.Cle] ? 0.6 : 1 }}>
              <span style={{ fontFamily: F.mono, fontSize: 12, fontWeight: 700, letterSpacing: 1.4, color: T.bg }}>{occupe[avisSheet.Cle] ? "ENREGISTREMENT…" : "ENREGISTRER MON AVIS"}</span>
            </button>
            <button onClick={() => setAvisSheet(null)} disabled={!!occupe[avisSheet.Cle]} className="w-full py-2.5 mt-1"
              style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1, color: T.muted }}>ANNULER</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReglagesScreen({ nbAccueil, onChangeNbAccueil, onRefresh, filmCount, onBack, onMenu, theme, onOpenThemes }) {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); onRefresh(); setTimeout(() => setRefreshing(false), 900); };

  // Champ libre pour "Ça part bientôt" — état texte local séparé de la
  // valeur validée, pour pouvoir effacer/retaper un nombre à plusieurs
  // chiffres sans que chaque frappe soit immédiatement re-normalisée par
  // le parent (ce qui empêchait de taper "20" en repartant de "8").
  // Validé à la perte de focus ou sur Entrée ; plus de plafond à 15.
  const [nbAccueilInput, setNbAccueilInput] = useState(String(nbAccueil));
  useEffect(() => { setNbAccueilInput(String(nbAccueil)); }, [nbAccueil]);
  const commitNbAccueil = () => {
    const v = parseInt(nbAccueilInput, 10);
    const clamped = Number.isFinite(v) && v >= 1 ? v : nbAccueil;
    setNbAccueilInput(String(clamped));
    onChangeNbAccueil(clamped);
  };

  // Notifications locales — réglage propre à cet appareil (localStorage),
  // comme le thème ou le compte à rebours du Projectionniste. La demande de
  // permission navigateur doit venir d'un vrai clic utilisateur, donc on ne
  // l'appelle qu'ici, jamais automatiquement au chargement.
  const [notifEnabled, setNotifEnabled] = useState(getStoredNotifEnabled_());
  const [notifSeuil, setNotifSeuil] = useState(getStoredNotifSeuil_());
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const toggleNotif = async () => {
    if (typeof Notification === "undefined") { window.alert("Les notifications ne sont pas prises en charge sur ce navigateur."); return; }
    if (!notifEnabled) {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm !== "granted") { window.alert("Autorisation refusée — active les notifications dans les réglages de ton iPhone pour ce site si tu changes d'avis."); return; }
    }
    const next = !notifEnabled;
    setNotifEnabled(next);
    try { localStorage.setItem("cinemaison_notif_enabled", next ? "1" : "0"); } catch {}
  };
  const changeNotifSeuil = (v) => {
    setNotifSeuil(v);
    try { localStorage.setItem("cinemaison_notif_seuil", String(v)); } catch {}
  };

  // Résumé quotidien par email — édité ici, envoyé au Sheet CONFIG via le
  // webhook (voir api/update-settings.js + 09_WEBHOOK.gs). "digestSaving"
  // et "digestSaved" pilotent le bouton Enregistrer (feedback bref).
  const storedDigest = getStoredDigestSettings_();
  const [digestActif, setDigestActif] = useState(storedDigest.actif);
  const [digestSeuil, setDigestSeuil] = useState(String(storedDigest.seuilJours));
  const [digestDestinataires, setDigestDestinataires] = useState(storedDigest.destinataires);
  const [digestSaving, setDigestSaving] = useState(false);
  const [digestSaved, setDigestSaved] = useState(false);
  const [digestError, setDigestError] = useState(null);

  // NOUVEAU (29/09/2026) -- deux boutons de maintenance : relancer le
  // contrôle doublons + son mail à la demande, et renvoyer le mail
  // "Écarts plateformes" sans attendre les déclencheurs automatiques
  // (voir api/update-settings.js + 09_WEBHOOK.gs). État séparé
  // par bouton -- même principe que digestSaving/digestSaved, un
  // court retour visuel plutôt qu'une alerte.
  const [rapportEnCours, setRapportEnCours] = useState(null); // "doublons" | "ecarts" | null
  const [rapportFait, setRapportFait] = useState(null);
  const [rapportErreur, setRapportErreur] = useState(null);
  const [rapportInfo, setRapportInfo] = useState(null);

  const lancerRapportAdmin = async (type) => {
    setRapportEnCours(type);
    setRapportFait(null);
    setRapportErreur(null);
    setRapportInfo(null);
    const result = await apiWrite("/api/update-settings", { type });
    setRapportEnCours(null);
    if (result.ok) {
      setRapportFait(type);
      if (result.data && result.data.message) setRapportInfo(result.data.message);
      setTimeout(() => setRapportFait((v) => (v === type ? null : v)), 3000);
    } else {
      setRapportErreur(type + " : " + result.error);
    }
  };

  const enregistrerDigest = async () => {
    setDigestSaving(true);
    setDigestError(null);
    setDigestSaved(false);
    const seuilNombre = parseInt(digestSeuil, 10);
    const result = await apiWrite("/api/update-settings", {
      actif: digestActif,
      seuilJours: Number.isFinite(seuilNombre) && seuilNombre > 0 ? seuilNombre : 7,
      destinataires: digestDestinataires.trim(),
    });
    setDigestSaving(false);
    if (!result.ok) {
      setDigestError(result.error || "Impossible d'enregistrer");
      return;
    }
    setStoredDigestSettings_({ actif: digestActif, seuilJours: seuilNombre || 7, destinataires: digestDestinataires.trim() });
    setDigestSaved(true);
    setTimeout(() => setDigestSaved(false), 2000);
  };

  // Relance en masse l'enrichissement des fiches sans bande-annonce — vide
  // EtatEnrichissement + StatutEnrichissement pour toutes les fiches
  // concernées en un seul appel (api/bulk-retry-trailers.js), au lieu de
  // le faire fiche par fiche via "Redemander une vérification".
  const [retryingTrailers, setRetryingTrailers] = useState(false);
  const [retryTrailersResult, setRetryTrailersResult] = useState(null);
  const handleRetryTrailers = async () => {
    if (!window.confirm("Relancer l'enrichissement de toutes les fiches sans bande-annonce ? Le script d'enrichissement les reprendra à son prochain cycle.")) return;
    setRetryingTrailers(true);
    setRetryTrailersResult(null);
    const result = await apiWrite("/api/bulk-retry-trailers", {});
    setRetryingTrailers(false);
    if (!result.ok) {
      window.alert(result.error || "Impossible de relancer les fiches");
      return;
    }
    setRetryTrailersResult(result.data.concerned);
  };

  return (
    <div className="flex-1 overflow-y-auto pull-scroll pb-8 px-5">
      <ScreenHeader title="RÉGLAGES" onBack={onBack} onMenu={onMenu} />

      {/* Correctif : contrairement aux autres sections (Notifications,
          Résumé quotidien...), "Style visuel" ne contient qu'une seule
          action (ouvrir la liste des thèmes) — le passage par
          CollapsibleSection imposait un premier tap pour déplier la
          section, puis un second pour ouvrir vraiment l'écran Thèmes.
          Un bouton direct suffit : un seul tap va droit à l'écran. */}
      <button onClick={onOpenThemes} className="w-full flex items-center justify-between py-3 mt-2"
        style={{ borderBottom: `1px solid ${T.line}` }}>
        <span className="text-left">
          <span className="block" style={{ fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.4, color: T.mutedDim }}>STYLE VISUEL</span>
          <span className="block mt-0.5" style={{ fontFamily: F.serif, fontSize: 12, color: T.cream }}>{THEMES[theme]?.label || theme}</span>
        </span>
        <ChevronRight size={15} color={T.mutedDim} style={{ flexShrink: 0 }} />
      </button>

      <CollapsibleSection title="NOTIFICATIONS" subtitle={notifEnabled ? `Activées · J-${notifSeuil}` : "Désactivées"}>
        <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <div className="pr-3">
            <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Alertes d'expiration</p>
            <p style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 2 }}>Sur cet appareil uniquement</p>
          </div>
          <button onClick={toggleNotif} className="flex-shrink-0 rounded-full px-3 py-1.5" style={{ background: notifEnabled ? T.accentSoft : T.surfaceRaised, border: `1px solid ${notifEnabled ? T.accent + "66" : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, fontWeight: 700, color: notifEnabled ? T.accent : T.mutedDim }}>{notifEnabled ? "ACTIVÉES" : "DÉSACTIVÉES"}</span>
          </button>
        </div>
        {notifEnabled && (
          <div className="flex items-center justify-between rounded-xl px-4 py-2.5 mt-2" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
            <span style={{ fontFamily: F.serif, fontSize: 13, color: T.cream }}>Me prévenir dès</span>
            <div className="flex gap-1.5">
              {[2, 5, 10, 15].map((v) => (
                <button key={v} onClick={() => changeNotifSeuil(v)} className="rounded-full px-3 py-1.5"
                  style={{ background: notifSeuil === v ? T.accentSoft : T.surfaceRaised, border: `1px solid ${notifSeuil === v ? T.accent + "66" : T.line}` }}>
                  <span style={{ fontFamily: F.mono, fontSize: 10, color: notifSeuil === v ? T.accent : T.mutedDim, fontWeight: 700 }}>J-{v}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Notification locale à l'ouverture de l'appli (pas d'alerte si l'appli est fermée en arrière-plan). Réglage propre à cet iPhone — à refaire si tu changes d'appareil.
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="RÉSUMÉ QUOTIDIEN PAR EMAIL" subtitle={digestActif ? `Activé · J-${digestSeuil}` : "Désactivé"}>
        <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <div className="pr-3">
            <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Email quotidien</p>
            <p style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 2 }}>Films qui partent bientôt, façon CinéRadar</p>
          </div>
          <button onClick={() => setDigestActif((v) => !v)} className="flex-shrink-0 rounded-full px-3 py-1.5" style={{ background: digestActif ? T.accentSoft : T.surfaceRaised, border: `1px solid ${digestActif ? T.accent + "66" : T.line}` }}>
            <span style={{ fontFamily: F.mono, fontSize: 10, fontWeight: 700, color: digestActif ? T.accent : T.mutedDim }}>{digestActif ? "ACTIVÉ" : "DÉSACTIVÉ"}</span>
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl px-4 py-2.5 mt-2" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <span style={{ fontFamily: F.serif, fontSize: 13, color: T.cream }}>Prévenir si ça part dans</span>
          <div className="flex items-center gap-2">
            <input
              type="number" inputMode="numeric" min={1}
              value={digestSeuil}
              onChange={(e) => setDigestSeuil(e.target.value)}
              className="rounded-lg text-center outline-none"
              style={{ width: 56, padding: "6px 4px", background: T.surfaceRaised, border: `1px solid ${T.line}`, fontFamily: F.marquee, fontSize: 16, color: T.accent }}
            />
            <span style={{ fontFamily: F.mono, fontSize: 10, color: T.mutedDim }}>JOURS</span>
          </div>
        </div>

        <label className="block mt-2">
          <span style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, letterSpacing: 0.5 }}>DESTINATAIRES (séparés par une virgule)</span>
          <textarea
            value={digestDestinataires}
            onChange={(e) => setDigestDestinataires(e.target.value)}
            placeholder="toi@exemple.com, romy@exemple.com"
            rows={2}
            className="w-full mt-1.5 rounded-lg px-3 py-2.5 outline-none"
            style={{ background: T.surface, border: `1px solid ${T.line}`, fontFamily: F.mono, fontSize: 16, color: T.cream, resize: "none" }}
          />
        </label>

        {digestError && (
          <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.alert }}>{digestError}</p>
        )}

        <button onClick={enregistrerDigest} disabled={digestSaving} className="w-full rounded-lg py-2.5 mt-3" style={{ background: digestSaved ? T.accentSoft : T.accent, opacity: digestSaving ? 0.7 : 1 }}>
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: digestSaved ? T.accent : T.bg }}>
            {digestSaving ? "ENREGISTREMENT…" : digestSaved ? "✓ ENREGISTRÉ" : "ENREGISTRER"}
          </span>
        </button>

        <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Sépare la liste générale des films tagués Romy et Benoît, chacun dans sa propre section. Envoyé une fois par jour par le script d'enrichissement — indépendant de cet appareil, contrairement aux notifications ci-dessus.
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="RAPPORTS À LA DEMANDE">
        <button
          onClick={() => lancerRapportAdmin("doublons")}
          disabled={rapportEnCours === "doublons"}
          className="w-full rounded-lg py-2.5"
          style={{ background: rapportFait === "doublons" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "doublons" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "doublons" ? T.accent : T.cream }}>
            {rapportEnCours === "doublons" ? "EN COURS…" : rapportFait === "doublons" ? "✓ FAIT" : "LANCER CONTRÔLE DOUBLONS"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Cherche les fiches en double sur une même plateforme et envoie le mail correspondant s'il y en a — sans attendre le lundi.
        </p>

        <button
          onClick={() => lancerRapportAdmin("ecarts")}
          disabled={rapportEnCours === "ecarts"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "ecarts" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "ecarts" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "ecarts" ? T.accent : T.cream }}>
            {rapportEnCours === "ecarts" ? "EN COURS…" : rapportFait === "ecarts" ? "✓ ENVOYÉ" : "RENVOYER LE MAIL ÉCARTS PLATEFORMES"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Renvoie le mail "CinéMaison - V2 - Écarts plateformes" tout de suite, avec les dernières données — sans attendre le passage automatique de 8h.
        </p>

        <button
          onClick={() => lancerRapportAdmin("canalEcarts")}
          disabled={rapportEnCours === "canalEcarts"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "canalEcarts" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalEcarts" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalEcarts" ? T.accent : T.cream }}>
            {rapportEnCours === "canalEcarts" ? "EN COURS…" : rapportFait === "canalEcarts" ? "✓ ENVOYÉ" : "CANAL+ : FICHES EN TROP"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Repère les fiches CANAL+ de CinéMaison absentes de "Ma Liste" Canal+ (date de fin dépassée, retirées...) et envoie un mail avec le détail et un lien "Retirer de CinéMaison" par fiche.
        </p>

        {rapportErreur && (
          <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.alert }}>{rapportErreur}</p>
        )}
      </CollapsibleSection>


      <CollapsibleSection title="CONTRÔLE CANAL+">
        <button
          onClick={() => lancerRapportAdmin("canalRecontrolerAVerifier")}
          disabled={rapportEnCours === "canalRecontrolerAVerifier"}
          className="w-full rounded-lg py-2.5"
          style={{ background: rapportFait === "canalRecontrolerAVerifier" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalRecontrolerAVerifier" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalRecontrolerAVerifier" ? T.accent : T.cream }}>
            {rapportEnCours === "canalRecontrolerAVerifier" ? "EN COURS…" : rapportFait === "canalRecontrolerAVerifier" ? "✓ LANCÉ" : "RECONTRÔLER LES FICHES À VÉRIFIER"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Refait le contrôle des dates des seules fiches CANAL+ « à vérifier » (avec réessais), puis envoie le résultat fiche par fiche par mail.
        </p>
        <button
          onClick={() => lancerRapportAdmin("canalControleComplet")}
          disabled={rapportEnCours === "canalControleComplet"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "canalControleComplet" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalControleComplet" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalControleComplet" ? T.accent : T.cream }}>
            {rapportEnCours === "canalControleComplet" ? "EN COURS…" : rapportFait === "canalControleComplet" ? "✓ LANCÉ" : "LANCER LE CONTRÔLE COMPLET DES DATES"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Démarre le contrôle des dates de toutes les fiches CANAL+, par lots toutes les 5 minutes. Un mail de bilan arrive à la fin.
        </p>
        <button
          onClick={() => lancerRapportAdmin("canalReclasserVod")}
          disabled={rapportEnCours === "canalReclasserVod"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "canalReclasserVod" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalReclasserVod" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalReclasserVod" ? T.accent : T.cream }}>
            {rapportEnCours === "canalReclasserVod" ? "EN COURS…" : rapportFait === "canalReclasserVod" ? "✓ LANCÉ" : "RECLASSER LES VOD SANS DATE"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Les fiches CANAL+ « à vérifier » qui sont en réalité de la VOD (location/achat, pas de date de fin) passent en « VOD sans date » et ne sont plus signalées. Résultat par mail.
        </p>
        <button
          onClick={() => lancerRapportAdmin("canalEtatControle")}
          disabled={rapportEnCours === "canalEtatControle"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "canalEtatControle" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalEtatControle" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalEtatControle" ? T.accent : T.cream }}>
            {rapportEnCours === "canalEtatControle" ? "EN COURS…" : rapportFait === "canalEtatControle" ? "✓ ENVOYÉ" : "ÉTAT DU CONTRÔLE (PAR MAIL)"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Envoie par mail l'avancement du contrôle complet en cours (ou du dernier).
        </p>
        <button
          onClick={() => window.confirm("Arrêter le contrôle complet en cours ?") && lancerRapportAdmin("canalArreterControle")}
          disabled={rapportEnCours === "canalArreterControle"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "canalArreterControle" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "canalArreterControle" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "canalArreterControle" ? T.accent : T.cream }}>
            {rapportEnCours === "canalArreterControle" ? "EN COURS…" : rapportFait === "canalArreterControle" ? "✓ ARRÊTÉ" : "ARRÊTER LE CONTRÔLE COMPLET"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          À utiliser seulement si le contrôle complet semble bloqué ou lancé par erreur.
        </p>

        {rapportInfo && (
          <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9.5, color: T.accent }}>{rapportInfo}</p>
        )}
      </CollapsibleSection>

      <CollapsibleSection title="NETTOYAGE DATES PRIME">
        <button
          onClick={() => lancerRapportAdmin("primeNettoyageApercu")}
          disabled={rapportEnCours === "primeNettoyageApercu"}
          className="w-full rounded-lg py-2.5"
          style={{ background: rapportFait === "primeNettoyageApercu" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "primeNettoyageApercu" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "primeNettoyageApercu" ? T.accent : T.cream }}>
            {rapportEnCours === "primeNettoyageApercu" ? "EN COURS…" : rapportFait === "primeNettoyageApercu" ? "✓ LANCÉ" : "APERÇU DU NETTOYAGE (RIEN N'EST MODIFIÉ)"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Liste par mail les fiches Prime en Abonnement complémentaire ou VOD qui ont encore une date de fin automatique périmée. Ne modifie rien.
        </p>
        <button
          onClick={() => window.confirm("Effacer les dates de fin périmées des fiches Prime en Abonnement complémentaire / VOD ?") && lancerRapportAdmin("primeNettoyageAppliquer")}
          disabled={rapportEnCours === "primeNettoyageAppliquer"}
          className="w-full rounded-lg py-2.5 mt-3"
          style={{ background: rapportFait === "primeNettoyageAppliquer" ? T.accentSoft : T.surface, border: `1px solid ${T.line}`, opacity: rapportEnCours === "primeNettoyageAppliquer" ? 0.7 : 1 }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: rapportFait === "primeNettoyageAppliquer" ? T.accent : T.cream }}>
            {rapportEnCours === "primeNettoyageAppliquer" ? "EN COURS…" : rapportFait === "primeNettoyageAppliquer" ? "✓ LANCÉ" : "APPLIQUER LE NETTOYAGE"}
          </span>
        </button>
        <p className="mt-1.5" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Efface ces dates de fin pour que les films apparaissent dans le bon menu (Abonnement complémentaire / VOD) au lieu des Archives. À lancer après avoir regardé l'aperçu.
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="NOMBRE DE FILMS SUR L'ACCUEIL" subtitle={`${nbAccueil} films`}>
        <div className="flex items-center justify-between rounded-xl px-4 py-2.5" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <span style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>"Ça part bientôt" affiche</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={nbAccueilInput}
            onChange={(e) => setNbAccueilInput(e.target.value)}
            onBlur={commitNbAccueil}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            className="rounded-lg text-center outline-none"
            style={{ width: 64, padding: "6px 4px", background: T.surfaceRaised, border: `1px solid ${T.line}`, fontFamily: F.marquee, fontSize: 18, color: T.accent }}
          />
        </div>
        <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Les {nbAccueil} prochains films qui disparaissent, classés par date la plus proche. "Derniers ajouts" garde le même réglage. Sans limite haute — tape le nombre que tu veux.
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="DONNÉES" subtitle={`${filmCount} fiches`}>
        <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <div>
            <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Bibliothèque</p>
            <p style={{ fontFamily: F.mono, fontSize: 9.5, color: T.mutedDim }}>{filmCount} fiches</p>
          </div>
          <button onClick={handleRefresh} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: T.accentSoft }}>
            <RefreshCw size={14} color={T.accent} style={{ animation: refreshing ? "spin 0.8s linear infinite" : "none" }} />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl px-4 py-3 mt-2" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <div className="pr-3">
            <p style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Bandes-annonces manquantes</p>
            <p style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, marginTop: 2 }}>
              {retryTrailersResult != null ? `${retryTrailersResult} fiche${retryTrailersResult > 1 ? "s" : ""} relancée${retryTrailersResult > 1 ? "s" : ""}` : "Redemander en masse"}
            </p>
          </div>
          <button onClick={handleRetryTrailers} disabled={retryingTrailers} className="flex-shrink-0 rounded-full px-3 py-1.5" style={{ background: T.surfaceRaised, border: `1px solid ${T.line}`, opacity: retryingTrailers ? 0.6 : 1 }}>
            <RefreshCw size={13} color={T.accentSecondary} style={{ animation: retryingTrailers ? "spin 0.8s linear infinite" : "none" }} />
          </button>
        </div>
        <p className="mt-2" style={{ fontFamily: F.mono, fontSize: 9, color: T.mutedDim, lineHeight: 1.5 }}>
          Vide l'état d'enrichissement des fiches sans bande-annonce pour que le script les reprenne au prochain cycle — n'affecte ni l'affiche, ni le synopsis, ni les autres infos déjà récupérées.
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="À PROPOS" subtitle="V2.0">
        <div className="rounded-xl overflow-hidden" style={{ background: T.surface, border: `1px solid ${T.line}` }}>
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${T.line}` }}>
            <span style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Version</span>
            <span style={{ fontFamily: F.mono, fontSize: 11, color: T.mutedDim }}>V2.0</span>
          </div>
          <a href="https://cineradar-nu.vercel.app" target="_blank" rel="noreferrer" className="w-full flex items-center justify-between px-4 py-3">
            <span style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>CinéRadar</span>
            <ExternalLink size={13} color={T.accentSecondary} />
          </a>
        </div>
        <div className="flex items-start gap-2 mt-3 px-1">
          <Info size={12} color={T.mutedDim} style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontFamily: F.mono, fontSize: 8.5, color: T.mutedDim, lineHeight: 1.6 }}>
            MÉTADONNÉES ET AFFICHES : THE MOVIE DATABASE (TMDB). NOTES ET VOTES : LETTERBOXD. CINÉMAISON N'EST APPROUVÉ NI PAR L'UN NI PAR L'AUTRE.
          </p>
        </div>
      </CollapsibleSection>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MENU LATÉRAL — GUICHET                                               */
/* ------------------------------------------------------------------ */
function MenuDrawer({ open, onClose, films, onNavigate }) {
  const counts = useMemo(() => {
    const m = {};
    // Ne compte que les fiches à date valable (non archivées), pour que
    // ce chiffre corresponde exactement à ce que montre la bibliothèque.
    films.filter((f) => !isArchived(f)).forEach((f) => { m[f.type] = (m[f.type] || 0) + 1; });
    return m;
  }, [films]);

  // NOUVEAU (19/09/2026) -- Phase D (Étape 5) : comptage séparé par
  // StatutAcces, pour la nouvelle section "DISPONIBILITÉ" -- "Inclus"
  // exclu (cas normal, pas de bibliothèque dédiée pour ça, comme "sans
  // badge" ne l'était pas avant non plus).
  const countsStatut = useMemo(() => {
    const m = {};
    films.filter((f) => !isArchived(f)).forEach((f) => {
      const s = f.statutAcces || "Inclus";
      if (s !== "Inclus") m[s] = (m[s] || 0) + 1;
    });
    return m;
  }, [films]);

  const groups = [
    { label: "ALERTES", items: [
      { id: "alertes", title: "Alertes", nav: { name: "alertes", params: {} } },
    ]},
    { label: "BIBLIOTHÈQUES", items: TYPES_LIST.map((t) => ({ id: `type_${t}`, title: t, count: counts[t] || 0, nav: { name: "biblio", params: { type: t } } })) },
    { label: "DISPONIBILITÉ", items: STATUTS_LIST.filter((s) => s !== "Inclus").map((s) => ({ id: `statut_${s}`, title: s, count: countsStatut[s] || 0, nav: { name: "biblio", params: { statut: s } } })) },
    { label: "DÉCOUVRIR", items: [
      { id: "recherche", title: "Recherche", nav: { name: "recherche", params: {} } },
      { id: "explorer", title: "Explorer", nav: { name: "explorer", params: {} } },
      { id: "genres", title: "Genres", nav: { name: "genres", params: {} } },
      { id: "suggestions", title: "Pour toi", nav: { name: "suggestions", params: {} } },
    ]},
    { label: "TAGS", items: [
      { id: "tag_romy", title: "Romy", nav: { name: "tags", params: { tag: "Romy" } } },
      { id: "tag_benoit", title: "Benoit", nav: { name: "tags", params: { tag: "Benoit" } } },
      { id: "tag_a_deux", title: "❤️ À deux", nav: { name: "tags", params: { tag: "À deux" } } },
      { id: "tag_famille", title: "En famille", nav: { name: "tags", params: { tag: "En famille" } } },
    ]},
  ];

  return (
    <div className="fixed inset-0 z-40" style={{ pointerEvents: open ? "auto" : "none" }}>
      <div onClick={onClose} className="absolute inset-0" style={{ background: "rgba(10,8,6,0.7)", opacity: open ? 1 : 0, transition: "opacity 0.25s" }} />
      <div className="absolute left-0 top-0 bottom-0 overflow-y-auto pull-scroll" style={{ width: 278, background: T.bg, borderRight: `1px solid ${T.line}`, transform: open ? "translateX(0)" : "translateX(-100%)", transition: "transform 0.28s ease", paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex items-center justify-between px-4" style={{ paddingTop: "max(18px, env(safe-area-inset-top))", paddingBottom: 14 }}>
          {CURRENT_THEME === "salle" ? (
            <span style={{ fontFamily: F.serif, fontSize: 18, color: T.cream, letterSpacing: 2, fontStyle: "italic" }}>Le Guichet</span>
          ) : CURRENT_THEME === "popbrutal" ? (
            <span className="px-3 py-1" style={{ background: T.cream, color: T.bg, fontFamily: F.marquee, fontSize: 16, border: `${T.borderWidth}px solid ${T.cream}`, transform: "rotate(-1deg)", display: "inline-block" }}>GUICHET</span>
          ) : CURRENT_THEME === "affiche" ? (
            <span className="px-3 py-1" style={{ background: T.cream, color: T.bg, fontFamily: F.marquee, fontSize: 15, boxShadow: T.shadow }}>GUICHET</span>
          ) : CURRENT_THEME === "letterboxd" ? (
            <span style={{ fontFamily: F.serif, fontSize: 18, color: T.cream, fontWeight: 700 }}>Le Guichet</span>
          ) : CURRENT_THEME === "cacartoon" ? (
            <span className="inline-flex items-center gap-1.5">
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: T.accent }} />
              <span style={{ fontFamily: F.marquee, fontSize: 20, color: T.gold }}>Le Guichet</span>
            </span>
          ) : (
            <span style={{ fontFamily: F.marquee, fontSize: 21, color: T.accent, letterSpacing: 1.5 }}>GUICHET</span>
          )}
          <button onClick={onClose}><X size={18} color={T.muted} /></button>
        </div>
        {groups.map((g, gi) => (
          <div key={gi} className="px-4 mb-4">
            <p className="mb-1.5" style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.4, color: T.mutedDim }}>{g.label}</p>
            <div className="overflow-hidden" style={{
              background: T.surface,
              border: CURRENT_THEME === "bd" ? `${T.borderWidth}px solid ${T.cream}` : `1px solid ${T.line}`,
              borderRadius: CURRENT_THEME === "bd" ? T.radiusSm : 12,
              boxShadow: CURRENT_THEME === "bd" ? T.shadow : "none",
            }}>
              {g.items.map((it, i) => (
                <button key={it.id} onClick={() => onNavigate(it.nav)} className="w-full text-left px-3.5 py-2.5 flex items-center justify-between"
                  style={{ borderBottom: i < g.items.length - 1 ? `1px solid ${T.line}` : "none" }}>
                  <span style={{ fontFamily: F.serif, fontSize: 14, color: T.cream }}>{it.title}</span>
                  {it.count != null && <span style={{ fontFamily: F.mono, fontSize: 10, color: T.accentSecondary }}>{it.count}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="px-4 mb-6 mt-1 pt-3" style={{ borderTop: `1px solid ${T.line}` }}>
          <button onClick={() => onNavigate({ name: "archives", params: {} })} className="block w-full text-left py-2" style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Archives</button>
          <button onClick={() => onNavigate({ name: "reglages", params: {} })} className="block w-full text-left py-2" style={{ fontFamily: F.serif, fontSize: 13.5, color: T.cream }}>Réglages</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PULL-TO-REFRESH — tirer vers le bas en haut d'un écran recharge les */
/* données depuis le Sheet. Utile après une modification/suppression   */
/* pour resynchroniser sans attendre. Détecte le conteneur défilant    */
/* réellement sous le doigt via la classe "pull-scroll" (posée sur     */
/* chaque écran), pas de dépendance à une seule zone de scroll globale.*/
/* ------------------------------------------------------------------ */
// MODIFIÉ (02/11/2026) -- geste plus facile : ~75 px de doigt suffisent (avant : 128 px), tout en
// haut d'un écran (tolérance de 2 px pour l'élasticité iOS).
const PULL_THRESHOLD = 42; // hauteur de l'indicateur qui déclenche l'actualisation au relâchement
const PULL_MAX = 72;
const PULL_RESISTANCE = 0.56; // part du déplacement du doigt qui se voit à l'écran
const PULL_TOP_TOLERANCE = 2;

// Bouton "remonter en haut" — universel, tous thèmes, toutes listes. Écoute
// les événements de scroll en phase de capture (les scroll ne remontent pas
// naturellement/"bubble" en DOM) pour détecter n'importe quel conteneur
// ".pull-scroll" actif, quel que soit l'écran affiché, sans avoir à câbler
// un ref dans chaque écran individuellement.
function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const targetRef = useRef(null);
  useEffect(() => {
    const handler = (e) => {
      const el = e.target;
      if (el && el.classList && el.classList.contains("pull-scroll")) {
        targetRef.current = el;
        setVisible(el.scrollTop > 400);
      }
    };
    document.addEventListener("scroll", handler, true);
    return () => document.removeEventListener("scroll", handler, true);
  }, []);
  if (!visible) return null;
  return (
    <button
      onClick={() => targetRef.current && targetRef.current.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed flex items-center justify-center"
      style={{ right: 16, bottom: 84, width: 42, height: 42, borderRadius: "50%", background: T.accent, boxShadow: "0 4px 14px rgba(0,0,0,0.4)", zIndex: 40 }}
    >
      <ChevronUp size={20} color={T.bg} />
    </button>
  );
}

// MODIFIÉ (02/11/2026, v2) -- sur iPhone (capture de Ben), tirer en haut de l'accueil étirait
// toute la page (rebond iOS) sans que l'indicateur n'apparaisse : l'ancien geste, branché sur un
// conteneur précis, ne voyait pas ce tirage. Désormais : écoute sur TOUTE la fenêtre (phase de
// capture), le conteneur défilant est retrouvé en remontant depuis l'élément touché, et
// l'indicateur est « fixed » en haut de l'écran (visible même si la page rebondit).
function trouverDefilantVertical_(depart) {
  let el = depart;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.nodeType === 1) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) return el;
    }
    el = el.parentElement;
  }
  return null; // pas de conteneur défilant : la page elle-même
}

function PullToRefresh({ onRefresh, children }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [resultat, setResultat] = useState(null); // null | "ok" | "erreur"
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const etat = useRef({ actif: false, startY: 0, startX: 0, scroller: null, distance: 0, occupe: false, horizontal: false }).current;

  useEffect(() => {
    const hautDuScroller = () => {
      const sc = etat.scroller;
      const haut = sc ? sc.scrollTop : (window.scrollY || document.documentElement.scrollTop || 0);
      return haut <= PULL_TOP_TOLERANCE;
    };
    const onStart = (e) => {
      if (etat.occupe || !e.touches || e.touches.length !== 1) { etat.actif = false; return; }
      etat.scroller = trouverDefilantVertical_(e.target);
      if (!hautDuScroller()) { etat.actif = false; return; }
      etat.actif = true;
      etat.horizontal = false;
      etat.startY = e.touches[0].clientY;
      etat.startX = e.touches[0].clientX;
      etat.distance = 0;
    };
    const onMove = (e) => {
      if (!etat.actif || !e.touches || !e.touches[0]) return;
      const dy = e.touches[0].clientY - etat.startY;
      const dx = e.touches[0].clientX - etat.startX;
      // Geste surtout horizontal (rail qu'on fait défiler) : on laisse tranquille.
      if (!etat.horizontal && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) etat.horizontal = true;
      if (etat.horizontal) { etat.actif = false; etat.distance = 0; setPullDistance(0); return; }
      // La liste a quitté le haut : c'est un défilement normal, pas un tirage d'actualisation.
      if (!hautDuScroller()) { etat.actif = false; etat.distance = 0; setPullDistance(0); return; }
      // Le doigt remonte : pas (ou plus) de tirage ; on reste prêt si le doigt redescend.
      if (dy <= 0) { etat.distance = 0; setPullDistance(0); return; }
      etat.distance = Math.min(dy * PULL_RESISTANCE, PULL_MAX);
      setPullDistance(etat.distance);
    };
    const onEnd = async () => {
      if (!etat.actif) return;
      etat.actif = false;
      const assez = etat.distance >= PULL_THRESHOLD && !etat.horizontal;
      etat.distance = 0;
      if (!assez) { setPullDistance(0); return; }
      etat.occupe = true;
      setRefreshing(true);
      setResultat(null);
      setPullDistance(PULL_THRESHOLD);
      let ok = true;
      try { ok = (await onRefreshRef.current()) !== false; } catch { ok = false; }
      etat.occupe = false;
      setRefreshing(false);
      setPullDistance(0);
      setResultat(ok ? "ok" : "erreur");
      setTimeout(() => setResultat(null), 1800);
    };
    const opts = { passive: true, capture: true };
    window.addEventListener("touchstart", onStart, opts);
    window.addEventListener("touchmove", onMove, opts);
    window.addEventListener("touchend", onEnd, opts);
    window.addEventListener("touchcancel", onEnd, opts);
    return () => {
      window.removeEventListener("touchstart", onStart, opts);
      window.removeEventListener("touchmove", onMove, opts);
      window.removeEventListener("touchend", onEnd, opts);
      window.removeEventListener("touchcancel", onEnd, opts);
    };
  }, []);

  const libelle = refreshing
    ? "Actualisation…"
    : pullDistance >= PULL_THRESHOLD ? "Relâche pour actualiser" : "Tire pour actualiser";

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      {(pullDistance > 0 || refreshing) && (
        <div
          className="fixed left-0 right-0 flex justify-center z-50 pointer-events-none"
          style={{ top: "max(8px, env(safe-area-inset-top))" }}
        >
          <div
            className="rounded-full px-3.5 py-2 flex items-center gap-2"
            style={{ background: T.surfaceRaised, border: `1px solid ${T.accent}66`, boxShadow: "0 4px 14px rgba(0,0,0,0.4)", opacity: refreshing ? 1 : Math.max(0.35, Math.min(pullDistance / PULL_THRESHOLD, 1)) }}
          >
            <RefreshCw
              size={15}
              color={T.accent}
              style={{ transform: refreshing ? "none" : `rotate(${pullDistance * 5}deg)`, animation: refreshing ? "spin 0.8s linear infinite" : "none" }}
            />
            <span style={{ fontFamily: F.mono, fontSize: 11, color: T.cream }}>{libelle}</span>
          </div>
        </div>
      )}
      {resultat && (
        <div className="fixed left-0 right-0 flex justify-center z-50 pointer-events-none" style={{ top: "max(8px, env(safe-area-inset-top))" }}>
          <span className="rounded-full px-3.5 py-2" style={{ background: T.surfaceRaised, border: `1px solid ${resultat === "ok" ? T.accent + "55" : T.alert + "66"}`, fontFamily: F.mono, fontSize: 11, color: resultat === "ok" ? T.cream : T.alert, boxShadow: "0 4px 14px rgba(0,0,0,0.35)" }}>
            {resultat === "ok" ? "Fiches à jour ✓" : "Actualisation impossible"}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* BARRE DE NAVIGATION PERMANENTE                                       */
/* ------------------------------------------------------------------ */
function BottomNav({ active, onNavigate }) {
  const items = [
    { id: "accueil", label: "Accueil", icon: LogoMark, nav: { name: "accueil", params: {} } },
    { id: "biblio", label: "Film", icon: Film, nav: { name: "biblio", params: { type: "Film" } } },
    // Raccourci Explorer au centre (bouton rond en relief, validé par Ben le 08/11/2026).
    { id: "explorer", label: "Explorer", icon: Popcorn, centre: true, nav: { name: "explorer", params: {} } },
    { id: "alertes", label: "Alertes", icon: Clock, nav: { name: "alertes", params: { mode: "manuel" } } },
    { id: "ajouter", label: "Ajouter", icon: PlusCircle, nav: { name: "ajouter", params: {} } },
  ];

  const dotIndicator = CURRENT_THEME === "salle" || CURRENT_THEME === "letterboxd";
  return (
    <div className="flex-shrink-0 flex items-stretch" style={{ background: T.surface, borderTop: `1px solid ${T.line}`, paddingBottom: "env(safe-area-inset-bottom)" }}>
      {items.map((it) => {
        const isActive = active === it.id;
        const Icon = it.icon;
        if (it.centre) {
          // Couleurs inversées (13/11/2026, choix de Ben) : rond blanc, pop-corn rose ;
          // quand on est sur Explorer, un contour rose marque le bouton actif.
          const fond = "#fff";
          return (
            <button key={it.id} onClick={() => onNavigate(it.nav)} aria-label="Explorer" className="flex-1 relative flex flex-col items-center gap-1 py-1.5">
              <span className="absolute flex items-center justify-center" style={{ top: -19, left: "50%", transform: "translateX(-50%)", width: 44, height: 44, borderRadius: "50%", background: fond, border: isActive ? `3px solid ${T.accent}` : "3px solid transparent", boxShadow: isActive ? `0 4px 14px ${T.accent}66, 0 0 0 4px ${T.surface}` : `0 4px 14px rgba(255,255,255,0.18), 0 0 0 4px ${T.surface}`, boxSizing: "border-box", zIndex: 2 }}>
                <Icon size={20} color={T.accent} strokeWidth={2.2} />
              </span>
              <span style={{ height: 15 }} />
              <span style={{ fontFamily: F.mono, fontSize: 8, letterSpacing: 0.3, marginTop: 1, color: isActive ? (dotIndicator ? T.cream : T.accent) : T.muted, fontWeight: isActive ? 600 : 400 }}>{it.label.toUpperCase()}</span>
              {dotIndicator && <span style={{ width: 4, height: 4, borderRadius: "50%", background: isActive ? T.accent : "transparent", marginTop: -2 }} />}
            </button>
          );
        }
        return (
          <button key={it.id} onClick={() => onNavigate(it.nav)} className="flex-1 flex flex-col items-center gap-1 py-1.5">
            {dotIndicator ? (
              it.id === "accueil" ? (
                <span style={{ fontFamily: F.marquee, fontSize: 11, fontWeight: 800, color: isActive ? T.cream : T.mutedDim }}>C</span>
              ) : (
                <Icon size={17} color={isActive ? T.cream : T.mutedDim} strokeWidth={isActive ? 2.2 : 1.8} />
              )
            ) : it.id === "accueil" ? (
              <span className="flex items-center justify-center" style={{ width: 17, height: 17, borderRadius: 4, background: isActive ? T.accent : T.accentSoft }}>
                <span style={{ fontFamily: F.marquee, fontSize: 9.5, color: isActive ? T.bg : T.accent }}>C</span>
              </span>
            ) : (
              <Icon size={15} color={isActive ? T.accent : T.mutedDim} />
            )}
            <span style={{ fontFamily: F.mono, fontSize: 8, letterSpacing: 0.3, color: isActive ? (dotIndicator ? T.cream : T.accent) : T.mutedDim, fontWeight: dotIndicator && isActive ? 600 : 400 }}>{it.label.toUpperCase()}</span>
            {dotIndicator && <span style={{ width: 4, height: 4, borderRadius: "50%", background: isActive ? T.accent : "transparent", marginTop: -2 }} />}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* APP                                                                 */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* INTRO DE LANCEMENT — rideau + mire TV + logo (≈ 4,5 s, sans son).    */
/* (ancienne version avec « Touchez pour entrer » et claquette supprimée) */
/* Jouée UNE FOIS au vrai lancement de      */
/* l'appli, quel que soit le thème actif.                               */
/* NOUVEAU (04/11/2026) : remplace le rideau rouge. Raison : sur iPhone,  */
/* un son ne peut démarrer qu'après un toucher de l'utilisateur ; au      */
/* lancement depuis l'écran d'accueil il n'y en a aucun, donc l'ancien    */
/* bruit de projecteur restait muet. L'écran « Touchez pour entrer » fournit */
/* ce toucher : le claquement est joué dans la foulée, son garanti.       */
/* ------------------------------------------------------------------ */
const BOOT_CSS_ = `
@keyframes biOpenSide { to { width: 8%; } }
@keyframes biFadeOut { to { opacity: 0; } }
@keyframes biShow { to { opacity: 1; } }
@keyframes biChase { from { opacity: .25; } to { opacity: 1; } }
@keyframes biTvOff { 0% { transform: scale(1,1); filter: brightness(1); } 60% { transform: scale(1,.008); filter: brightness(3); } 100% { transform: scale(0,.008); filter: brightness(3); opacity: 0; } }
@keyframes biFlash { 0% { opacity: 0; } 25% { opacity: .7; } 100% { opacity: 0; } }
@keyframes biPulse { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
.bi-cur { position: absolute; top: 0; bottom: 0; width: 50%; z-index: 30; background: repeating-linear-gradient(90deg, #5a0f14 0 16px, #8a1a20 16px 32px, #5a0f14 32px 48px); box-shadow: inset 0 -60px 80px #0008; animation: biOpenSide 1.3s cubic-bezier(.6,0,.3,1) .9s forwards; }
.bi-cur-l { left: 0; }
.bi-cur-r { right: 0; }
.bi-bulbs { position: absolute; top: 14px; left: 0; right: 0; z-index: 40; display: flex; justify-content: space-around; animation: biFadeOut .4s ease 1.2s forwards; }
.bi-bulbs i { width: 9px; height: 9px; border-radius: 50%; background: #C58D29; box-shadow: 0 0 10px #C58D29; animation: biChase .5s infinite alternate; }
.bi-bulbs i:nth-child(even) { animation-delay: .25s; }
.bi-tvwrap { position: absolute; inset: 0; opacity: 0; animation: biShow .01s linear 1s forwards; }
.bi-tv { position: absolute; inset: 0; transform-origin: 50% 50%; animation: biTvOff .55s cubic-bezier(.7,0,.9,.4) 2.6s forwards; }
.bi-bars { position: absolute; inset: 0; display: flex; }
.bi-bars i { flex: 1; }
.bi-low { position: absolute; left: 0; right: 0; bottom: 0; height: 22%; background: linear-gradient(90deg, #00214c 0 14%, #fff 14% 28%, #32006a 28% 42%, #111 42%); }
.bi-scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, #0003 0 2px, transparent 2px 4px); }
.bi-tvlabel { position: absolute; top: 38%; left: 0; right: 0; text-align: center; font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 3px; color: #fff; text-shadow: 0 0 4px #000; }
.bi-spot { position: absolute; top: 0; left: 15%; right: 15%; height: 58%; background: linear-gradient(180deg, #f3eee366, transparent); clip-path: polygon(42% 0, 58% 0, 100% 100%, 0 100%); opacity: 0; animation: biShow .8s ease 3.3s forwards; }
.bi-logo { position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0; animation: biShow .8s ease 3.4s forwards; }
.bi-logo b { font-family: 'Bebas Neue', sans-serif; font-weight: 400; font-size: 46px; letter-spacing: 3px; color: #F3EEE3; text-shadow: 0 0 16px #C58D29aa; }
.bi-logo span { margin-top: 14px; font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 5px; color: #9C9284; }
`;

function AppBootIntro({ ready, onDone }) {
  // 03/12/2026 -- plus d'écran « Touchez pour entrer » ni de son (voulu par
  // Ben) : l'intro démarre toute seule dès l'ouverture.
  const [seqDone, setSeqDone] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [hidden, setHidden] = useState(false);

  const reduireMouvement = (() => {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
  })();

  useEffect(() => {
    const tFin = setTimeout(() => setSeqDone(true), reduireMouvement ? 700 : 4800);
    return () => clearTimeout(tFin);
  }, []);

  // Une fois la séquence terminée ET les films chargés : fondu vers l'appli.
  useEffect(() => {
    if (!seqDone || !ready) return;
    setFadingOut(true);
    const t = setTimeout(() => { setHidden(true); onDone && onDone(); }, 700);
    return () => clearTimeout(t);
  }, [seqDone, ready]);

  if (hidden) return null;

  return (
    <div
      className="absolute inset-0"
      style={{ zIndex: 100, overflow: "hidden", background: "#050403", opacity: fadingOut ? 0 : 1, transition: "opacity 700ms ease", userSelect: "none", WebkitUserSelect: "none" }}>
      <style>{BOOT_CSS_}</style>

      {!reduireMouvement && (
        <>
          <div className="bi-tvwrap" aria-hidden="true">
            <div className="bi-tv">
              <div className="bi-bars">
                <i style={{ background: "#c0c0c0" }} />
                <i style={{ background: "#c0c000" }} />
                <i style={{ background: "#00c0c0" }} />
                <i style={{ background: "#00c000" }} />
                <i style={{ background: "#c000c0" }} />
                <i style={{ background: "#c00000" }} />
                <i style={{ background: "#0000c0" }} />
              </div>
              <div className="bi-low" />
              <div className="bi-scan" />
              <div className="bi-tvlabel">CINÉMAISON TV · SIGNAL OK</div>
            </div>
          </div>
          <div className="bi-spot" aria-hidden="true" />
          <div className="bi-logo"><b>CINÉMAISON</b><span>BONNE SÉANCE</span></div>
          <div className="bi-cur bi-cur-l" aria-hidden="true" />
          <div className="bi-cur bi-cur-r" aria-hidden="true" />
          <div className="bi-bulbs" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          <div className="absolute inset-0" style={{ background: "#fff", opacity: 0, pointerEvents: "none", zIndex: 60, animation: "biFlash .35s ease-out 4.1s" }} />
        </>
      )}
    </div>
  );
}

export default function App() {
  const [films, setFilms] = useState(null);
  const [error, setError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nbAccueil, setNbAccueilState] = useState(8);
  // Thème visuel : appliqué à T/F au montage (voir applyTheme_ tout en
  // haut du fichier), puis à chaque changement depuis Réglages.
  // themeTick force un nouveau rendu de toute l'appli après la mutation
  // de T/F, puisque T et F sont des objets mutés en place et non
  // remplacés (voir la note sur les THEMES en tête de fichier).
  const [theme, setTheme] = useState("ticket");
  const [, setThemeTick] = useState(0);
  // screen = { name, params }. "fiche" a un champ params.film et params.from
  // (l'écran précédent) pour que le bouton retour ramène au bon endroit.
  const [screen, setScreen] = useState(() => {
    // Lien « Voir toute la liste » du mail : /?vue=suggestions ouvre « Pour toi ».
    try {
      if (new URLSearchParams(window.location.search).get("vue") === "suggestions") {
        return { name: "suggestions", params: {} };
      }
    } catch {}
    return { name: "accueil", params: {} };
  });
  // Écran d'ouverture (marquee + rideau) — reste monté jusqu'à ce que le
  // rideau ait fini de s'ouvrir, PAS juste tant que films est vide, pour
  // avoir une vraie transition au lieu d'un cut brutal dès l'arrivée des
  // données.
  const [showBoot, setShowBoot] = useState(true);

  const loadFilms = () => {
    // Renvoie la promesse pour que pull-to-refresh puisse attendre la fin
    // du chargement avant de masquer son indicateur.
    return fetch("/api/get-films")
      .then((res) => {
        if (!res.ok) throw new Error(`Erreur ${res.status}`);
        return res.json();
      })
      .then((data) => { setFilms(sansSupprimees_(data)); return true; })
      .catch((e) => { setError(e.message); return false; });
  };

  useEffect(() => { loadFilms(); }, []);

  // NOUVEAU (25/11/2026) -- suppression en arrière-plan (voir "SUPPRESSION
  // FIABLE" plus haut). La fiche disparaît tout de suite de la liste.
  const echecSuppression_ = (item, erreur) => {
    window.alert("La suppression de « " + item.titre + " » n'a pas abouti (" + erreur + "). La fiche est remise dans la liste.");
    loadFilms();
  };
  const supprimerEnFond = (film, avis) => {
    ajouterSupprFile_(film, avis);
    setFilms((prev) => (prev || []).filter((f) => f.id !== film.id));
    traiterSupprFile_(echecSuppression_);
  };
  // Reprend une file restée en attente (appli fermée avant la fin).
  useEffect(() => { traiterSupprFile_(echecSuppression_); }, []);

  // Recharge automatiquement les films à chaque fois que l'appli redevient
  // visible — pas seulement au tout premier chargement. Sur iOS, fermer
  // l'appli (sans la tuer) puis la rouvrir déclenche un simple retour au
  // premier plan (pas un vrai rechargement de page), donc sans ce listener
  // les données restaient figées depuis la dernière ouverture, parfois
  // depuis plusieurs heures.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") { loadFilms(); traiterSupprFile_(echecSuppression_); }
    };
    document.addEventListener("visibilitychange", onVisible);
    // Filet de sécurité supplémentaire : certains navigateurs/PWA déclenchent
    // "pageshow" (retour de cache arrière) sans passer par visibilitychange.
    window.addEventListener("pageshow", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);

  // Applique le thème mémorisé sur cet appareil dès le premier rendu.
  useEffect(() => {
    const stored = getStoredTheme_();
    setTheme(stored);
    applyTheme_(stored);
    setThemeTick((n) => n + 1);
  }, []);

  // Recharge le nombre de films "Ça part bientôt" mémorisé sur cet
  // appareil — sans ça, il revenait à 8 (valeur par défaut) à chaque
  // réouverture de l'appli.
  useEffect(() => {
    setNbAccueilState(getStoredNbAccueil_());
  }, []);

  // Notifications locales : à chaque chargement de la bibliothèque (donc à
  // l'ouverture de l'appli, ou quand elle revient au premier plan grâce au
  // listener plus haut), vérifie s'il y a des films sous le seuil choisi et
  // envoie UNE notification récap par jour (pas une par film, pour ne pas
  // spammer). "Une fois par jour" = pas de re-déclenchement si l'appli est
  // rouverte plusieurs fois le même jour.
  useEffect(() => {
    if (!films || !getStoredNotifEnabled_()) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const todayKey = new Date().toISOString().slice(0, 10);
    if (getLastNotifDate_() === todayKey) return;
    const seuil = getStoredNotifSeuil_();
    // CORRECTIF (27/09/2026) -- même exclusion que la liste "Ça part
    // bientôt" de l'Accueil (voir bientot useMemo plus haut) : une
    // fiche "Bientôt disponible" ne doit jamais déclencher une
    // notification "ça part bientôt".
    const urgents = films
      .filter((f) => f.statutAcces !== "Bientôt disponible")
      .map((f) => ({ f, days: computeExpiryDays(f) }))
      .filter((x) => x.days != null && x.days >= 0 && x.days <= seuil);
    if (urgents.length === 0) { setLastNotifDate_(todayKey); return; }
    urgents.sort((a, b) => a.days - b.days || heureDepartMin_(a.f) - heureDepartMin_(b.f));
    const titres = urgents.slice(0, 3).map((x) => x.f.titre).join(", ");
    const suffix = urgents.length > 3 ? ` (+${urgents.length - 3} autres)` : "";
    try {
      new Notification("CinéMaison — ça part bientôt", {
        body: `${titres}${suffix}`,
        icon: "/logos/canal.png",
      });
    } catch {}
    setLastNotifDate_(todayKey);
  }, [films]);

  const setNbAccueil = (n) => {
    setNbAccueilState(n);
    try { localStorage.setItem("cinemaison_nbAccueil", String(n)); } catch {}
  };

  const changeTheme = (name) => {
    setTheme(name);
    applyTheme_(name);
    setThemeTick((n) => n + 1); // force le nouveau rendu, T/F ont changé en place
  };

  const navigate = (nav) => { setScreen(nav); setMenuOpen(false); };
  // Le Projectionniste : compte à rebours d'amorce avant chaque ouverture
  // de fiche, activable/désactivable depuis Réglages (localStorage), pour
  // ne pas ralentir une session où on enchaîne beaucoup de fiches.
  const [leaderEnabled, setLeaderEnabled] = useState(() => {
    try { return localStorage.getItem("cinemaison_leader_countdown") !== "0"; } catch { return true; }
  });
  const [leaderPendingFilm, setLeaderPendingFilm] = useState(null);
  const toggleLeaderEnabled = (value) => {
    setLeaderEnabled(value);
    try { localStorage.setItem("cinemaison_leader_countdown", value ? "1" : "0"); } catch {}
  };
  const openFiche = (film) => {
    setScreen({ name: "fiche", params: { film, from: screen } });
  };
  // NOUVEAU (26/09/2026) -- lien profond depuis les mails (ex. mail
  // "Type possiblement incohérent", 09_WEBHOOK.gs) : ?film=ID ouvre
  // directement cette fiche au chargement, &edit=1 en plus l'ouvre
  // déjà en mode édition. Signalé par Ben : le lien existait déjà
  // côté mail depuis un moment mais n'avait jamais été lu ici, donc
  // le clic n'ouvrait que l'accueil. useRef pour ne déclencher qu'une
  // fois (pas à chaque rechargement de films en arrière-plan).
  const deepLinkTraite = useRef(false);
  useEffect(() => {
    if (!films || deepLinkTraite.current) return;
    deepLinkTraite.current = true;
    const params = new URLSearchParams(window.location.search);
    const filmId = params.get("film");
    if (!filmId) return;
    const filmCible = films.find((f) => f.id === filmId);
    if (!filmCible) return;
    setScreen({
      name: "fiche",
      params: { film: filmCible, from: { name: "accueil", params: {} }, editRequested: params.get("edit") === "1" },
    });
  }, [films]);
  // Permet à un écran (Recherche notamment) de garder une trace de son
  // état (texte tapé, filtres…) directement dans les params de l'écran
  // courant — pour que ce texte survive au passage par une fiche puis au
  // retour, au lieu d'être perdu à chaque remontage du composant.
  // NOUVEAU (16/10/2026) -- quand un champ de saisie perd le focus (le clavier
  // se ferme), iOS peut laisser la page décalée latéralement. L'appli a une
  // hauteur fixe et ne doit jamais défiler au niveau de la page : on la
  // remet donc à sa place juste après.
  useEffect(() => {
    const remettre = (e) => {
      const t = e.target;
      if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      setTimeout(() => { try { if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0); } catch (err) {} }, 120);
    };
    document.addEventListener("focusout", remettre, true);
    return () => document.removeEventListener("focusout", remettre, true);
  }, []);
  const updateScreenParams = (patch) => setScreen((s) => ({ ...s, params: { ...s.params, ...patch } }));
  const backFromFiche = () => setScreen(screen.params.from || { name: "accueil", params: {} });
  const openPerson = (nom) => setScreen({ name: "personne", params: { nom, from: screen } });
  const backFromPerson = () => setScreen(screen.params.from || { name: "accueil", params: {} });
  const goAccueil = () => setScreen({ name: "accueil", params: {} });

  // Met à jour une fiche dans le state local après un ajout de tag ou une
  // modification complète (écran Modifier), sans tout re-fetcher.
  const handleFilmUpdated = (id, fields) => {
    const normalized = { ...fields };
    ["benoit", "romy", "aDeux", "enFamille"].forEach((tagField) => {
      if (typeof normalized[tagField] === "boolean") {
        normalized[tagField] = normalized[tagField] ? "OUI" : "";
      }
    });
    setFilms((prev) => prev.map((f) => f.id === id ? { ...f, ...normalized } : f));
  };

  // Après suppression : retire la fiche du state local et revient en arrière
  const handleFilmDeleted = (id) => {
    setFilms((prev) => prev.filter((f) => f.id !== id));
    backFromFiche();
  };

  let body = null;
  if (films) {
    const { name, params } = screen;
    if (name === "accueil") {
      body = theme === "netflix" ? <AccueilNetflix films={films} onOpen={openFiche} onSearch={() => navigate({ name: "recherche", params: {} })}
        onMenu={() => setMenuOpen(true)} onNavigate={navigate} nbAccueil={nbAccueil} /> : <AccueilScreen films={films} onOpen={openFiche} onSearch={() => navigate({ name: "recherche", params: {} })}
        onMenu={() => setMenuOpen(true)} onAdd={() => navigate({ name: "ajouter", params: {} })} onNavigate={navigate} nbAccueil={nbAccueil} />;
    } else if (name === "recherche") {
      body = <RechercheScreen films={films} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)}
        initialQuery={screen.params.query} onQueryChange={(q) => updateScreenParams({ query: q })} />;
    } else if (name === "fiche") {
      body = <FicheDetailScreen key={params.film.id} film={params.film} onBack={backFromFiche} onFilmUpdated={handleFilmUpdated} onDelete={handleFilmDeleted} onFilmRemoved={(id) => setFilms((prev) => prev.filter((f) => f.id !== id))} onSupprimerEnFond={supprimerEnFond} allFilms={films} onOpenPerson={openPerson} onOpenFiche={openFiche} initialEditing={params.editRequested} />;
    } else if (name === "personne") {
      body = <PersonScreen films={films} nom={params.nom} onOpen={openFiche} onBack={backFromPerson} onMenu={() => setMenuOpen(true)} onExplorer={() => setScreen({ name: "explorer", params: { initialPerson: params.nom } })} />;
    } else if (name === "biblio") {
      body = <BibliothequeScreen films={films} type={params.type} statut={params.statut} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "alertes") {
      body = <AlertesScreen films={films} mode={params.mode} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "explorer") {
      body = <ExplorerScreen films={films} initialGenre={params.initialGenre} initialPerson={params.initialPerson} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "genres") {
      body = <GenresScreen films={films} onNavigate={navigate} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "ajouter") {
      body = <AjouterScreen onBack={goAccueil} onAdded={loadFilms} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "archives") {
      body = <ArchivesScreen films={films} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "tags") {
      body = <TagsScreen films={films} tag={params.tag} onOpen={openFiche} onBack={goAccueil} onMenu={() => setMenuOpen(true)} />;
    } else if (name === "suggestions") {
      body = <SuggestionsScreen onBack={goAccueil} onMenu={() => setMenuOpen(true)} onAdded={loadFilms} />;
    } else if (name === "reglages") {
      body = <ReglagesScreen nbAccueil={nbAccueil} onChangeNbAccueil={setNbAccueil} onRefresh={loadFilms} filmCount={films.length} onBack={goAccueil} onMenu={() => setMenuOpen(true)} theme={theme} onOpenThemes={() => navigate({ name: "themes", params: {} })} />;
    } else if (name === "themes") {
      body = <ThemesScreen theme={theme} onChangeTheme={changeTheme} onBack={() => navigate({ name: "reglages", params: {} })} onMenu={() => setMenuOpen(true)} leaderEnabled={leaderEnabled} onToggleLeader={toggleLeaderEnabled} />;
    }
  }

  // Détection de nouvelle version déployée (12/09/2026) -- Vite change
  // automatiquement le nom du fichier JS à chaque build (un hash
  // différent). On compare le fichier réellement chargé à celui que le
  // serveur sert MAINTENANT (index.html frais, jamais mis en cache) --
  // s'ils diffèrent, une bannière propose de recharger. Corrige la
  // confusion vécue en usage réel : sur iOS, une PWA ajoutée à l'écran
  // d'accueil peut continuer d'afficher une ancienne version pendant
  // un moment après un déploiement, sans qu'aucune erreur ne le
  // signale.
  const [nouvelleVersionDisponible, setNouvelleVersionDisponible] = useState(false);
  // NOUVEAU (02/10/2026) -- référence stable vers verifierNouvelleVersion,
  // pour que le geste "tirer pour rafraîchir" plus bas (useEffect séparé)
  // puisse déclencher exactement la même vérification, sans dupliquer la
  // logique de comparaison de version.
  const verifierNouvelleVersionRef = useRef(null);

  useEffect(() => {
    const scriptActuel = document.querySelector('script[type="module"]')?.getAttribute("src") || null;
    if (!scriptActuel) return; // en dev (Vite sans build), pas de hash à comparer -- rien à faire

    const verifierNouvelleVersion = async () => {
      try {
        const reponse = await fetch("/index.html", { cache: "no-store" });
        if (!reponse.ok) return;
        const html = await reponse.text();
        const m = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/i);
        if (m && m[1] && m[1] !== scriptActuel) setNouvelleVersionDisponible(true);
      } catch (e) {
        // Pas de réseau ou erreur transitoire -- on retentera au prochain
        // passage, pas la peine de faire quoi que ce soit de plus ici.
      }
    };
    verifierNouvelleVersionRef.current = verifierNouvelleVersion;

    verifierNouvelleVersion();
    const onVisible = () => { if (document.visibilityState === "visible") verifierNouvelleVersion(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    // Filet de sécurité supplémentaire pendant que l'app reste ouverte
    // longtemps sans jamais passer en arrière-plan.
    const intervalle = setInterval(verifierNouvelleVersion, 5 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      clearInterval(intervalle);
    };
  }, []);

  // MODIFIÉ (02/11/2026) -- le geste « tirer pour rafraîchir » est unique : il est géré par
  // <PullToRefresh> (en haut d'un écran, actualise les fiches ET vérifie s'il existe une nouvelle
  // version). L'ancien geste au niveau de la fenêtre testait window.scrollY, toujours à 0 puisque
  // l'application défile dans ses propres conteneurs : il se déclenchait donc aussi quand on remontait
  // une liste du doigt.
  const actualiserEtVerifier = async () => {
    const ok = await loadFilms();
    try { if (verifierNouvelleVersionRef.current) await verifierNouvelleVersionRef.current(); } catch {}
    return ok;
  };

  const activeTab =
    screen.name === "accueil" ? "accueil" :
    screen.name === "biblio" && screen.params.type === "Film" ? "biblio" :
    screen.name === "alertes" ? "alertes" :
    screen.name === "explorer" ? "explorer" :
    screen.name === "ajouter" ? "ajouter" : null;

  return (
    <div className="w-full flex items-center justify-center" style={{ background: T.bg, height: "100dvh" }}>
      <style>{`@font-face { font-family: 'Simpsonfont'; src: url('/fonts/Simpsonfont.ttf') format('truetype'); font-weight: normal; font-style: normal; font-display: swap; } @keyframes spin { to { transform: rotate(360deg); } } @keyframes minitelBlink { 50% { opacity: 0; } } @keyframes seanceChase { 0%,100% { opacity: 0.25; } 50% { opacity: 1; } } @keyframes toastSlideIn { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: translateY(0); } }
        /* NOUVEAU (18/09/2026) -- usage TV/Android TV (télécommande D-pad,
           sans pointeur) : demandé par Ben pour un usage sur projecteur
           (Philips NeoPix 450, TV Bro). Le navigateur pose déjà le focus
           clavier/D-pad sur les <button> (aucun tabIndex ajouté nulle
           part n'était nécessaire, la quasi-totalité des éléments
           cliquables de l'app sont déjà de vrais <button>) -- seul le
           contour de focus par défaut du navigateur, ténu, était en
           cause : quasiment invisible depuis un canapé sur un
           projecteur. Contour épais et coloré ci-dessous, sur TOUS les
           boutons de l'app sans exception ni changement de comportement
           sur téléphone (:focus-visible ne s'active de toute façon
           jamais au toucher, seulement au clavier/D-pad/Tab). */
        button:focus-visible {
          outline: 3px solid ${T.accent};
          outline-offset: 2px;
          border-radius: 6px;
        }
      `}</style>
      {/* NOUVEAU (23/09/2026) -- palier 2xl ajouté : sur PC avec un
         navigateur en grande largeur (≥1536px), 1100px laissait encore
         beaucoup d'espace vide à gauche/à droite (signalé par Ben,
         captures à l'appui). Phone (aucun palier ne matche, reste à
         460px) et TV/tablette (lg/xl, inchangés) ne sont pas affectés --
         uniquement les très grands écrans gagnent en largeur.
         MODIFIÉ (24/09/2026) -- 1500px encore un peu court sur les très
         grands écrans (marge encore visible, captures à l'appui) ;
         passé à 1700px. Élargir le conteneur n'étire aucune affiche --
         chaque vignette garde sa taille propre, ça ajoute juste de la
         place autour (plus de vignettes visibles par rangée). */}
      <div
        className="flex flex-col w-full relative max-w-[460px] lg:max-w-[900px] xl:max-w-[1100px] 2xl:max-w-[1700px]"
        style={{
          height: "100%", background: T.bg, overflowX: "clip",
        }}
      >
        {/* Kanso Héritage : reliure cousue sur le bord gauche + paquet      */}
        {/* ficelé (ficelle + sceau) sous l'en-tête — décor en surimpression, */}
        {/* visible sur tous les écrans du thème sans repousser le contenu   */}
        {/* existant (pointer-events désactivés, ne gêne jamais le tap).     */}

        {error && (
          <div className="mx-4 mb-4 rounded-lg p-3" style={{ marginTop: "max(16px, env(safe-area-inset-top))", background: T.alertSoft, border: `1px solid ${T.alert}44` }}>
            <p style={{ fontFamily: F.mono, fontSize: 11, color: T.alert }}>Erreur : {error}</p>
          </div>
        )}

        {nouvelleVersionDisponible && (
          <div className="mx-4 mb-4 rounded-lg p-3 flex items-center justify-between gap-3" style={{ marginTop: "max(16px, env(safe-area-inset-top))", background: T.surfaceRaised, border: `1px solid ${T.line}` }}>
            <p style={{ fontFamily: F.mono, fontSize: 11, color: T.cream }}>Nouvelle version disponible</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-md px-3 py-1.5 flex-shrink-0"
              style={{ background: T.accent, fontFamily: F.mono, fontSize: 11, fontWeight: 700, color: T.bg }}
            >
              Recharger
            </button>
          </div>
        )}

        {showBoot && <AppBootIntro ready={!!films || !!error} onDone={() => setShowBoot(false)} />}
        {leaderPendingFilm && (
          <LeaderCountdown onDone={() => {
            const film = leaderPendingFilm;
            setLeaderPendingFilm(null);
            setScreen({ name: "fiche", params: { film, from: screen } });
          }} />
        )}

        <PullToRefresh onRefresh={actualiserEtVerifier}>{body}</PullToRefresh>
        {films && <ScrollToTopButton />}

        {films && <BottomNav active={activeTab} onNavigate={navigate} />}
        {films && <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} films={films} onNavigate={navigate} />}
      </div>
    </div>
  );
}


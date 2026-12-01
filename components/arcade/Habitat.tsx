// ============================================================
// HABITAT DU COMPAGNON — ambiances et décorations illustrées
// ============================================================
// Achetées avec les bonbons cosmiques 🍬 et installées dans la scène.
// Un objet par emplacement : fond (ambiance), plafond, mur et objet au sol à gauche et à droite, tapis.
// Images : public/compagnon/habitats/<ambiance>.webp (4 pièces alignées : même sol,
// mêmes murs, mêmes hublots) et public/compagnon/decos/<objet>.webp.

import type { CSSProperties } from "react";

// Emplacements de la pièce : les objets du mur et les objets posés au sol se mettent à gauche OU à droite
// (un de chaque côté), le tapis au centre du sol.
export type EmplacementDeco = "fond" | "plafond-gauche" | "plafond-droite" | "mur-gauche" | "mur-droite" | "tapis" | "sol-gauche" | "sol-droite";
export type Habitat = Partial<Record<EmplacementDeco, string>>;
/** Rayons de la boutique (un rayon peut aller sur deux emplacements : gauche ou droite). */
export type RayonDeco = "fond" | "plafond" | "mur" | "tapis" | "sol";

export const RAYONS_DECO: { key: RayonDeco; label: string; places: EmplacementDeco[] }[] = [
  { key: "fond", label: "Ambiance", places: ["fond"] },
  { key: "plafond", label: "Plafond", places: ["plafond-gauche", "plafond-droite"] },
  { key: "mur", label: "Mur", places: ["mur-gauche", "mur-droite"] },
  { key: "tapis", label: "Tapis", places: ["tapis"] },
  { key: "sol", label: "Objets au sol", places: ["sol-gauche", "sol-droite"] },
];
/** @deprecated gardé pour compatibilité : utiliser RAYONS_DECO */
export const EMPLACEMENTS_DECO = RAYONS_DECO;

// (les clés des ambiances restent celles des anciens fonds : les achats déjà faits sont gardés)
export const DECOS: { key: string; nom: string; rayon: RayonDeco; cote?: "gauche" | "droite"; prix: number; limite?: "noel" | "halloween" | "paques" }[] = [
  { key: "nebuleuse", nom: "Cocon nébuleux", rayon: "fond", prix: 60 },
  { key: "ocean", nom: "Station lunaire", rayon: "fond", prix: 70 },
  { key: "couchant", nom: "Refuge martien", rayon: "fond", prix: 80 },
  { key: "aurore", nom: "Jardin d'aurore", rayon: "fond", prix: 90 },
  { key: "bonbon", nom: "Cocon barbe à papa", rayon: "fond", prix: 65 },
  { key: "menthe", nom: "Cocon menthe givrée", rayon: "fond", prix: 65 },
  { key: "amethyste", nom: "Station améthyste", rayon: "fond", prix: 75 },
  { key: "glace", nom: "Refuge des glaces", rayon: "fond", prix: 85 },
  { key: "soleil", nom: "Refuge doré", rayon: "fond", prix: 85 },
  { key: "sakura", nom: "Jardin sakura", rayon: "fond", prix: 95 },
  // Ambiances de Noël (édition limitée, en boutique pendant décembre) — la première est offerte
  { key: "noelrose", nom: "Cocon des neiges", rayon: "fond", prix: 0, limite: "noel" },
  { key: "noelgivre", nom: "Palais de givre", rayon: "fond", prix: 110, limite: "noel" },
  { key: "noelrouge", nom: "Salon de Noël", rayon: "fond", prix: 110, limite: "noel" },
  { key: "noelsapin", nom: "Refuge des sapins", rayon: "fond", prix: 110, limite: "noel" },
  { key: "halviolet", nom: "Manoir des brumes", rayon: "fond", prix: 0, limite: "halloween" },
  { key: "halorange", nom: "Veillée des citrouilles", rayon: "fond", prix: 110, limite: "halloween" },
  { key: "paqpeche", nom: "Cocon arc-en-ciel", rayon: "fond", prix: 0, limite: "paques" },
  { key: "paqlilas", nom: "Jardin des lapins", rayon: "fond", prix: 110, limite: "paques" },
  { key: "paqrose", nom: "Salon des rubans", rayon: "fond", prix: 110, limite: "paques" },
  { key: "guirlande", nom: "Guirlande d'étoiles", rayon: "plafond", cote: "droite", prix: 35 },
  { key: "mobile", nom: "Mobile de planètes", rayon: "plafond", cote: "gauche", prix: 50 },
  { key: "lune", nom: "Lampe lune", rayon: "plafond", cote: "droite", prix: 60 },
  { key: "hublot", nom: "Hublot sur la Terre", rayon: "mur", cote: "gauche", prix: 55 },
  { key: "poster", nom: "Tenture planète", rayon: "mur", cote: "gauche", prix: 40 },
  { key: "etagere", nom: "Étagère à trophées", rayon: "mur", cote: "droite", prix: 65 },
  { key: "tapis", nom: "Tapis lune", rayon: "tapis", prix: 30 },
  { key: "nuage", nom: "Coussin nuage", rayon: "tapis", prix: 45 },
  { key: "herbe", nom: "Herbe alien", rayon: "tapis", prix: 35 },
  { key: "plante", nom: "Plante cosmique", rayon: "sol", cote: "gauche", prix: 40 },
  { key: "lave", nom: "Lampe à lave", rayon: "sol", cote: "gauche", prix: 45 },
  { key: "telescope", nom: "Télescope", rayon: "sol", cote: "gauche", prix: 75 },
  { key: "arcade", nom: "Mini borne d'arcade", rayon: "sol", cote: "droite", prix: 90 },
  { key: "aquarium", nom: "Aquarium d'étoiles", rayon: "sol", cote: "droite", prix: 80 },
  { key: "coffre", nom: "Coffre au trésor", rayon: "sol", cote: "droite", prix: 55 },
  // 🎄 Édition limitée de Noël (en boutique en décembre seulement)
  { key: "guirlandenoel", nom: "Guirlande de Noël", rayon: "plafond", cote: "droite", prix: 70, limite: "noel" },
  { key: "couronnenoel", nom: "Couronne de l'Avent", rayon: "mur", cote: "gauche", prix: 60, limite: "noel" },
  { key: "chaussettes", nom: "Chaussettes de Noël", rayon: "mur", cote: "droite", prix: 55, limite: "noel" },
  { key: "sapinnoel", nom: "Sapin illuminé", rayon: "sol", cote: "gauche", prix: 150, limite: "noel" },
  { key: "cheminee", nom: "Cheminée crépitante", rayon: "sol", cote: "droite", prix: 160, limite: "noel" },
  { key: "traineau", nom: "Traîneau étoilé", rayon: "sol", cote: "droite", prix: 140, limite: "noel" },
  { key: "cadeaux", nom: "Pile de cadeaux", rayon: "sol", cote: "gauche", prix: 70, limite: "noel" },
  { key: "bougies", nom: "Bougies de l'Avent", rayon: "sol", cote: "gauche", prix: 45, limite: "noel" },
  { key: "boulenoel", nom: "Boule à neige", rayon: "sol", cote: "droite", prix: 80, limite: "noel" },
  // 🎃🐣 Éditions limitées Halloween et Pâques (en boutique pendant leur saison)
  { key: "paqniche", nom: "Niche œuf fleurie", rayon: "sol", cote: "gauche", prix: 120, limite: "paques" },
  { key: "paqpanier", nom: "Panier-lit de Pâques", rayon: "sol", cote: "droite", prix: 110, limite: "paques" },
  { key: "paqarbrechat", nom: "Arbre à chat lapin", rayon: "sol", cote: "droite", prix: 140, limite: "paques" },
  { key: "paqetagere", nom: "Étagère œuf", rayon: "sol", cote: "gauche", prix: 100, limite: "paques" },
  { key: "paqcerisier", nom: "Cerisier en fleurs", rayon: "sol", cote: "gauche", prix: 150, limite: "paques" },
  { key: "paqbuisson", nom: "Buisson lapin", rayon: "sol", cote: "droite", prix: 90, limite: "paques" },
  { key: "paqtulipes", nom: "Pot de tulipes", rayon: "sol", cote: "gauche", prix: 55, limite: "paques" },
  { key: "paqlampe", nom: "Lampe œuf", rayon: "sol", cote: "droite", prix: 60, limite: "paques" },
  { key: "paqlanterne", nom: "Lanterne fleurie", rayon: "sol", cote: "gauche", prix: 50, limite: "paques" },
  { key: "paqboule", nom: "Boule à neige lapin", rayon: "sol", cote: "droite", prix: 65, limite: "paques" },
  { key: "paqchocolat", nom: "Lapin en chocolat", rayon: "sol", cote: "gauche", prix: 40, limite: "paques" },
  { key: "paqnid", nom: "Nid d'œufs", rayon: "sol", cote: "droite", prix: 45, limite: "paques" },
  { key: "paqfenetre", nom: "Fenêtre fleurie", rayon: "mur", cote: "gauche", prix: 80, limite: "paques" },
  { key: "paqcadres", nom: "Cadres de lapins", rayon: "mur", cote: "droite", prix: 55, limite: "paques" },
  { key: "paqguirlande", nom: "Guirlande d'œufs", rayon: "plafond", cote: "droite", prix: 60, limite: "paques" },
  { key: "hallitlune", nom: "Lit croissant de lune", rayon: "sol", cote: "gauche", prix: 150, limite: "halloween" },
  { key: "halfauteuil", nom: "Fauteuil chauve-souris", rayon: "sol", cote: "droite", prix: 110, limite: "halloween" },
  { key: "halbureau", nom: "Bureau de sorcière", rayon: "sol", cote: "droite", prix: 140, limite: "halloween" },
  { key: "halbiblio", nom: "Bibliothèque hantée", rayon: "sol", cote: "gauche", prix: 130, limite: "halloween" },
  { key: "halarbrechat", nom: "Arbre à chat citrouille", rayon: "sol", cote: "gauche", prix: 120, limite: "halloween" },
  { key: "halchaudron", nom: "Chaudron bouillonnant", rayon: "sol", cote: "droite", prix: 80, limite: "halloween" },
  { key: "halcitrouilles", nom: "Citrouilles lumineuses", rayon: "sol", cote: "gauche", prix: 70, limite: "halloween" },
  { key: "halfantomes", nom: "Lampe fantômes", rayon: "sol", cote: "droite", prix: 75, limite: "halloween" },
  { key: "hallanterne", nom: "Lanterne d'Halloween", rayon: "sol", cote: "gauche", prix: 50, limite: "halloween" },
  { key: "halcage", nom: "Cage à chauve-souris", rayon: "sol", cote: "droite", prix: 60, limite: "halloween" },
  { key: "halboule", nom: "Boule de cristal", rayon: "sol", cote: "gauche", prix: 55, limite: "halloween" },
  { key: "halbocal", nom: "Bocal à papillons", rayon: "sol", cote: "droite", prix: 50, limite: "halloween" },
  { key: "halcoffre", nom: "Coffre maudit", rayon: "sol", cote: "droite", prix: 70, limite: "halloween" },
  { key: "haltapislune", nom: "Tapis lune", rayon: "tapis", prix: 50, limite: "halloween" },
  { key: "haltapistoile", nom: "Tapis toile d'araignée", rayon: "tapis", prix: 50, limite: "halloween" },
  { key: "halfenetre", nom: "Fenêtre du manoir", rayon: "mur", cote: "gauche", prix: 70, limite: "halloween" },
  { key: "halcadre", nom: "Portrait du fantôme", rayon: "mur", cote: "droite", prix: 50, limite: "halloween" },
  { key: "halbanniere", nom: "Bannière chauve-souris", rayon: "mur", cote: "droite", prix: 45, limite: "halloween" },
  { key: "halguirlande", nom: "Guirlande d'Halloween", rayon: "plafond", cote: "gauche", prix: 60, limite: "halloween" },
];

export const decoInfo = (k: string) => DECOS.find((d) => d.key === k);
export const placesDe = (k: string): EmplacementDeco[] => RAYONS_DECO.find((r) => r.key === decoInfo(k)?.rayon)?.places || [];
/** Où se trouve un objet dans la pièce (ou null s'il est rangé). */
export const placeDe = (h: Habitat, k: string) => (Object.keys(h) as EmplacementDeco[]).find((em) => h[em] === k) || null;

/** Habitats enregistrés avant les côtés gauche / droite : on les convertit (rien n'est perdu). */
export function migrerHabitat(brut: Record<string, unknown>, possedes: string[]): Habitat {
  const h: Habitat = {};
  const poser = (em: EmplacementDeco, k: unknown) => { const key = String(k || ""); if (!key || !possedes.includes(key) || placeDe(h, key) || h[em]) return; if (!placesDe(key).includes(em)) return; h[em] = key; };
  for (const [em, k] of Object.entries(brut || {})) {
    const key = String(k || "");
    const d = decoInfo(key);
    if (!d) continue;
    if (em === "mur") poser(d.cote === "droite" ? "mur-droite" : "mur-gauche", key);
    else if (em === "plafond") poser(d.cote === "gauche" ? "plafond-gauche" : "plafond-droite", key);
    else if (em === "sol") poser("tapis", key);
    else if (em === "gauche") poser("sol-gauche", key);
    else if (em === "droite") poser("sol-droite", key);
    else poser(em as EmplacementDeco, key);
  }
  return h;
}

// Ambiance → image de la pièce ; les variantes de couleur reprennent la vue des fenêtres de leur pièce d'origine (teintée)
const AMBIANCE: Record<string, string> = { nebuleuse: "nebuleuse", ocean: "lune", couchant: "mars", aurore: "aurore", bonbon: "bonbon", menthe: "menthe", amethyste: "amethyste", glace: "glace", soleil: "soleil", sakura: "sakura", noelrose: "noel-rose", noelgivre: "noel-givre", noelrouge: "noel-rouge", noelsapin: "noel-sapin", halviolet: "hal-violet", halorange: "hal-orange", paqpeche: "paq-peche", paqlilas: "paq-lilas", paqrose: "paq-rose" };
const VARIANTE: Record<string, { base: string; teinte: number }> = { bonbon: { base: "nebuleuse", teinte: 48 }, menthe: { base: "nebuleuse", teinte: -128 }, amethyste: { base: "lune", teinte: 55 }, glace: { base: "mars", teinte: 180 }, soleil: { base: "mars", teinte: 22 }, sakura: { base: "aurore", teinte: 140 } };
const img = (k: string) => `url(/compagnon/habitats/${AMBIANCE[k]}.webp)`;

/** Ambiances : remplacent le fond de la scène (la nuit, la pièce s'assombrit). */
export const FONDS: Record<string, { jour: string; nuit: string }> = Object.fromEntries(
  Object.keys(AMBIANCE).map((k) => [k, { jour: `${img(k)} center / cover no-repeat`, nuit: `linear-gradient(#0b0420c4, #0b0420a8), ${img(k)} center / cover no-repeat` }])
);

// Taille de chaque objet : h = hauteur voulue (en % de la hauteur de la scène), w = largeur maximale (en % de la
// largeur de la scène). Sur une scène étroite (téléphone), l'objet rapetisse au lieu de déborder sur les autres.
// La scène est un conteneur CSS (cqh / cqw).
const TAILLE: Record<string, { h: number; w: number; anim?: string; haut?: number }> = {
  guirlande: { h: 22, w: 34 }, mobile: { h: 23, w: 27, anim: "hb-balance" }, lune: { h: 24, w: 18, anim: "hb-balance" },
  hublot: { h: 26, w: 24, haut: 25 }, poster: { h: 29, w: 22, haut: 23 }, etagere: { h: 18, w: 26, haut: 32 },
  tapis: { h: 22, w: 58 }, nuage: { h: 27, w: 50 }, herbe: { h: 25, w: 54 },
  plante: { h: 31, w: 21 }, lave: { h: 30, w: 14, anim: "hb-lueur" }, telescope: { h: 34, w: 23 },
  arcade: { h: 36, w: 22, anim: "hb-lueur" }, aquarium: { h: 30, w: 22 }, coffre: { h: 24, w: 22 },
  // Noël : le sapin et la cheminée sont les plus grands meubles de la pièce, les petits objets restent petits
  guirlandenoel: { h: 15, w: 42 }, couronnenoel: { h: 23, w: 22, anim: "hb-balance", haut: 20 }, chaussettes: { h: 21, w: 26, haut: 31 },
  sapinnoel: { h: 48, w: 32 }, cheminee: { h: 40, w: 36 }, traineau: { h: 30, w: 32 },
  cadeaux: { h: 19, w: 24 }, bougies: { h: 17, w: 14 }, boulenoel: { h: 20, w: 15 },
  // Halloween et Pâques : grands meubles (lits, arbres, bibliothèques) à la hauteur du sapin, petits objets à poser petits
  paqniche: { h: 32, w: 30 }, paqpanier: { h: 26, w: 32 }, paqarbrechat: { h: 44, w: 32 }, paqetagere: { h: 34, w: 26 }, paqcerisier: { h: 46, w: 36 }, paqbuisson: { h: 30, w: 22 }, paqtulipes: { h: 24, w: 16 }, paqlampe: { h: 22, w: 14 }, paqlanterne: { h: 20, w: 10 }, paqboule: { h: 17, w: 12 }, paqchocolat: { h: 16, w: 10 }, paqnid: { h: 14, w: 16 }, paqfenetre: { h: 27, w: 26, haut: 19 }, paqcadres: { h: 22, w: 20, haut: 22 }, paqguirlande: { h: 12, w: 34 }, hallitlune: { h: 36, w: 34 }, halfauteuil: { h: 24, w: 34 }, halbureau: { h: 36, w: 36 }, halbiblio: { h: 44, w: 30 }, halarbrechat: { h: 38, w: 30 }, halchaudron: { h: 20, w: 22 }, halcitrouilles: { h: 22, w: 20 }, halfantomes: { h: 24, w: 16 }, hallanterne: { h: 20, w: 10 }, halcage: { h: 20, w: 11 }, halboule: { h: 15, w: 10 }, halbocal: { h: 17, w: 11 }, halcoffre: { h: 18, w: 22 }, haltapislune: { h: 38, w: 90 }, haltapistoile: { h: 38, w: 90 }, halfenetre: { h: 28, w: 22, haut: 18 }, halcadre: { h: 20, w: 16, haut: 22 }, halbanniere: { h: 27, w: 16, haut: 18 }, halguirlande: { h: 12, w: 40 },
};
// Plafond : un objet suspendu à gauche, un autre à droite
const PLAFOND_HAUT: Record<string, string> = { guirlande: "-2%", mobile: "-1%", lune: "-1%", guirlandenoel: "0%", paqguirlande: "1%", halguirlande: "1%" };

function placement(k: string, em: EmplacementDeco): (CSSProperties & { anim?: string }) | null {
  const t = TAILLE[k];
  if (!t) return null;
  const r = TAILLE_IMG[k] || 1;
  const width = `min(${(t.h * r).toFixed(2)}cqh, ${t.w}cqw)`;
  const base = { width, anim: t.anim };
  if (em === "plafond-gauche") return { ...base, left: "24%", top: PLAFOND_HAUT[k] || "0%" };
  if (em === "plafond-droite") return { ...base, right: "24%", top: PLAFOND_HAUT[k] || "0%" };
  if (em === "tapis") return { ...base, left: "50%", bottom: "1%", transform: "translateX(-50%)" };
  if (em === "mur-gauche") return { ...base, left: "15%", top: `${t.haut ?? 22}%` };
  if (em === "mur-droite") return { ...base, right: "15%", top: `${t.haut ?? 22}%` };
  if (em === "sol-gauche") return { ...base, left: "4%", bottom: "8%" };
  if (em === "sol-droite") return { ...base, right: "4%", bottom: "8%" };
  return null;
}

// proportions des images (largeur / hauteur)
const TAILLE_IMG: Record<string, number> = {
  guirlande: 536 / 234, mobile: 363 / 275, lune: 211 / 326, hublot: 367 / 314, poster: 233 / 284, etagere: 541 / 227, tapis: 571 / 197, nuage: 454 / 193,
  herbe: 431 / 206, plante: 238 / 269, lave: 108 / 259, telescope: 250 / 271, arcade: 223 / 274, aquarium: 242 / 252, coffre: 262 / 218,
  guirlandenoel: 560 / 186, couronnenoel: 327 / 301, chaussettes: 380 / 262, sapinnoel: 412 / 503, cheminee: 490 / 436, traineau: 466 / 371, cadeaux: 386 / 245, bougies: 249 / 262, boulenoel: 227 / 281,
  paqniche: 297 / 312, paqpanier: 368 / 308, paqarbrechat: 292 / 321, paqetagere: 203 / 242, paqcerisier: 254 / 252, paqbuisson: 164 / 241, paqtulipes: 163 / 222, paqlampe: 123 / 180, paqlanterne: 109 / 213, paqboule: 129 / 175, paqchocolat: 107 / 177, paqnid: 195 / 146, paqfenetre: 211 / 234, paqcadres: 176 / 216, paqguirlande: 233 / 104, hallitlune: 292 / 300, halfauteuil: 300 / 204, halbureau: 297 / 277, halbiblio: 230 / 291, halarbrechat: 205 / 212, halchaudron: 188 / 153, halcitrouilles: 177 / 163, halfantomes: 136 / 165, hallanterne: 103 / 168, halcage: 101 / 151, halboule: 98 / 125, halbocal: 113 / 139, halcoffre: 178 / 129, haltapislune: 199 / 91, haltapistoile: 216 / 96, halfenetre: 125 / 179, halcadre: 105 / 144, halbanniere: 124 / 206, halguirlande: 347 / 107,
};

/** Point lumineux qui scintille (en % de l'objet). */
function Lueur({ x, y, t = 9, c = "#ffe7a8", d = 0 }: { x: number; y: number; t?: number; c?: string; d?: number }) {
  return <span className="hb-luciole" style={{ left: `${x}%`, top: `${y}%`, width: `${t}%`, background: `radial-gradient(circle, #fff 0%, ${c} 28%, ${c}00 70%)`, animationDelay: `${d}s` }} />;
}

// Effets animés posés sur chaque objet : lueurs, bulles, poissons, écran…
// Lueurs des objets d'Halloween et de Pâques : un halo doux et quelques éclats qui scintillent
const LUEURS: Record<string, { c: string; p: number[][] }> = {
  paqcerisier: { c: "255,200,230", p: [[30, 30], [70, 40]] },
  paqlampe: { c: "255,214,160", p: [[50, 40]] },
  paqlanterne: { c: "255,214,120", p: [[52, 58]] },
  paqboule: { c: "220,200,255", p: [[30, 25], [70, 35]] },
  paqfenetre: { c: "190,200,255", p: [[30, 30], [70, 45]] },
  paqguirlande: { c: "255,230,200", p: [[20, 60], [80, 60]] },
  hallitlune: { c: "255,220,140", p: [[60, 20], [75, 35]] },
  halbureau: { c: "255,190,110", p: [[37, 25], [55, 50]] },
  halchaudron: { c: "200,110,255", p: [[40, 10], [65, 5]] },
  halcitrouilles: { c: "255,150,50", p: [[45, 40], [55, 75]] },
  halfantomes: { c: "255,240,220", p: [[35, 20], [70, 45]] },
  hallanterne: { c: "255,170,70", p: [[50, 55]] },
  halcage: { c: "255,180,80", p: [[50, 55]] },
  halboule: { c: "200,140,255", p: [[40, 35], [65, 30]] },
  halbocal: { c: "255,220,120", p: [[35, 45], [65, 60]] },
  halfenetre: { c: "180,170,255", p: [[40, 30]] },
  halguirlande: { c: "255,190,90", p: [[10, 40], [50, 60], [90, 40]] },
};

function Effets({ k }: { k: string }) {
  const lu = LUEURS[k];
  if (lu)
    return (<><span className="hb-halo" style={{ left: "-20%", top: "-15%", width: "140%", height: "120%", background: `radial-gradient(closest-side, rgba(${lu.c},.38), rgba(${lu.c},0))` }} />{lu.p.map(([x, y], i) => <Lueur key={i} x={x} y={y} t={11} c={`rgb(${lu.c})`} d={i * 0.7} />)}</>);
  switch (k) {
    case "lave":
      return (
        <>
          <span className="hb-halo" style={{ left: "-60%", top: "-10%", width: "220%", height: "90%", background: "radial-gradient(closest-side, rgba(255,120,220,.5), rgba(255,120,220,0))" }} />
          <span className="hb-zone" style={{ left: "22%", top: "12%", width: "56%", height: "46%", borderRadius: "40% 40% 30% 30%" }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="hb-goutte" style={{ left: `${10 + ((i * 37) % 70)}%`, width: `${26 + (i % 3) * 10}%`, animationDuration: `${7 + i * 1.7}s`, animationDelay: `${-i * 2.3}s` }} />
            ))}
          </span>
        </>
      );
    case "aquarium":
      return (
        <span className="hb-zone" style={{ left: "11%", top: "21%", width: "79%", height: "54%", borderRadius: "45% 45% 35% 35%" }}>
          <span className="hb-reflet-eau" />
          {[0, 1].map((i) => (
            <span key={i} className="hb-poisson" style={{ top: `${28 + i * 30}%`, animationDuration: `${9 + i * 4}s`, animationDelay: `${-i * 5}s` }}>
              <svg viewBox="0 0 40 20" width="100%" height="100%"><path d="M4 10 Q16 0 28 10 Q16 20 4 10 Z" fill={i ? "#ffb3e0" : "#ffe27a"} /><path d="M28 10 L38 3 L36 10 L38 17 Z" fill={i ? "#ff8fd0" : "#ffc94a"} /><circle cx="10" cy="9" r="1.6" fill="#2b1640" /></svg>
            </span>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="hb-bulle-eau" style={{ left: `${18 + i * 20}%`, width: `${5 + (i % 2) * 3}%`, animationDuration: `${3.2 + i * 0.7}s`, animationDelay: `${-i * 0.9}s` }} />
          ))}
        </span>
      );
    case "arcade":
      return (
        <span className="hb-zone hb-ecran" style={{ left: "26%", top: "22%", width: "48%", height: "21%", borderRadius: "6%" }}>
          <span className="hb-defile" />
          <span className="hb-vaisseau" />
          <span className="hb-scan" />
        </span>
      );
    case "herbe":
      return (
        <>
          <Lueur x={23} y={-3} t={14} c="#8ff3ff" /><Lueur x={50} y={3} t={13} c="#8ff3ff" d={0.8} /><Lueur x={60} y={-2} t={13} c="#8ff3ff" d={1.6} />
          <Lueur x={6} y={44} t={9} d={0.4} /><Lueur x={86} y={60} t={9} d={1.2} /><Lueur x={36} y={70} t={8} d={2} />
        </>
      );
    case "plante":
      return (<><Lueur x={12} y={-2} t={30} c="#ff9fe0" /><Lueur x={65} y={18} t={28} c="#ff9fe0" d={1} /><Lueur x={41} y={37} t={26} c="#ff9fe0" d={2} /></>);
    case "guirlande":
      return (<>{[[3, 40], [21, 64], [70, 42], [53, 62], [36, 70], [87, 38]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={13} d={i * 0.45} />)}</>);
    case "lune":
      return (<><span className="hb-halo" style={{ left: "-25%", top: "15%", width: "150%", height: "85%", background: "radial-gradient(closest-side, rgba(255,230,150,.45), rgba(255,230,150,0))" }} /><Lueur x={42} y={30} t={26} d={0.5} /><Lueur x={60} y={84} t={30} d={1.4} /><Lueur x={10} y={52} t={22} c="#ffb3e0" d={2.1} /></>);
    case "mobile":
      return (<>{[[5, 42], [83, 40], [55, 75], [20, 70], [60, 30]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={14} d={i * 0.6} />)}</>);
    case "hublot":
      return (
        <span className="hb-zone" style={{ left: "17%", top: "13%", width: "66%", height: "77%", borderRadius: "50%" }}>
          <span className="hb-nuages" /><Lueur x={22} y={20} t={10} c="#bfe3ff" /><Lueur x={68} y={12} t={8} c="#bfe3ff" d={1.3} />
        </span>
      );
    case "telescope":
      return (<><Lueur x={70} y={4} t={20} c="#d6b3ff" /><Lueur x={68} y={48} t={26} d={0.9} /></>);
    case "poster":
      return (<>{[[18, 22], [74, 18], [70, 70], [22, 74]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={14} d={i * 0.7} />)}</>);
    case "etagere":
      return (<><Lueur x={45} y={2} t={10} d={0} /><Lueur x={58} y={22} t={11} d={0.9} /><Lueur x={16} y={10} t={9} c="#d6b3ff" d={1.6} /><Lueur x={80} y={5} t={9} c="#d6b3ff" d={2.2} /></>);
    case "nuage":
      return (<>{[[48, 8], [70, 28], [18, 40], [36, 60]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={12} d={i * 0.8} />)}</>);
    case "tapis":
      return (<>{[[16, 22], [32, 45], [62, 30], [80, 52]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={8} d={i * 0.8} />)}</>);
    case "coffre":
      return (<><span className="hb-zone" style={{ inset: 0 }}><span className="hb-brillance" /></span><Lueur x={44} y={42} t={16} d={0.5} /></>);
    // ── 🎄 Noël ──
    case "sapinnoel":
      return (
        <>
          <span className="hb-halo" style={{ left: "-15%", top: "-6%", width: "130%", height: "105%", background: "radial-gradient(closest-side, rgba(255,214,120,.32), rgba(255,214,120,0))" }} />
          <span className="hb-etoile-sapin" style={{ left: "50%", top: "5%" }} />
          {[[40.6, 39.4, "#ffe7a8"], [55.7, 62.7, "#ff9fd0"], [81.7, 70.3, "#ffe7a8"], [48.9, 48, "#9fd8ff"], [22.1, 55.1, "#ffe7a8"], [43.9, 54, "#ff9fd0"], [67.3, 79.3, "#ffe7a8"], [53.3, 75.8, "#9fd8ff"], [40.6, 68.3, "#ffe7a8"], [30, 72, "#c9a8ff"], [62, 36, "#ffe7a8"], [70, 55, "#9fd8ff"], [36, 26, "#ff9fd0"], [58, 22, "#ffe7a8"], [26, 80, "#ffe7a8"]].map(([x, y, c], i) => (
            <Lueur key={i} x={x as number} y={y as number} t={9} c={c as string} d={(i * 0.37) % 2.4} />
          ))}
        </>
      );
    case "cheminee":
      return (
        <>
          <span className="hb-halo hb-feu-halo" style={{ left: "10%", top: "45%", width: "80%", height: "70%", background: "radial-gradient(closest-side, rgba(255,150,60,.55), rgba(255,150,60,0))" }} />
          <span className="hb-zone" style={{ left: "35%", top: "58%", width: "30%", height: "34%", borderRadius: "45% 45% 8% 8%" }}>
            <span className="hb-feu" />
            {[0, 1, 2, 3].map((i) => <span key={i} className="hb-braise" style={{ left: `${22 + i * 17}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${2.2 + (i % 2) * 0.8}s` }} />)}
          </span>
          <span className="hb-flamme" style={{ left: "24%", top: "3.5%" }} /><span className="hb-flamme" style={{ left: "33.5%", top: "11%", animationDelay: "-.4s" }} />
          <Lueur x={73} y={10} t={12} c="#d6b3ff" d={0.6} /><Lueur x={50} y={26} t={8} d={1.2} />
        </>
      );
    case "bougies":
      return (
        <>
          <span className="hb-halo" style={{ left: "-30%", top: "-20%", width: "160%", height: "110%", background: "radial-gradient(closest-side, rgba(255,200,110,.45), rgba(255,200,110,0))" }} />
          <span className="hb-flamme grande" style={{ left: "42.7%", top: "12%" }} /><span className="hb-flamme grande" style={{ left: "67%", top: "39%", animationDelay: "-.5s" }} />
        </>
      );
    case "boulenoel":
      return (
        <>
          <span className="hb-zone" style={{ left: "8%", top: "2%", width: "84%", height: "64%", borderRadius: "50%" }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <span key={i} className="hb-flocon" style={{ left: `${8 + ((i * 41) % 84)}%`, animationDuration: `${3.4 + (i % 4) * 0.9}s`, animationDelay: `${-i * 0.8}s` }} />)}
            <span className="hb-brillance" />
          </span>
          <Lueur x={48} y={50} t={14} c="#ffd27a" d={0.3} /><Lueur x={63} y={20} t={12} d={1.1} /><Lueur x={50} y={73} t={12} d={1.8} />
        </>
      );
    case "guirlandenoel":
      return (<>{[[10.2, 55.8], [22.9, 72.2], [33, 52.7], [39.3, 84.7], [51.3, 34.8], [55, 59], [63.9, 83.4], [68.8, 52.7], [79.4, 69.2], [90.1, 56.6], [24.4, 45.9], [75, 47.2]].map(([x, y], i) => <Lueur key={i} x={x} y={y} t={6} c={i % 3 ? "#ffe7a8" : "#d6b3ff"} d={i * 0.33} />)}</>);
    case "couronnenoel":
      return (<><Lueur x={48.4} y={53} t={16} d={0.2} /><Lueur x={50.7} y={17.5} t={12} d={1} /><Lueur x={19.4} y={62.6} t={11} d={1.6} /><Lueur x={84.7} y={44.8} t={11} d={2.1} /><Lueur x={65.7} y={81.8} t={11} d={0.7} /></>);
    case "traineau":
      return (<><span className="hb-halo" style={{ left: "70%", top: "5%", width: "45%", height: "50%", background: "radial-gradient(closest-side, rgba(255,210,120,.6), rgba(255,210,120,0))" }} /><Lueur x={92.6} y={27} t={12} d={0.4} /><span className="hb-zone" style={{ inset: 0 }}><span className="hb-brillance" /></span><Lueur x={35.4} y={37.8} t={8} d={1.3} /><Lueur x={66} y={38.5} t={9} d={2} /></>);
    case "cadeaux":
      return (<><span className="hb-zone" style={{ inset: 0 }}><span className="hb-brillance" /></span><Lueur x={30} y={30} t={10} d={0.3} /><Lueur x={75} y={45} t={9} d={1.4} /><Lueur x={22} y={80} t={10} d={2.2} /></>);
    case "chaussettes":
      return (<><Lueur x={18} y={58} t={9} d={0.5} /><Lueur x={52} y={60} t={9} d={1.3} /><Lueur x={86} y={55} t={9} d={2} /></>);
    default:
      return null;
  }
}

const BOUGE: Record<string, string> = { herbe: "hb-ondule", plante: "hb-feuilles", chaussettes: "hb-balance-doux", sapinnoel: "hb-sapin", paqguirlande: "hb-balance-doux", halguirlande: "hb-balance-doux", halbanniere: "hb-balance-doux", paqtulipes: "hb-feuilles", paqcerisier: "hb-feuilles" };

// La nuit : la partie lumineuse de l'objet reste éclairée (découpée dans l'image) et diffuse un halo doux.
const VEILLEUSE: Record<string, { clip?: string; halo: string; c: string }> = {
  paqcerisier: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,200,230" },
  paqlampe: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,214,160" },
  paqlanterne: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,214,120" },
  paqboule: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "220,200,255" },
  paqfenetre: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "190,200,255" },
  paqguirlande: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,230,200" },
  hallitlune: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,220,140" },
  halbureau: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,190,110" },
  halchaudron: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "200,110,255" },
  halcitrouilles: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,150,50" },
  halfantomes: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,240,220" },
  hallanterne: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,170,70" },
  halcage: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,180,80" },
  halboule: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "200,140,255" },
  halbocal: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,220,120" },
  halfenetre: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "180,170,255" },
  halguirlande: { halo: "left:-30%;top:-25%;width:160%;height:140%", c: "255,190,90" },
  lave: { clip: "ellipse(24% 34% at 50% 40%)", halo: "left:-90%;top:-15%;width:280%;height:110%", c: "255,127,214" },
  aquarium: { clip: "ellipse(41% 30% at 50% 47%)", halo: "left:-35%;top:-20%;width:170%;height:140%", c: "107,196,255" },
  arcade: { clip: "inset(22% 26% 57% 26% round 6%)", halo: "left:-10%;top:0%;width:120%;height:65%", c: "107,196,255" },
  lune: { clip: "inset(0 0 0 0)", halo: "left:-40%;top:-10%;width:180%;height:130%", c: "255,230,150" },
  hublot: { clip: "ellipse(33% 38% at 50% 51%)", halo: "left:-20%;top:-20%;width:140%;height:140%", c: "160,200,255" },
  mobile: { halo: "left:-15%;top:20%;width:130%;height:80%", c: "255,226,122" },
  guirlande: { halo: "left:-10%;top:10%;width:120%;height:90%", c: "255,226,122" },
  poster: { halo: "left:-15%;top:-15%;width:130%;height:130%", c: "201,168,255" },
  etagere: { halo: "left:0%;top:-40%;width:100%;height:110%", c: "214,179,255" },
  plante: { halo: "left:-20%;top:-20%;width:140%;height:90%", c: "255,159,224" },
  herbe: { halo: "left:-5%;top:-30%;width:110%;height:120%", c: "143,243,255" },
  telescope: { halo: "left:20%;top:-25%;width:90%;height:80%", c: "214,179,255" },
  nuage: { halo: "left:-10%;top:-10%;width:120%;height:120%", c: "255,240,200" },
  coffre: { halo: "left:5%;top:5%;width:90%;height:80%", c: "255,226,122" },
  tapis: { halo: "left:0;top:-20%;width:100%;height:140%", c: "255,226,122" },
  // Noël : la nuit, le sapin, le feu de cheminée, les bougies et la lanterne éclairent la pièce
  sapinnoel: { clip: "polygon(50% 0, 88% 78%, 12% 78%)", halo: "left:-30%;top:-10%;width:160%;height:110%", c: "255,214,120" },
  cheminee: { clip: "inset(56% 34% 8% 34% round 30% 30% 4% 4%)", halo: "left:-30%;top:20%;width:160%;height:110%", c: "255,140,50" },
  bougies: { clip: "inset(0 25% 45% 25%)", halo: "left:-60%;top:-40%;width:220%;height:150%", c: "255,190,100" },
  boulenoel: { clip: "ellipse(42% 32% at 50% 33%)", halo: "left:-35%;top:-25%;width:170%;height:110%", c: "200,170,255" },
  guirlandenoel: { halo: "left:-5%;top:0%;width:110%;height:130%", c: "255,226,122" },
  traineau: { clip: "inset(5% 0 55% 82%)", halo: "left:55%;top:-10%;width:70%;height:70%", c: "255,210,120" },
  couronnenoel: { halo: "left:-10%;top:-10%;width:120%;height:120%", c: "255,226,122" },
};
const css = (t: string) => Object.fromEntries(t.split(";").map((d) => d.split(":")).map(([k, v]) => [k, v]));

// La nuit, les objets s'assombrissent ; leurs lueurs (lave, aquarium, étoiles…) restent allumées.
function Objet({ k, em, nuit = false }: { k: string; em: EmplacementDeco; nuit?: boolean }) {
  const p = placement(k, em);
  if (!p) return null;
  const { anim, ...style } = p;
  // à droite, les objets « tournés » vers la gauche sont retournés pour regarder vers le centre de la pièce
  const miroir = (em === "mur-droite" || em === "sol-droite") ? decoInfo(k)?.cote === "gauche" : (em === "mur-gauche" || em === "sol-gauche") ? decoInfo(k)?.cote === "droite" : false;
  return (
    <span aria-hidden className={anim} style={{ position: "absolute", pointerEvents: "none", aspectRatio: String(TAILLE_IMG[k] || 1), ...style, ...(miroir ? { scale: "-1 1" } : {}) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/compagnon/decos/${k}.webp`} alt="" draggable={false} className={BOUGE[k]} style={{ display: "block", width: "100%", height: "100%", filter: nuit ? "brightness(.36) saturate(.7) drop-shadow(0 6px 10px rgba(10,4,30,.35))" : "drop-shadow(0 6px 10px rgba(10,4,30,.35))", transition: "filter 1.2s ease" }} />
      {nuit && VEILLEUSE[k] && (
        <>
          <span className="hb-veille" style={{ position: "absolute", ...css(VEILLEUSE[k].halo), background: `radial-gradient(closest-side, rgba(${VEILLEUSE[k].c},.38), rgba(${VEILLEUSE[k].c},0))` }} />
          {VEILLEUSE[k].clip && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/compagnon/decos/${k}.webp`} alt="" draggable={false} className={`hb-veille-img ${BOUGE[k] || ""}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", clipPath: VEILLEUSE[k].clip }} />
          )}
        </>
      )}
      <Effets k={k} />
    </span>
  );
}

// ── La vue par les fenêtres des ambiances (mêmes fenêtres dans les 4 pièces) ──
function VueFenetres({ fond }: { fond: string }) {
  const v = VARIANTE[fond];
  const amb = v ? v.base : AMBIANCE[fond];
  if (!amb) return null;
  const etoiles = [[30, 120], [62, 210], [18, 300], [50, 380], [1150, 140], [1180, 260], [1135, 330], [1170, 400]];
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", filter: v ? `hue-rotate(${v.teinte}deg)` : undefined }}>
      <defs>
        <clipPath id="hb-fen"><rect x="-40" y="64" width="126" height="376" rx="44" /><rect x="1114" y="64" width="126" height="376" rx="44" /></clipPath>
        <filter id="hb-flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <g clipPath="url(#hb-fen)">
        {amb === "nebuleuse" && (
          <g filter="url(#hb-flou)" opacity=".55">
            <ellipse className="hb-derive" cx="40" cy="260" rx="70" ry="40" fill="#ff8ad8" />
            <ellipse className="hb-derive2" cx="1160" cy="200" rx="70" ry="44" fill="#a98bff" />
            <ellipse className="hb-derive2" cx="20" cy="380" rx="60" ry="30" fill="#b48cff" />
          </g>
        )}
        {amb === "mars" && (
          <g filter="url(#hb-flou)" opacity=".5">
            <ellipse className="hb-vent" cx="0" cy="300" rx="110" ry="18" fill="#ffd2a8" />
            <ellipse className="hb-vent2" cx="1150" cy="340" rx="110" ry="16" fill="#ffc28f" />
            <ellipse className="hb-vent" cx="1150" cy="180" rx="90" ry="14" fill="#ffe0c4" />
          </g>
        )}
        {amb === "aurore" && (
          <g filter="url(#hb-flou)" opacity=".6">
            <path className="hb-aurore" d="M-40 150 Q20 90 90 170 L90 230 Q20 160 -40 220 Z" fill="#7dffc8" />
            <path className="hb-aurore2" d="M1110 120 Q1170 70 1240 140 L1240 200 Q1170 140 1110 190 Z" fill="#8ee7ff" />
          </g>
        )}
        {amb === "lune" && <line className="hb-filante" x1="1120" y1="110" x2="1160" y2="90" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
        {etoiles.map(([x, y], i) => (
          <circle key={i} className="hb-scint" cx={x} cy={y} r={amb === "mars" ? 1.6 : 2.4} fill="#fff" style={{ animationDelay: `${i * 0.37}s` }} />
        ))}
      </g>
    </svg>
  );
}

/** Toutes les décorations installées, à placer DANS la scène (derrière la créature). */
export function DecorScene({ habitat, nuit = false }: { habitat: Habitat; nuit?: boolean }) {
  return (
    <>
      <style>{`
        .hb-balance{transform-origin:50% 0;animation:hbBal 6s ease-in-out infinite}@keyframes hbBal{50%{transform:rotate(2.5deg)}}
        .hb-luciole{position:absolute;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);mix-blend-mode:screen;animation:hbLuc 2.6s ease-in-out infinite}
        @keyframes hbLuc{0%,100%{opacity:.25;scale:.7}50%{opacity:1;scale:1.15}}
        .hb-halo{position:absolute;pointer-events:none;mix-blend-mode:screen;animation:hbHalo 3.6s ease-in-out infinite}@keyframes hbHalo{50%{opacity:.45}}
        .hb-zone{position:absolute;overflow:hidden}
        .hb-goutte{position:absolute;bottom:-30%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff2fb,#ffb3ea 45%,#ff7fd6);opacity:.85;animation:hbGoutte 8s ease-in-out infinite}
        @keyframes hbGoutte{0%{transform:translateY(0) scale(.8,1.1)}50%{transform:translateY(-260%) scale(1.1,.9)}100%{transform:translateY(0) scale(.8,1.1)}}
        .hb-reflet-eau{position:absolute;inset:-20% -50%;background:repeating-linear-gradient(100deg,rgba(255,255,255,0) 0 22px,rgba(255,255,255,.14) 30px,rgba(255,255,255,0) 40px);animation:hbEau 6s linear infinite}
        @keyframes hbEau{to{transform:translateX(80px)}}
        .hb-poisson{position:absolute;left:0;width:16%;aspect-ratio:2;animation:hbNage 10s ease-in-out infinite}
        @keyframes hbNage{0%{transform:translateX(-120%) scaleX(1)}45%{transform:translateX(560%) scaleX(1)}50%{transform:translateX(560%) scaleX(-1)}95%{transform:translateX(-120%) scaleX(-1)}100%{transform:translateX(-120%) scaleX(1)}}
        .hb-bulle-eau{position:absolute;bottom:-10%;aspect-ratio:1;border-radius:50%;border:1px solid rgba(255,255,255,.8);background:rgba(255,255,255,.18);animation:hbBulleEau 3.5s ease-in infinite}
        @keyframes hbBulleEau{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-700%) translateX(20%);opacity:0}}
        .hb-ecran{background:#140a33;box-shadow:inset 0 0 12px #6bc4ff88,0 0 16px #6bc4ff55;animation:hbEcran 2.2s ease-in-out infinite}
        @keyframes hbEcran{50%{box-shadow:inset 0 0 16px #a98bffaa,0 0 24px #a98bff77}}
        .hb-defile{position:absolute;inset:0;background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/14px 12px,radial-gradient(circle,#ffe27a 0 1px,transparent 1.5px) 7px 5px/22px 18px;animation:hbDefile 1.6s linear infinite}
        @keyframes hbDefile{to{background-position:-14px 0,-15px 5px}}
        .hb-vaisseau{position:absolute;left:18%;top:42%;width:14%;aspect-ratio:1.4;background:linear-gradient(90deg,#ff7fd6,#ffe27a);clip-path:polygon(0 0,100% 50%,0 100%,22% 50%);animation:hbVaisseau 2.8s ease-in-out infinite}
        @keyframes hbVaisseau{25%{transform:translateY(-70%)}75%{transform:translateY(70%)}}
        .hb-scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px)}
        .hb-ondule{transform-origin:50% 100%;animation:hbOnd 4s ease-in-out infinite}@keyframes hbOnd{0%,100%{transform:skewX(0)}50%{transform:skewX(3.5deg)}}
        .hb-feuilles{transform-origin:50% 92%;animation:hbFeuilles 5s ease-in-out infinite}@keyframes hbFeuilles{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.4deg)}}
        .hb-nuages{position:absolute;left:-60%;right:-60%;top:58%;height:30%;background:radial-gradient(ellipse 18% 60% at 20% 60%,#fff 30%,#fff0 70%),radial-gradient(ellipse 14% 50% at 45% 50%,#fff 30%,#fff0 70%),radial-gradient(ellipse 20% 55% at 75% 65%,#fff 30%,#fff0 70%);opacity:.6;filter:blur(1.5px);animation:hbNuages 16s linear infinite}
        @keyframes hbNuages{from{transform:translateX(-18%)}to{transform:translateX(18%)}}
        .hb-brillance{position:absolute;top:-20%;bottom:-20%;width:18%;left:-30%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));transform:skewX(-18deg);animation:hbBrille 5s ease-in-out infinite;mix-blend-mode:screen}
        @keyframes hbBrille{0%,55%{left:-30%}85%,100%{left:120%}}
        .hb-scint{animation:hbScint 2.4s ease-in-out infinite}@keyframes hbScint{50%{opacity:.2}}
        .hb-etoile-sapin{position:absolute;width:26%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#fff 0%,#ffe07a 22%,rgba(255,214,90,0) 70%);mix-blend-mode:screen;animation:hbEtoile 2.8s ease-in-out infinite}
        @keyframes hbEtoile{0%,100%{opacity:.55;scale:.85}50%{opacity:1;scale:1.25}}
        .hb-sapin{transform-origin:50% 95%;animation:hbSapin 7s ease-in-out infinite}@keyframes hbSapin{0%,100%{transform:rotate(-.4deg)}50%{transform:rotate(.5deg)}}
        .hb-balance-doux{transform-origin:50% 0;animation:hbBal2 4.5s ease-in-out infinite}@keyframes hbBal2{50%{transform:rotate(1.6deg)}}
        .hb-feu{position:absolute;left:8%;right:8%;bottom:-6%;height:96%;background:radial-gradient(ellipse 30% 48% at 50% 82%,#fff6c8 0%,#ffd060 30%,rgba(255,120,30,.75) 58%,rgba(255,80,20,0) 78%),radial-gradient(ellipse 22% 38% at 30% 86%,rgba(255,170,60,.85),rgba(255,90,20,0) 75%),radial-gradient(ellipse 22% 40% at 70% 86%,rgba(255,170,60,.85),rgba(255,90,20,0) 75%);mix-blend-mode:screen;transform-origin:50% 100%;animation:hbFeu .9s ease-in-out infinite alternate}
        @keyframes hbFeu{0%{transform:scale(1,1);opacity:.75}35%{transform:scale(1.05,1.12) skewX(2deg);opacity:1}70%{transform:scale(.96,1.05) skewX(-2deg);opacity:.85}100%{transform:scale(1.03,.94);opacity:.95}}
        .hb-feu-halo{animation:hbFeuHalo 1.3s ease-in-out infinite alternate}@keyframes hbFeuHalo{0%{opacity:.6}100%{opacity:1}}
        .hb-braise{position:absolute;bottom:12%;width:4%;aspect-ratio:1;border-radius:50%;background:#ffd27a;box-shadow:0 0 6px #ff9a3c;animation:hbBraise 2.6s ease-out infinite}
        @keyframes hbBraise{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translate(18%,-420%);opacity:0}}
        .hb-flamme{position:absolute;width:4.5%;aspect-ratio:.6;transform:translate(-50%,-50%);border-radius:50% 50% 45% 45%/62% 62% 38% 38%;background:radial-gradient(ellipse at 50% 70%,#fff 0%,#ffe48a 40%,rgba(255,170,60,0) 75%);mix-blend-mode:screen;animation:hbFlamme 1.1s ease-in-out infinite alternate}
        .hb-flamme.grande{width:13%}
        @keyframes hbFlamme{0%{scale:1 1;rotate:-2deg;opacity:.8}50%{scale:1.08 1.15;rotate:2deg;opacity:1}100%{scale:.95 1.04;rotate:-1deg;opacity:.9}}
        .hb-flocon{position:absolute;top:-8%;width:4.5%;aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:0 0 3px #fff;opacity:.9;animation:hbFlocon 4s linear infinite}
        @keyframes hbFlocon{0%{transform:translate(0,0)}50%{transform:translate(60%,700%)}100%{transform:translate(-30%,1500%);opacity:.2}}
        .hb-derive{animation:hbDer 14s ease-in-out infinite}@keyframes hbDer{50%{transform:translate(20px,-60px)}}
        .hb-derive2{animation:hbDer2 18s ease-in-out infinite}@keyframes hbDer2{50%{transform:translate(-20px,70px)}}
        .hb-vent{animation:hbVent 12s linear infinite}@keyframes hbVent{from{transform:translateX(-160px)}to{transform:translateX(160px)}}
        .hb-vent2{animation:hbVent 17s linear infinite reverse}
        .hb-aurore{animation:hbAur 7s ease-in-out infinite}@keyframes hbAur{50%{transform:translateY(30px) skewY(-8deg);opacity:.5}}
        .hb-aurore2{animation:hbAur 9s ease-in-out infinite reverse}
        .hb-filante{opacity:0;animation:hbFil 7s ease-in infinite}@keyframes hbFil{0%,80%{opacity:0;transform:translate(0,0)}84%{opacity:1}100%{opacity:0;transform:translate(-90px,60px)}}
        .hb-veille{pointer-events:none;mix-blend-mode:screen;animation:hbVeille 4.5s ease-in-out infinite,hbAllume 1.4s ease-out both}@keyframes hbVeille{50%{opacity:.7}}@keyframes hbAllume{from{opacity:0}}
        .hb-veille-img{filter:brightness(.9) saturate(1.1);animation:hbAllume 1.4s ease-out both}
        @media (prefers-reduced-motion: reduce){[class*="hb-"]{animation:none!important}}
      `}</style>
      {habitat.fond && <VueFenetres fond={habitat.fond} />}
      {(["mur-gauche", "mur-droite", "plafond-gauche", "plafond-droite", "tapis", "sol-gauche", "sol-droite"] as EmplacementDeco[]).map((em) => (habitat[em] ? <Objet key={em} k={habitat[em]!} em={em} nuit={nuit} /> : null))}
    </>
  );
}

/** Petite vignette pour la boutique. */
export function DecoApercu({ k }: { k: string }) {
  const d = decoInfo(k);
  if (!d) return null;
  if (d.rayon === "fond")
    return <span aria-hidden className="block h-[52px] w-[76px] rounded-xl border border-white/15" style={{ background: FONDS[k]?.jour }} />;
  return (
    <span aria-hidden className="flex h-[56px] w-[84px] items-center justify-center rounded-xl bg-[#1a0f38]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/compagnon/decos/${k}.webp`} alt="" className="max-h-[50px] max-w-[76px] object-contain" draggable={false} />
    </span>
  );
}

// ============================================================
// CRÉATURES DU COMPAGNON — illustrations de Cycylive
// ============================================================
// 5 espèces × 5 humeurs (content, normal, dort, fâché, triste), en bébé et en adulte :
// public/compagnon/<espece>-<b|a>-<humeur>.webp (toile 460 × 440, pieds sur la même ligne).
// Les effets (étoiles, ZzZ, bouffées de colère) sont des images à part, animées ici ;
// les larmes coulent depuis les yeux. Les accessoires (boutique) se calent sur les repères
// mesurés pour chaque image (yeux, haut de la tête, bouche) : lib/compagnonSprites.json.

import type { CSSProperties } from "react";
import REPERES from "@/lib/compagnonSprites.json";

export type Espece = "chat" | "alien" | "dragon" | "poulpe" | "robot";
export type Humeur = "content" | "normal" | "triste" | "fache";
export type Emplacement = "tete" | "yeux" | "cou";
export type Tenue = Partial<Record<Emplacement, string>>;

export const ESPECES: { key: Espece; nom: string; nomParDefaut: string; description: string; couleur: string; clair: string; fonce: string }[] = [
  { key: "chat", nom: "Chat de l'espace", nomParDefaut: "Minou Nova", description: "Curieux et câlin, il ne quitte jamais son casque.", couleur: "#b57cff", clair: "#eadcff", fonce: "#7b38ff" },
  { key: "alien", nom: "Petit alien", nomParDefaut: "Zorblin", description: "Venu d'une planète lointaine, il adore les bonbons.", couleur: "#6fe3b0", clair: "#d9fbe9", fonce: "#23a874" },
  { key: "dragon", nom: "Dragon lunaire", nomParDefaut: "Lunix", description: "Un petit dragon qui crache des paillettes d'étoiles.", couleur: "#7cc4ff", clair: "#dcefff", fonce: "#3b7fe0" },
  { key: "poulpe", nom: "Poulpe cosmique", nomParDefaut: "Tentacla", description: "Huit bras pour faire huit câlins à la fois.", couleur: "#ff8cc8", clair: "#ffe0f0", fonce: "#d9468f" },
  { key: "robot", nom: "Mini-CycyBot", nomParDefaut: "Bip", description: "Le petit frère de CycyBot, carbure aux étoiles.", couleur: "#9d5cff", clair: "#e2d2ff", fonce: "#5a1fd1" },
];

export function especeInfo(e: Espece) {
  return ESPECES.find((x) => x.key === e) || ESPECES[0];
}

// ── Boutique d'accessoires ──────────────────────────────────

/** Édition limitée de Noël : en boutique du 1er au 31 décembre (heure de Paris) ; ce qui est acheté est gardé pour toujours. */
export function editionNoelOuverte(d = new Date()): boolean {
  const m = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", month: "numeric" }).format(d);
  return m === "12";
}

/** Éditions limitées : en boutique seulement pendant leur fête (gardées pour toujours une fois achetées). */
export type Limite = "noel" | "halloween" | "paques";
export const NOM_LIMITE: Record<Limite, string> = { noel: "❄️ Édition limitée Noël", halloween: "🎃 Édition limitée Halloween", paques: "🐣 Édition limitée Pâques" };
export const ACCESSOIRES: { key: string; nom: string; emplacement: Emplacement; prix: number; limite?: Limite }[] = [
  { key: "fleur", nom: "Fleur des étoiles", emplacement: "tete", prix: 40 },
  { key: "noeud", nom: "Gros nœud", emplacement: "tete", prix: 50 },
  { key: "casquette", nom: "Casquette gamer", emplacement: "tete", prix: 70 },
  { key: "bonnet", nom: "Bonnet à pompon", emplacement: "tete", prix: 90 },
  { key: "hautdeforme", nom: "Haut-de-forme", emplacement: "tete", prix: 140 },
  { key: "sorciere", nom: "Chapeau de sorcier·e", emplacement: "tete", prix: 160 },
  { key: "couronne", nom: "Couronne royale", emplacement: "tete", prix: 220 },
  { key: "aureole", nom: "Auréole", emplacement: "tete", prix: 260 },
  { key: "monocle", nom: "Monocle chic", emplacement: "yeux", prix: 60 },
  { key: "soleil", nom: "Lunettes de soleil", emplacement: "yeux", prix: 90 },
  { key: "coeurs", nom: "Lunettes cœur", emplacement: "yeux", prix: 120 },
  { key: "papillon", nom: "Nœud papillon", emplacement: "cou", prix: 50 },
  { key: "echarpe", nom: "Écharpe douillette", emplacement: "cou", prix: 80 },
  { key: "collier", nom: "Collier étoile", emplacement: "cou", prix: 130 },
  // 🎄 Édition limitée de Noël (décembre)
  { key: "bonnetnoel", nom: "Bonnet du Père Noël", emplacement: "tete", prix: 120, limite: "noel" },
  { key: "bonnettricot", nom: "Bonnet tricoté d'hiver", emplacement: "tete", prix: 100, limite: "noel" },
  { key: "serretete", nom: "Bois de renne", emplacement: "tete", prix: 110, limite: "noel" },
  { key: "cacheoreilles", nom: "Cache-oreilles douillet", emplacement: "tete", prix: 110, limite: "noel" },
  { key: "lunettesnoel", nom: "Lunettes des fêtes", emplacement: "yeux", prix: 130, limite: "noel" },
  { key: "collierclochette", nom: "Collier à clochette", emplacement: "cou", prix: 90, limite: "noel" },
  { key: "colliernoeud", nom: "Ruban de Noël", emplacement: "cou", prix: 80, limite: "noel" },
  { key: "echarpenoel", nom: "Écharpe de laine", emplacement: "cou", prix: 90, limite: "noel" },
  // Halloween et Pâques (éditions limitées)
  { key: "hsorciere", nom: "Chapeau de sorcière étoilé", emplacement: "tete", prix: 120, limite: "halloween" },
  { key: "hfantome", nom: "Capuche fantôme", emplacement: "tete", prix: 100, limite: "halloween" },
  { key: "hcitrouille", nom: "Casque citrouille", emplacement: "tete", prix: 110, limite: "halloween" },
  { key: "hchauvesouris", nom: "Serre-tête chauve-souris", emplacement: "tete", prix: 90, limite: "halloween" },
  { key: "hchat", nom: "Capuche chat noir", emplacement: "tete", prix: 100, limite: "halloween" },
  { key: "hdiable", nom: "Cornes de diablotin", emplacement: "tete", prix: 90, limite: "halloween" },
  { key: "hmomie", nom: "Bandages de momie", emplacement: "tete", prix: 100, limite: "halloween" },
  { key: "hhautdeforme", nom: "Haut-de-forme macabre", emplacement: "tete", prix: 120, limite: "halloween" },
  { key: "htoile", nom: "Diadème toile d’araignée", emplacement: "tete", prix: 110, limite: "halloween" },
  { key: "hlune", nom: "Capuche de lune", emplacement: "tete", prix: 100, limite: "halloween" },
  { key: "hroses", nom: "Couronne de roses", emplacement: "tete", prix: 110, limite: "halloween" },
  { key: "hlunfantome", nom: "Lunettes fantômes", emplacement: "yeux", prix: 80, limite: "halloween" },
  { key: "hlunchauve", nom: "Lunettes chauve-souris", emplacement: "yeux", prix: 80, limite: "halloween" },
  { key: "hluncitrouille", nom: "Lunettes citrouille", emplacement: "yeux", prix: 80, limite: "halloween" },
  { key: "hlunflammes", nom: "Lunettes flammes", emplacement: "yeux", prix: 90, limite: "halloween" },
  { key: "hlunetoiles", nom: "Lunettes étoiles maudites", emplacement: "yeux", prix: 80, limite: "halloween" },
  { key: "hlunpixel", nom: "Lunettes pixel", emplacement: "yeux", prix: 70, limite: "halloween" },
  { key: "hfoulard", nom: "Foulard chauve-souris", emplacement: "cou", prix: 80, limite: "halloween" },
  { key: "hecharpe", nom: "Écharpe tête de mort", emplacement: "cou", prix: 80, limite: "halloween" },
  { key: "hcollier", nom: "Collier citrouille", emplacement: "cou", prix: 70, limite: "halloween" },
  { key: "hnoeudcrane", nom: "Nœud tête de mort", emplacement: "cou", prix: 70, limite: "halloween" },
  { key: "hchaine", nom: "Pendentif chauve-souris", emplacement: "cou", prix: 90, limite: "halloween" },
  { key: "hnoeudaraignee", nom: "Nœud araignée", emplacement: "cou", prix: 70, limite: "halloween" },
  { key: "pserrelapin", nom: "Serre-tête lapin", emplacement: "tete", prix: 90, limite: "paques" },
  { key: "ppaille", nom: "Chapeau de paille fleuri", emplacement: "tete", prix: 100, limite: "paques" },
  { key: "pcoquille", nom: "Coquille de poussin", emplacement: "tete", prix: 110, limite: "paques" },
  { key: "poreilles", nom: "Couronne oreilles de lapin", emplacement: "tete", prix: 100, limite: "paques" },
  { key: "phautdeforme", nom: "Haut-de-forme de Pâques", emplacement: "tete", prix: 120, limite: "paques" },
  { key: "plunlapin", nom: "Lunettes lapin", emplacement: "yeux", prix: 80, limite: "paques" },
  { key: "pluncarotte", nom: "Lunettes carotte", emplacement: "yeux", prix: 80, limite: "paques" },
  { key: "pluncoquille", nom: "Lunettes coquille", emplacement: "yeux", prix: 80, limite: "paques" },
  { key: "pluncoeurs", nom: "Lunettes cœurs fleuris", emplacement: "yeux", prix: 80, limite: "paques" },
  { key: "plunetoiles", nom: "Lunettes étoiles irisées", emplacement: "yeux", prix: 80, limite: "paques" },
  { key: "pbandana", nom: "Bandana vichy", emplacement: "cou", prix: 70, limite: "paques" },
  { key: "pnoeudcloche", nom: "Nœud à clochette", emplacement: "cou", prix: 80, limite: "paques" },
  { key: "pfleurs", nom: "Collier de fleurs", emplacement: "cou", prix: 80, limite: "paques" },
  { key: "pecharpe", nom: "Écharpe lapin", emplacement: "cou", prix: 80, limite: "paques" },
  { key: "pcollier", nom: "Collier lapin", emplacement: "cou", prix: 70, limite: "paques" },
];


type Fx = { f: string; x: number; y: number; l: number; h: number; fixe: boolean };
type Repere = { yeux: [number, number]; oeilG: [number, number]; oeilD: [number, number]; ecart: number; angle?: number; tete: number; teteX?: number; bouche: [number, number]; larmes: [number, number][]; fx: Fx[]; crane?: [number, number, number, number, number] };
const R = REPERES as unknown as Record<string, Record<string, Repere>>;

// Placement des accessoires sur le crâne de chaque image (lib/compagnonSprites.json → crane) :
// une ellipse [cx, cy, rx, ry, angle] (en % de la toile, angle en degrés) mesurée pour chaque espèce,
// chaque âge et chaque humeur — la tête du compagnon content n'est ni à la même hauteur ni inclinée pareil.
// Les accessoires suivent cette ellipse : ils se posent dessus, épousent sa largeur et son inclinaison.
//
// chapeau : (bx, by) point de l'image posé sur le crâne, à la profondeur f (0 = sommet, 1 = milieu de la tête) ;
//           bw : part de la largeur de l'image qui épouse la largeur du crâne à la profondeur fw (= f par défaut) ;
//           ety : hauteur dans l'image des parties latérales (oreillettes…), étirée pour tomber à la profondeur fw.
// contour : posé sur le bord du crâne, à phi degrés du sommet ; k : largeur en rayons du crâne.
// cou : sous le menton ; k : largeur en rayons du crâne.
// yeux : les deux verres (gx, dx) sur les deux yeux, à la hauteur by.
type Place =
  | { m: "chapeau"; bx: number; by: number; bw: number; f: number; fw?: number; ety?: number; rot?: number }
  | { m: "contour"; bx: number; by: number; k: number; phi: number; ins?: number; rot?: number }
  | { m: "cou"; bx: number; by: number; k: number }
  | { m: "yeux"; gx: number; dx: number; by: number; e?: number }
  | { m: "monocle"; bx: number; by: number; k: number };
const PLACE: Record<string, Place> = {
  bonnet: { m: "chapeau", bx: 0.5, by: 0.93, bw: 0.92, f: 0.42 },
  bonnettricot: { m: "chapeau", bx: 0.5, by: 0.93, bw: 0.92, f: 0.42 },
  bonnetnoel: { m: "chapeau", bx: 0.42, by: 0.86, bw: 0.8, f: 0.45, rot: -6 },
  casquette: { m: "chapeau", bx: 0.5, by: 0.86, bw: 0.88, f: 0.34 },
  hautdeforme: { m: "chapeau", bx: 0.5, by: 0.9, bw: 0.72, f: 0.15 },
  sorciere: { m: "chapeau", bx: 0.5, by: 0.9, bw: 0.85, f: 0.36 },
  couronne: { m: "chapeau", bx: 0.5, by: 0.92, bw: 0.8, f: 0.25 },
  aureole: { m: "chapeau", bx: 0.5, by: 0.3, bw: 1.2, f: -0.45, fw: 1 },
  serretete: { m: "chapeau", bx: 0.5, by: 0.42, bw: 0.86, f: 0.05, fw: 0.55, ety: 0.75 },
  cacheoreilles: { m: "chapeau", bx: 0.5, by: 0.06, bw: 0.8, f: 0.03, fw: 0.9, ety: 0.6 },
  noeud: { m: "contour", bx: 0.5, by: 0.55, k: 0.85, phi: -38, ins: 0.95, rot: -12 },
  fleur: { m: "contour", bx: 0.5, by: 0.5, k: 0.72, phi: 40, ins: 0.95 },
  lunettesnoel: { m: "yeux", gx: 0.29, dx: 0.79, by: 0.5 },
  coeurs: { m: "yeux", gx: 0.25, dx: 0.76, by: 0.47 },
  soleil: { m: "yeux", gx: 0.27, dx: 0.76, by: 0.5 },
  monocle: { m: "monocle", bx: 0.6, by: 0.32, k: 0.9 },
  collier: { m: "cou", bx: 0.5, by: 0.3, k: 1.2 },
  collierclochette: { m: "cou", bx: 0.5, by: 0.2, k: 1.15 },
  colliernoeud: { m: "cou", bx: 0.5, by: 0.3, k: 1.1 },
  echarpe: { m: "cou", bx: 0.5, by: 0.15, k: 1.3 },
  echarpenoel: { m: "cou", bx: 0.5, by: 0.15, k: 1.25 },
  papillon: { m: "cou", bx: 0.5, by: 0.45, k: 0.8 },
  hsorciere: { m: "chapeau", bx: 0.45, by: 0.82, bw: 0.64, f: 0.38 },
  hfantome: { m: "chapeau", bx: 0.5, by: 0.94, bw: 0.8, f: 0.5 },
  hcitrouille: { m: "chapeau", bx: 0.5, by: 0.92, bw: 0.74, f: 0.56 },
  hchauvesouris: { m: "chapeau", bx: 0.5, by: 0.55, bw: 0.62, f: 0.05, fw: 0.5, ety: 0.95 },
  hchat: { m: "chapeau", bx: 0.5, by: 0.95, bw: 0.95, f: 0.72 },
  hdiable: { m: "chapeau", bx: 0.5, by: 0.42, bw: 0.85, f: 0.05, fw: 0.45, ety: 0.62 },
  hmomie: { m: "chapeau", bx: 0.5, by: 0.78, bw: 0.85, f: 0.45 },
  hhautdeforme: { m: "chapeau", bx: 0.5, by: 0.85, bw: 0.6, f: 0.15 },
  htoile: { m: "chapeau", bx: 0.5, by: 0.45, bw: 0.9, f: 0.05, fw: 0.5, ety: 0.75 },
  hlune: { m: "chapeau", bx: 0.47, by: 0.95, bw: 0.95, f: 0.72 },
  hroses: { m: "chapeau", bx: 0.5, by: 0.85, bw: 0.9, f: 0.2 },
  hlunfantome: { m: "yeux", gx: 0.25, dx: 0.75, by: 0.42 },
  hlunchauve: { m: "yeux", gx: 0.37, dx: 0.63, by: 0.52, e: 0.78 },
  hluncitrouille: { m: "yeux", gx: 0.27, dx: 0.73, by: 0.52, e: 0.82 },
  hlunflammes: { m: "yeux", gx: 0.28, dx: 0.72, by: 0.55, e: 0.82 },
  hlunetoiles: { m: "yeux", gx: 0.25, dx: 0.75, by: 0.5, e: 0.86 },
  hlunpixel: { m: "yeux", gx: 0.27, dx: 0.73, by: 0.5 },
  hfoulard: { m: "cou", bx: 0.5, by: 0.15, k: 1.3 },
  hecharpe: { m: "cou", bx: 0.5, by: 0.15, k: 1.3 },
  hcollier: { m: "cou", bx: 0.5, by: 0.15, k: 1.15 },
  hnoeudcrane: { m: "cou", bx: 0.5, by: 0.35, k: 1.1 },
  hchaine: { m: "cou", bx: 0.5, by: 0.25, k: 1.35 },
  hnoeudaraignee: { m: "cou", bx: 0.5, by: 0.35, k: 0.85 },
  pserrelapin: { m: "chapeau", bx: 0.55, by: 0.82, bw: 0.78, f: 0.38 },
  ppaille: { m: "chapeau", bx: 0.5, by: 0.85, bw: 0.86, f: 0.38 },
  pcoquille: { m: "chapeau", bx: 0.5, by: 0.93, bw: 0.95, f: 0.6 },
  poreilles: { m: "chapeau", bx: 0.5, by: 0.7, bw: 0.75, f: 0.08, fw: 0.45, ety: 0.85 },
  phautdeforme: { m: "chapeau", bx: 0.5, by: 0.92, bw: 0.78, f: 0.22 },
  plunlapin: { m: "yeux", gx: 0.3, dx: 0.7, by: 0.65, e: 0.82 },
  pluncarotte: { m: "yeux", gx: 0.27, dx: 0.73, by: 0.55, e: 0.82 },
  pluncoquille: { m: "yeux", gx: 0.27, dx: 0.73, by: 0.6, e: 0.86 },
  pluncoeurs: { m: "yeux", gx: 0.25, dx: 0.75, by: 0.5, e: 0.9 },
  plunetoiles: { m: "yeux", gx: 0.25, dx: 0.75, by: 0.5, e: 0.86 },
  pbandana: { m: "cou", bx: 0.5, by: 0.15, k: 1.25 },
  pnoeudcloche: { m: "cou", bx: 0.5, by: 0.3, k: 0.9 },
  pfleurs: { m: "cou", bx: 0.5, by: 0.3, k: 1.2 },
  pecharpe: { m: "cou", bx: 0.5, by: 0.15, k: 1.25 },
  pcollier: { m: "cou", bx: 0.5, by: 0.2, k: 1.15 },
};
// proportions (hauteur / largeur) des images portées
const RATIO: Record<string, number> = { fleur: 350 / 328, noeud: 313 / 378, casquette: 502 / 728, bonnet: 383 / 321, hautdeforme: 312 / 375, sorciere: 342 / 374, couronne: 250 / 364, aureole: 450 / 640, monocle: 370 / 306, soleil: 192 / 517, coeurs: 197 / 505, papillon: 241 / 433, echarpe: 396 / 404, collier: 333 / 445, bonnetnoel: 305 / 461, bonnettricot: 345 / 345, serretete: 301 / 426, cacheoreilles: 222 / 520, lunettesnoel: 206 / 520, collierclochette: 227 / 422, colliernoeud: 255 / 371, echarpenoel: 291 / 384, hsorciere: 237 / 351, hfantome: 222 / 302, hcitrouille: 237 / 328, hchauvesouris: 192 / 359, hchat: 232 / 263, hdiable: 229 / 234, hmomie: 239 / 265, hhautdeforme: 223 / 294, htoile: 204 / 240, hlune: 222 / 263, hroses: 190 / 278, hlunfantome: 124 / 259, hlunchauve: 107 / 318, hluncitrouille: 132 / 255, hlunflammes: 126 / 247, hlunetoiles: 117 / 245, hlunpixel: 65 / 266, hfoulard: 212 / 274, hecharpe: 217 / 249, hcollier: 198 / 227, hnoeudcrane: 197 / 304, hchaine: 205 / 260, hnoeudaraignee: 202 / 246, pserrelapin: 383 / 313, ppaille: 258 / 314, pcoquille: 254 / 255, poreilles: 308 / 276, phautdeforme: 262 / 299, plunlapin: 205 / 305, pluncarotte: 165 / 250, pluncoquille: 159 / 298, pluncoeurs: 118 / 304, plunetoiles: 140 / 290, pbandana: 335 / 266, pnoeudcloche: 291 / 329, pfleurs: 271 / 289, pecharpe: 309 / 301, pcollier: 201 / 298};
const DOSSIER: Record<Emplacement, string> = { tete: "tetes", yeux: "yeux", cou: "yeux" };
// Le cou par rapport au crâne : hauteur du menton (en rayons sous le centre) et largeur du cou
// (la bulle du chat est bien plus large que son cou, le casque du robot s'arrête au cou…).
const COU: Record<string, { v: number; l: number }> = { chat: { v: 0.55, l: 0.8 }, alien: { v: 0.92, l: 0.78 }, dragon: { v: 0.95, l: 0.8 }, poulpe: { v: 0.9, l: 0.78 }, robot: { v: 1.0, l: 0.85 } };
const TW = 460, TH = 440; // toile des images

/** Position d'un accessoire sur une image (px de la toile 460 × 440) : coin haut-gauche, taille, point d'appui et rotation. */
function poseAccessoire(k: string, rep: Repere, espece: Espece) {
  const a = ACCESSOIRES.find((x) => x.key === k);
  const p = PLACE[k];
  if (!a || !p) return null;
  const [ccx, ccy, crx, cry, can] = rep.crane || [rep.teteX ?? rep.yeux[0], rep.tete + 22, 24, 22, rep.angle || 0];
  const rx = (crx * TW) / 100, ry = (cry * TH) / 100, t = (can * Math.PI) / 180;
  // point du repère de la tête (u vers la droite, v vers le bas, en px de toile) → px de toile
  const pt = (u: number, v: number): [number, number] => [(ccx * TW) / 100 + u * Math.cos(t) - v * Math.sin(t), (ccy * TH) / 100 + u * Math.sin(t) + v * Math.cos(t)];
  const demiCorde = (f: number) => rx * Math.sqrt(Math.max(0.04, 1 - (1 - f) * (1 - f)));
  let x: number, y: number, w: number, h: number, bx: number, by: number, rot = can;
  if (p.m === "chapeau") {
    [x, y] = pt(0, -ry * (1 - p.f));
    w = (2 * demiCorde(p.fw ?? p.f)) / p.bw;
    h = p.ety ? (((p.fw ?? p.f) - p.f) * ry) / (p.ety - p.by) : w * (RATIO[k] || 1);
    bx = p.bx; by = p.by; rot += p.rot || 0;
  } else if (p.m === "contour") {
    const phi = (p.phi * Math.PI) / 180, ins = p.ins ?? 1;
    [x, y] = pt(rx * Math.sin(phi) * ins, -ry * Math.cos(phi) * ins);
    w = p.k * rx; h = w * (RATIO[k] || 1);
    bx = p.bx; by = p.by; rot += p.phi * 0.5 + (p.rot || 0);
  } else if (p.m === "cou") {
    const c = COU[espece] || COU.alien;
    [x, y] = pt(0, ry * c.v);
    w = p.k * rx * c.l; h = w * (RATIO[k] || 1);
    bx = p.bx; by = p.by;
  } else if (p.m === "yeux") {
    const [gx, gy] = [(rep.oeilG[0] * TW) / 100, (rep.oeilG[1] * TH) / 100];
    const [dx, dy] = [(rep.oeilD[0] * TW) / 100, (rep.oeilD[1] * TH) / 100];
    const ecart = Math.hypot(dx - gx, dy - gy);
    w = (ecart / (p.dx - p.gx)) * 1.05 * (p.e ?? 1); h = w * (RATIO[k] || 1);
    bx = (p.gx + p.dx) / 2; by = p.by;
    x = (gx + dx) / 2; y = (gy + dy) / 2;
    rot = (Math.atan2(dy - gy, dx - gx) * 180) / Math.PI;
  } else {
    x = (rep.oeilD[0] * TW) / 100; y = (rep.oeilD[1] * TH) / 100;
    const ecart = ((rep.oeilD[0] - rep.oeilG[0]) * TW) / 100;
    w = ecart * p.k; h = w * (RATIO[k] || 1);
    bx = p.bx; by = p.by;
  }
  return { src: `/compagnon/${DOSSIER[a.emplacement]}/${k}.webp`, x: x - bx * w, y: y - by * h, w, h, bx, by, rot };
}

/** Pour les miniatures (SVG) : la pose d'un accessoire sur un compagnon (espèce, âge, humeur). */
export function poseAccessoireImage(k: string, espece: Espece, stade: 0 | 1 | 2, humeur: string) {
  const R0 = R[`${espece}-${stade === 2 ? "a" : "b"}`];
  const rep = R0?.[humeur] || R0?.normal;
  return rep ? poseAccessoire(k, rep, espece) : null;
}

function Accessoire({ k, rep, espece }: { k: string; rep: Repere; espece: Espece }) {
  const q = poseAccessoire(k, rep, espece);
  if (!q) return null;
  const style: CSSProperties = {
    position: "absolute", left: `${(q.x / TW) * 100}%`, top: `${(q.y / TH) * 100}%`, width: `${(q.w / TW) * 100}%`, height: `${(q.h / TH) * 100}%`, pointerEvents: "none",
    transform: q.rot ? `rotate(${q.rot.toFixed(1)}deg)` : undefined, transformOrigin: `${q.bx * 100}% ${q.by * 100}%`,
  };
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={q.src} alt="" draggable={false} style={style} className={k === "aureole" ? "cr-aureole" : undefined} />;
}

/** Aperçu d'un accessoire pour la boutique (illustration dédiée). */
export function AccessoireApercu({ k, taille = 64 }: { k: string; taille?: number }) {
  const a = ACCESSOIRES.find((x) => x.key === k);
  if (!a) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/compagnon/${a.emplacement === "tete" ? "tetes" : "yeux"}-boutique/${k}.webp`} alt="" aria-hidden draggable={false} style={{ width: taille, height: taille * 0.78, objectFit: "contain" }} />;
}

// ── La créature ─────────────────────────────────────────────

type Props = {
  espece: Espece;
  humeur?: Humeur;
  dort?: boolean;
  sale?: boolean;
  stade?: 0 | 1 | 2; // bébé, enfant, adulte
  taille?: number;
  tenue?: Tenue;
  /** Lumière éteinte : le corps s'assombrit, ses parties lumineuses (étoiles, néons…) restent allumées */
  nuit?: boolean;
  /** Sans animation (vignettes) */
  fixe?: boolean;
};

export const CSS_CREATURE = `
  .cr-respire{transform-origin:50% 95%;animation:cr-respire 3.2s ease-in-out infinite}
  .cr-respire-lent{transform-origin:50% 95%;animation:cr-respire 4.6s ease-in-out infinite}
  @keyframes cr-respire{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,.985)}}
  .cr-scint{animation:cr-scint 1.8s ease-in-out infinite;transform-origin:center}
  @keyframes cr-scint{0%,100%{opacity:.35;transform:scale(.7) rotate(0deg)}50%{opacity:1;transform:scale(1.12) rotate(12deg)}}
  .cr-zzz{animation:cr-zzz 3.2s ease-in-out infinite}
  @keyframes cr-zzz{0%{opacity:0;transform:translate(-14%,30%) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translate(24%,-60%) scale(1.1)}}
  .cr-colere{animation:cr-colere .9s ease-in-out infinite;transform-origin:center}
  @keyframes cr-colere{0%,100%{transform:scale(.85);opacity:.7}50%{transform:scale(1.12) translateY(-6%);opacity:1}}
  .cr-larme{position:absolute;width:2.2%;aspect-ratio:3/4;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 30%,#ffffff,#8fd8ff 45%,#4aa8f0);opacity:0;animation:cr-larme 1.7s ease-in infinite}
  @keyframes cr-larme{0%{opacity:0;transform:translateY(0) scale(.5)}15%{opacity:.95;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(380%) scale(.8)}}
  .cr-aureole{animation:cr-aureole 3s ease-in-out infinite}
  @keyframes cr-aureole{50%{transform:translateY(-4%)}}
  .cr-veille{filter:drop-shadow(0 0 3px rgba(255,236,170,.55));animation:cr-veille 4s ease-in-out infinite,cr-allume 1.4s ease-out both}
  @keyframes cr-veille{50%{opacity:.78}}@keyframes cr-allume{from{opacity:0}}
  .cr-mouche{animation:cr-mouche 2.4s linear infinite}
  @keyframes cr-mouche{0%{transform:rotate(0deg) translateX(18px) rotate(0deg)}100%{transform:rotate(360deg) translateX(18px) rotate(-360deg)}}
  @media (prefers-reduced-motion: reduce){.cr-respire,.cr-respire-lent,.cr-scint,.cr-zzz,.cr-colere,.cr-larme,.cr-aureole,.cr-mouche,.cr-veille{animation:none}}
`;

export default function Creature({ espece, humeur = "normal", dort = false, sale = false, stade = 2, taille = 220, tenue = {}, fixe = false, nuit = false }: Props) {
  const c = especeInfo(espece);
  const age = stade === 2 ? "a" : "b";
  const etat = dort ? "dort" : humeur;
  const rep = R[`${espece}-${age}`]?.[etat] || R[`${espece}-${age}`]?.normal;
  const sombre = nuit && dort;
  const echelle = stade === 0 ? 0.86 : 1;
  const largeur = taille * 1.25;
  const anim = (f: Fx, i: number): string => {
    if (fixe || f.fixe) return "";
    if (etat === "dort") return "cr-zzz";
    if (etat === "fache") return "cr-colere";
    return "cr-scint";
  };
  return (
    <div role="img" aria-label={c.nom} style={{ position: "relative", width: largeur, height: (largeur * 440) / 460, transform: `scale(${echelle})`, transformOrigin: "50% 95%" }}>
      <style>{CSS_CREATURE}</style>
      {/* ombre douce au sol */}
      <span aria-hidden style={{ position: "absolute", left: "20%", right: "20%", top: "90%", height: "7%", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(20,8,40,.5), rgba(20,8,40,0))", pointerEvents: "none" }} />
      <div className={fixe ? "" : dort ? "cr-respire-lent" : "cr-respire"} style={{ position: "absolute", inset: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/compagnon/${espece}-${age}-${etat}.webp`} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", filter: sombre ? `brightness(${sale ? 0.46 : 0.5}) saturate(.8)` : sale ? "saturate(.75) brightness(.92)" : undefined, transition: "filter 1.2s ease" }} />
        {/* la nuit : étoiles, lunes et néons du corps restent doucement éclairés */}
        {sombre && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/compagnon/${espece}-${age}-dort-lueur.webp`} alt="" draggable={false} className={fixe ? "" : "cr-veille"} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />
        )}
        {/* effets d'humeur collés au corps (reflets de la bulle…) */}
        {rep?.fx.filter((f) => f.fixe).map((f) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f.f} src={`/compagnon/${f.f}.webp`} alt="" draggable={false} style={{ opacity: sombre ? 0.45 : 1, position: "absolute", left: `${f.x}%`, top: `${f.y}%`, width: `${f.l}%`, height: `${f.h}%`, pointerEvents: "none" }} />
        ))}
        {/* larmes qui coulent */}
        {!fixe && etat === "triste" && rep?.larmes.slice(0, 2).map(([x, y], i) => (
          <span key={i} className="cr-larme" style={{ left: `${x - 1.1}%`, top: `${y - 1}%`, animationDelay: `${i * 0.85}s` }} />
        ))}
        {/* accessoires : cou, puis yeux, puis tête (retirés pour dormir) */}
        {rep && !dort && (["cou", "yeux", "tete"] as Emplacement[]).map((em) => (tenue[em] ? <Accessoire key={em} k={tenue[em]!} rep={rep} espece={espece} /> : null))}
        {/* saleté : petites taches et mouches */}
        {sale && rep ? (
          <>
            {[[-0.9, 0.9], [0.8, 1.4], [0.1, 2.1]].map(([dx, dy], i) => (
              <span key={i} style={{ position: "absolute", left: `${rep.yeux[0] + dx * rep.ecart}%`, top: `${rep.yeux[1] + dy * rep.ecart}%`, width: "5%", height: "3.5%", borderRadius: "50%", background: "radial-gradient(circle,#7a5a3acc,#7a5a3a00 70%)", pointerEvents: "none" }} />
            ))}
            {!fixe && (
              <span style={{ position: "absolute", left: `${rep.yeux[0] + rep.ecart * 1.3}%`, top: `${rep.tete - 4}%` }}>
                <span className="cr-mouche" style={{ display: "block", width: 7, height: 7, borderRadius: "50%", background: "#3a2a20", boxShadow: "-3px -2px 0 -1px #ffffffaa, 3px -2px 0 -1px #ffffffaa" }} />
              </span>
            )}
          </>
        ) : null}
      </div>
      {/* effets animés autour (étoiles, ZzZ, bouffées) */}
      {rep?.fx.filter((f) => !f.fixe).map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={f.f} src={`/compagnon/${f.f}.webp`} alt="" draggable={false} className={anim(f, i)} style={{ position: "absolute", left: `${f.x}%`, top: `${f.y}%`, width: `${f.l}%`, height: `${f.h}%`, pointerEvents: "none", animationDelay: `${(i * 0.37) % 1.8}s` }} />
      ))}
    </div>
  );
}

const etoile = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r} L${cx + r * 0.3} ${cy - r * 0.3} L${cx + r} ${cy} L${cx + r * 0.3} ${cy + r * 0.3} L${cx} ${cy + r} L${cx - r * 0.3} ${cy + r * 0.3} L${cx - r} ${cy} L${cx - r * 0.3} ${cy - r * 0.3} Z`;

/** Œuf de la créature (couleurs de l'espèce), fissuré selon la progression (0 → 1). */
export function Oeuf({ espece, progres, taille = 220 }: { espece: Espece; progres: number; taille?: number }) {
  const c = especeInfo(espece);
  const p = Math.max(0, Math.min(1, progres));
  return (
    <svg viewBox="0 0 200 220" width={taille} height={taille * 1.1} role="img" aria-label="Œuf">
      <defs>
        <radialGradient id={`oeuf-${espece}`} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor={c.clair} />
          <stop offset="100%" stopColor={c.couleur} />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="206" rx="54" ry="9" fill="#000" opacity="0.3" />
      <path d="M100 18 C 150 18, 172 110, 166 150 C 160 190, 132 204, 100 204 C 68 204, 40 190, 34 150 C 28 110, 50 18, 100 18 Z" fill={`url(#oeuf-${espece})`} stroke={c.fonce} strokeWidth="3" />
      {/* motifs d'étoiles */}
      <g fill={c.fonce} opacity="0.35">
        <path d={etoile(74, 96, 10)} />
        <path d={etoile(130, 76, 7)} />
        <path d={etoile(122, 150, 11)} />
        <path d={etoile(70, 160, 6)} />
      </g>
      {/* fissures */}
      <g stroke="#3a1d6e" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {p > 0.2 && <path d="M92 40 l8 14 l-6 10" />}
        {p > 0.45 && <path d="M60 110 l14 6 l6 -10 l12 8" />}
        {p > 0.65 && <path d="M140 104 l-12 10 l6 12 l-12 6" />}
        {p > 0.85 && <path d="M52 140 l20 -4 l10 10 l16 -8 l16 8 l14 -10 l20 4" />}
      </g>
      <path d="M70 46 Q 60 70 62 92" stroke="#fff" strokeOpacity="0.7" strokeWidth="6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

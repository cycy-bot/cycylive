// ============================================================
// PÊCHE AUX ÉTOILES — moteur de dessin (canvas)
// ============================================================
// Une seule image par créature (celles de Cycy), animée en code :
// l'image est découpée en fines bandes que l'on décale avec des
// vagues (queue qui ondule, tentacules, ailes de raie, corps de
// dragon…), plus le flottement, l'inclinaison, l'écrasement et le
// demi-tour. Les espèces qui ont une version « yeux fermés »
// clignent des yeux et ferment les yeux de bonheur quand on les caresse.

import { IMG_CREATURES, IMG_DECOS } from "@/lib/pecheImages";

export const W = 1536;
export const H = 1024;

const cache = new Map<string, HTMLImageElement>();
/** Image (chargée une seule fois) : à ne dessiner que si `complete`. */
export function img(src: string): HTMLImageElement {
  let i = cache.get(src);
  if (!i) {
    i = new Image();
    i.decoding = "async";
    i.src = src;
    cache.set(src, i);
  }
  return i;
}
export const pret = (i?: HTMLImageElement | null): i is HTMLImageElement => !!i && i.complete && i.naturalWidth > 0;
export function precharger(srcs: string[]) {
  return Promise.all(srcs.map((s) => new Promise<void>((ok) => { const i = img(s); if (i.complete && i.naturalWidth > 0) ok(); else { i.addEventListener("load", () => ok(), { once: true }); i.addEventListener("error", () => ok(), { once: true }); } })));
}

export const srcCreature = (e: string, s: number, dodo = false) => `/peche/creatures/${e}${dodo ? "-dodo" : ""}-${s}.webp`;
export const srcDeco = (cle: string) => `/peche/decos/${cle}.webp`;
export const AVEC_DODO = new Set(["meduzaline", "comete", "scintil", "meteocrabe"]);

export type Mode = "queue" | "meduse" | "ailes" | "serpent" | "vertical" | "flotte" | "crabe" | "axolotl";
export const MODES: Record<string, Mode> = {
  meduzaline: "meduse", pieuvrastre: "meduse", comete: "queue", celestiale: "queue", lanterne: "queue",
  orbitorte: "flotte", aurorae: "ailes", bulloto: "axolotl", draconis: "serpent", hippocosme: "vertical",
  meteocrabe: "crabe", scintil: "flotte",
};
const FACTEUR_RARETE: Record<string, number> = { commune: 0.92, rare: 1, epique: 1.08, legendaire: 1.2 };

/** Taille d'une créature dans la scène (1536 × 1024) : bébés petits, adultes grands, légendaires majestueux. */
export function tailleCreature(e: string, s: number, rarete: string): [number, number] {
  const d = IMG_CREATURES[`${e}-${s}`] || [300, 300, 300];
  const L = (88 + 0.245 * d[2]) * (FACTEUR_RARETE[rarete] || 1);
  const r = d[0] / d[1];
  return [L * Math.sqrt(r), L / Math.sqrt(r)];
}

// Taille de base des décorations (hauteur, à l'arrière de l'îlot) : certaines sont plus grandes que d'autres
const TAILLE_DECO: Record<string, number> = {
  "cristaux": 120, "champignons-etoiles": 95, "fougere-aurore": 120, "lanterne-lune": 140, "banc-nuage": 95, "mini-fusee": 165,
  "telescope": 150, "mini-saturne": 140, "satellite": 140, "neon-cycy": 120, "chateau-lunaire": 165, "arche-constellation": 190,
  "boite-musique": 120, "horloge-celeste": 150, "fontaine-poussiere": 150, "couveuse-etoile": 120, "phare-lunaire": 200, "mini-trou-noir": 135,
};
/** Taille d'une décoration posée à la profondeur y (0,66 au fond de l'îlot → 0,97 devant). */
export function tailleDeco(cle: string, y: number): [number, number] {
  const d = IMG_DECOS[cle] || [360, 360];
  const persp = 0.72 + ((y - 0.66) / 0.31) * 0.5;
  const h = (TAILLE_DECO[cle] || 130) * persp;
  return [h * (d[0] / d[1]), h];
}

/** Haut de l'îlot à l'abscisse x (fraction) : le bord arrondi de l'astéroïde. */
export const hautIlot = (x: number) => 0.675 + 0.16 * Math.pow((x - 0.5) / 0.5, 2);

// ── Dessin d'une créature déformée ──────────────────────────

/**
 * Dessine l'image centrée en (x, y), de taille (w, h), animée selon son mode.
 * t en secondes, ph = phase propre à la créature, dir = 1 tournée vers la droite (les images regardent à gauche).
 */
export function dessinerCreature(c: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number, mode: Mode, t: number, ph: number, dir = -1, force = 1) {
  const iw = im.naturalWidth, ih = im.naturalHeight;
  c.save();
  c.translate(x, y);
  if (dir > 0) c.scale(-1, 1);
  const N = 18;
  if (mode === "queue") {
    // tête à gauche immobile, la queue (à droite) ondule de haut en bas
    for (let i = 0; i < N; i++) {
      const u = i / N, u2 = (i + 1) / N;
      const poids = Math.pow(Math.max(0, (u - 0.32) / 0.68), 1.6);
      const dy = Math.sin(t * 4.2 * force - u * 5 + ph) * h * 0.07 * poids;
      c.drawImage(im, u * iw, 0, (u2 - u) * iw + 1, ih, -w / 2 + u * w, -h / 2 + dy, (u2 - u) * w + 0.8, h);
    }
  } else if (mode === "ailes") {
    // raie : les deux bouts des ailes battent ensemble
    const bat = Math.sin(t * 2.4 * force + ph);
    for (let i = 0; i < N; i++) {
      const u = i / N, u2 = (i + 1) / N;
      const m = Math.abs((u + u2) / 2 - 0.5) * 2;
      const dy = -bat * h * 0.1 * Math.pow(m, 1.6);
      c.drawImage(im, u * iw, 0, (u2 - u) * iw + 1, ih, -w / 2 + u * w, -h / 2 + dy, (u2 - u) * w + 0.8, h);
    }
  } else if (mode === "meduse" || mode === "serpent" || mode === "vertical" || mode === "axolotl") {
    // bandes horizontales décalées de gauche à droite, de plus en plus vers le bas
    const pulse = mode === "meduse" ? Math.sin(t * 1.8 * force + ph) : 0;
    const sy = 1 + pulse * 0.045, sx = 1 - pulse * 0.035;
    c.scale(sx, sy);
    for (let i = 0; i < N; i++) {
      const v = i / N, v2 = (i + 1) / N;
      let dx = 0;
      if (mode === "meduse") dx = Math.sin(t * 2.2 * force - v * 4.5 + ph) * w * 0.06 * Math.pow(Math.max(0, (v - 0.4) / 0.6), 1.2);
      else if (mode === "serpent") dx = Math.sin(t * 1.9 * force - v * 6 + ph) * w * 0.07 * (0.25 + 0.75 * v);
      else if (mode === "vertical") dx = Math.sin(t * 1.6 * force - v * 4 + ph) * w * 0.07 * Math.pow(v, 1.6);
      else dx = Math.sin(t * 2.6 * force - v * 4 + ph) * w * 0.045 * Math.pow(Math.max(0, (v - 0.35) / 0.65), 1.3);
      c.drawImage(im, 0, v * ih, iw, (v2 - v) * ih + 1, -w / 2 + dx, -h / 2 + v * h, w, (v2 - v) * h + 0.8);
    }
  } else {
    // flotte (tortue, scintil) et crabe : l'image entière, qui se balance doucement
    const a = mode === "crabe" ? Math.sin(t * 7 + ph) * 0.025 : Math.sin(t * 1.3 + ph) * 0.07;
    const sq = mode === "crabe" ? 1 + Math.abs(Math.sin(t * 7 + ph)) * 0.03 : 1 + Math.sin(t * 2 + ph) * 0.02;
    c.rotate(a);
    c.scale(1 / Math.sqrt(sq), sq);
    c.drawImage(im, -w / 2, -h / 2, w, h);
  }
  c.restore();
}

// ── Silhouettes (créatures qui rôdent sous les nuages) ──────

const ombres = new Map<string, HTMLCanvasElement>();
/** Version sombre et floue de l'image (dessinée petite puis agrandie : le flou vient tout seul). */
export function silhouette(src: string, couleur = "#24104a"): HTMLCanvasElement | null {
  const k = src + couleur;
  const o = ombres.get(k);
  if (o) return o;
  const i = img(src);
  if (!pret(i)) return null;
  const cv = document.createElement("canvas");
  cv.width = Math.max(8, Math.round(i.naturalWidth / 5));
  cv.height = Math.max(8, Math.round(i.naturalHeight / 5));
  const c = cv.getContext("2d")!;
  c.drawImage(i, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = couleur;
  c.fillRect(0, 0, cv.width, cv.height);
  ombres.set(k, cv);
  return cv;
}

// ── Particules ──────────────────────────────────────────────

export type Particule = { x: number; y: number; vx: number; vy: number; vie: number; age: number; taille: number; couleur: string; forme?: "etoile" | "rond" | "coeur" | "note" };

export function etoile4(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}
export function coeur(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  c.fill();
}

export function dessinerParticules(c: CanvasRenderingContext2D, ps: Particule[], dt: number) {
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i];
    p.age += dt;
    if (p.age >= p.vie) { ps.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = p.age / p.vie;
    const a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
    c.globalAlpha = Math.max(0, a);
    c.fillStyle = p.couleur;
    if (p.forme === "coeur") coeur(c, p.x, p.y, p.taille);
    else if (p.forme === "rond") { c.beginPath(); c.arc(p.x, p.y, p.taille, 0, Math.PI * 2); c.fill(); }
    else if (p.forme === "note") { c.font = `${p.taille * 2.4}px serif`; c.fillText("♪", p.x, p.y); }
    else etoile4(c, p.x, p.y, p.taille * (0.7 + 0.3 * Math.sin(p.age * 9)));
  }
  c.globalAlpha = 1;
}

export function gerbe(ps: Particule[], x: number, y: number, n: number, couleurs: string[], o: { vitesse?: number; taille?: number; vie?: number; haut?: number; forme?: Particule["forme"] } = {}) {
  const v = o.vitesse ?? 220;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = v * (0.3 + Math.random() * 0.7);
    ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.haut ?? 60), vie: (o.vie ?? 1) * (0.6 + Math.random() * 0.6), age: 0, taille: (o.taille ?? 7) * (0.6 + Math.random() * 0.8), couleur: couleurs[i % couleurs.length], forme: o.forme });
  }
}

/** Canvas net sur écran Retina : taille CSS → pixels réels, et repère 1536 × 1024. */
export function ajuster(cv: HTMLCanvasElement): number {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.max(1, Math.round(r.width * dpr)), ph = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  return pw / W;
}

/** Position du pointeur dans le repère de la scène. */
export function pointScene(cv: HTMLCanvasElement, ev: { clientX: number; clientY: number }): [number, number] {
  const r = cv.getBoundingClientRect();
  return [((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H];
}

// ── Créature « vivante » : relief, profondeur et demi-tour ──
// La créature est d'abord dessinée (avec ses ondulations) dans un tampon, puis éclairée :
// lumière douce en haut à droite, ombre en bas à gauche, brume quand elle s'éloigne,
// assombrie de profil pendant un demi-tour. Le tampon est ensuite posé dans la scène,
// écrasé horizontalement pendant le demi-tour et incliné selon la nage.
let tampon: HTMLCanvasElement | null = null;
export type Vivante = {
  x: number; y: number; w: number; h: number; mode: Mode; t: number; ph: number; face: number; force: number;
  echelle: number; echelleX: number; etirement: number; incl: number; brume: number; sombre: number; k: number; alpha?: number;
};
export function dessinerVivante(c: CanvasRenderingContext2D, im: HTMLImageElement, o: Vivante) {
  const pad = 1.34;
  const r = Math.min(2, Math.max(0.5, o.k * o.echelle));
  const bw = Math.ceil(o.w * pad * r), bh = Math.ceil(o.h * pad * r);
  if (!tampon) tampon = document.createElement("canvas");
  if (tampon.width < bw || tampon.height < bh) { tampon.width = Math.max(tampon.width, bw); tampon.height = Math.max(tampon.height, bh); }
  const b = tampon.getContext("2d")!;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.clearRect(0, 0, bw + 2, bh + 2);
  b.setTransform(r, 0, 0, r, bw / 2, bh / 2);
  dessinerCreature(b, im, 0, 0, o.w, o.h, o.mode, o.t, o.ph, o.face, o.force);
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = "source-atop";
  const g = b.createLinearGradient(bw * 0.88, bh * 0.08, bw * 0.12, bh * 0.96);
  g.addColorStop(0, "rgba(255,246,255,0.28)");
  g.addColorStop(0.4, "rgba(255,246,255,0)");
  g.addColorStop(0.58, "rgba(28,10,58,0)");
  g.addColorStop(1, "rgba(28,10,58,0.36)");
  b.fillStyle = g;
  b.fillRect(0, 0, bw, bh);
  if (o.brume > 0.01) { b.fillStyle = `rgba(86,56,150,${o.brume})`; b.fillRect(0, 0, bw, bh); }
  if (o.sombre > 0.01) { b.fillStyle = `rgba(22,8,46,${o.sombre})`; b.fillRect(0, 0, bw, bh); }
  b.globalCompositeOperation = "source-over";
  c.save();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.translate(o.x, o.y);
  c.rotate(o.incl);
  c.scale(o.echelle * o.echelleX, o.echelle * o.etirement);
  c.drawImage(tampon, 0, 0, bw, bh, (-o.w * pad) / 2, (-o.h * pad) / 2, o.w * pad, o.h * pad);
  c.restore();
}

/** Espèces dessinées de face : elles ne font pas demi-tour, elles s'inclinent seulement. */
export const DE_FACE = new Set(["aurorae", "bulloto", "draconis", "meteocrabe", "pieuvrastre", "scintil", "meduzaline"]);

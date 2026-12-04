// ============================================================
// PÊCHE AUX ÉTOILES — moteur de dessin (canvas)
// ============================================================
// Une seule image par créature (celles de Cycy), animée en code :
// l'image est découpée en fines bandes que l'on décale avec des
// vagues (queue qui ondule, tentacules, ailes de raie, corps de
// dragon…), plus le flottement, l'inclinaison, l'écrasement et le
// demi-tour. Les espèces qui ont une version « yeux fermés »
// clignent des yeux et ferment les yeux de bonheur quand on les caresse.

import { IMG_CREATURES, IMG_DECOS, REMPLI_CREATURES } from "@/lib/pecheImages";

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
// toutes les espèces ont maintenant leur version « yeux fermés » (bonheur, clignement)
export const AVEC_DODO = new Set(["meduzaline", "comete", "scintil", "meteocrabe", "bulloto", "hippocosme", "lanterne", "aurorae", "pieuvrastre", "orbitorte", "celestiale", "draconis", "vapeurine", "nenulotl", "volcrabe", "jardinorte", "pixidrake", "nyctopus", "givrou", "flammeche", "ondea", "nautilith", "lucioline", "geodelle", "petaline", "moussiron", "hydracier", "spectrale", "abyssine", "psychondine", "lamantine", "leviathine", "fornaxe", "folletine", "braisombre", "mirafox", "magmorte", "pyrodrake", "horlofee", "phalene", "nocturnelle", "songelune", "fongelle", "ferrolin", "lithodrake", "obsidienne"]);

export type Mode = "queue" | "meduse" | "pieuvre" | "ailes" | "serpent" | "vertical" | "flotte" | "crabe" | "axolotl" | "bulle" | "souple" | "etoile";
export const MODES: Record<string, Mode> = {
  meduzaline: "meduse", pieuvrastre: "pieuvre", comete: "souple", celestiale: "queue", lanterne: "queue",
  orbitorte: "flotte", aurorae: "ailes", bulloto: "axolotl", draconis: "serpent", hippocosme: "vertical",
  meteocrabe: "crabe", scintil: "etoile",
  // hybrides
  vapeurine: "souple", nenulotl: "axolotl", volcrabe: "crabe", jardinorte: "flotte", pixidrake: "flotte", nyctopus: "pieuvre",
  // événement de Noël
  givrou: "souple",
  flammeche: "axolotl", ondea: "queue", nautilith: "flotte", lucioline: "flotte", geodelle: "crabe", petaline: "queue", moussiron: "queue",
  hydracier: "queue", spectrale: "queue", abyssine: "queue", psychondine: "queue", lamantine: "flotte", leviathine: "souple", fornaxe: "crabe", folletine: "queue", braisombre: "flotte", mirafox: "crabe", magmorte: "crabe", pyrodrake: "flotte", horlofee: "flotte", phalene: "flotte", nocturnelle: "ailes", songelune: "crabe", fongelle: "crabe", ferrolin: "crabe", lithodrake: "crabe", obsidienne: "crabe",
};
// Un stade peut bouger autrement que les autres (le bébé Bulloto vit dans une bulle)
const MODES_STADE: Record<string, Mode> = { "bulloto-1": "bulle" };
export const modeDe = (e: string, s: number): Mode => MODES_STADE[`${e}-${s}`] || MODES[e] || "flotte";

/** Taille d'une créature dans la scène (1536 × 1024).
 * On vise une taille VISIBLE (sans les bords transparents des images) : bébé ≈ 80, jeune ≈ 115, adulte ≈ 160,
 * multipliée par la carrure de l'espèce : la baleine domine, la tortue est massive, le crabe et Scintil restent menus. */
const STADE_TAILLE = [68, 98, 136]; // un peu plus petites : le Cœur ressort mieux
const CARRURE: Record<string, number> = {
  celestiale: 1.6, draconis: 1.38, givrou: 1.3, nyctopus: 1.3, orbitorte: 1.22, pieuvrastre: 1.15, pixidrake: 1.15,
  aurorae: 1.1, jardinorte: 1.1, lanterne: 1.05, vapeurine: 0.98, bulloto: 0.95, nenulotl: 0.92, hippocosme: 0.88,
  meduzaline: 0.85, volcrabe: 0.85, comete: 0.8, meteocrabe: 0.72, scintil: 0.66,
  flammeche: 1.0, ondea: 0.9, nautilith: 0.95, lucioline: 0.78, geodelle: 0.85, petaline: 0.92, moussiron: 0.9,
  hydracier: 1.15, spectrale: 1.0, abyssine: 1.1, psychondine: 1.12, lamantine: 1.15, leviathine: 1.3, fornaxe: 1.0, folletine: 0.92, braisombre: 1.0, mirafox: 1.0, magmorte: 1.1, pyrodrake: 1.25, horlofee: 0.85, phalene: 0.95, nocturnelle: 0.9, songelune: 1.1, fongelle: 0.95, ferrolin: 1.0, lithodrake: 1.2, obsidienne: 1.05,
};
export function tailleCreature(e: string, s: number, _rarete?: string): [number, number] {
  const d = IMG_CREATURES[`${e}-${s}`] || [300, 300, 300];
  const vis = STADE_TAILLE[Math.max(0, Math.min(2, s - 1))] * (CARRURE[e] || 1);
  const L = vis / (REMPLI_CREATURES[`${e}-${s}`] || 0.75);
  const r = d[0] / d[1];
  return [L * Math.sqrt(r), L / Math.sqrt(r)];
}

// Taille de base des décorations (hauteur, à l'arrière de l'îlot) : certaines sont plus grandes que d'autres
const TAILLE_DECO: Record<string, number> = {
  // petits (≈ un bébé), moyens (≈ une créature adulte), grands (nettement plus hauts qu'une adulte)
  "champignons-etoiles": 120, "cristaux": 135, "boite-musique": 130, "couveuse-etoile": 195, "mini-trou-noir": 150, "lanterne-lune": 175,
  "banc-nuage": 180, "fougere-aurore": 200, "telescope": 210, "mini-saturne": 190, "satellite": 200, "neon-cycy": 180, "fontaine-poussiere": 215, "horloge-celeste": 215,
  "mini-fusee": 290, "chateau-lunaire": 280, "arche-constellation": 320, "phare-lunaire": 340, "autel-fusion": 250,
  // hiver
  "sapin-etoile": 230, "bonhomme-neige": 170, "traineau-nuage": 200, "boule-neige": 170, "lanterne-glace": 160, "chateau-glace": 320,
};
/** Taille d'une décoration posée à la profondeur y (0,66 au fond de l'îlot → 0,97 devant). */
export function tailleDeco(cle: string, y: number): [number, number] {
  const d = IMG_DECOS[cle] || [360, 360];
  const persp = 0.72 + ((Math.max(y, 0.7) - 0.66) / 0.31) * 0.5; // en l'air : taille d'un objet au milieu de l'îlot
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
  // Tout est lent et souple : de petites amplitudes, des rythmes de respiration plutôt que des frétillements.
  const iw = im.naturalWidth, ih = im.naturalHeight;
  // la « force » (créature heureuse, qui nage vite) n'agit que sur l'amplitude, jamais sur la vitesse du rythme :
  // multiplier le temps par un facteur variable ferait sauter la phase, d'où des frétillements brusques
  const f = 0.55 + 0.45 * Math.min(1.6, Math.max(0.6, force)); // nage lente : petits mouvements ; nage rapide : grands battements
  c.save();
  c.translate(x, y);
  if (dir > 0) c.scale(-1, 1);
  const N = mode === "meduse" || mode === "ailes" ? 32 : 22;
  const bandesV = (decal: (u: number) => number) => {
    for (let i = 0; i < N; i++) {
      const u = i / N, u2 = (i + 1) / N;
      c.drawImage(im, u * iw, 0, (u2 - u) * iw + 1, ih, -w / 2 + u * w, -h / 2 + decal((u + u2) / 2), (u2 - u) * w + 0.8, h);
    }
  };
  const bandesH = (decal: (v: number) => number, largeur: (v: number) => number = () => 1) => {
    for (let i = 0; i < N; i++) {
      const v = i / N, v2 = (i + 1) / N;
      const k = largeur((v + v2) / 2);
      c.drawImage(im, 0, v * ih, iw, (v2 - v) * ih + 1, -(w * k) / 2 + decal((v + v2) / 2), -h / 2 + v * h, w * k, (v2 - v) * h + 0.8);
    }
  };
  if (mode === "queue") {
    // poisson de profil (tête à gauche) : une vague souple parcourt tout le corps et s'amplifie vers la nageoire
    bandesV((u) => {
      const q = Math.max(0, (u - 0.35) / 0.65);
      return (Math.sin(t * 2.1 - u * 3.4 + ph) * 0.075 * Math.pow(q, 1.6) + Math.sin(t * 1.05 - u * 2 + ph) * 0.008) * h * f;
    });
  } else if (mode === "ailes") {
    // raie : les grandes nageoires battent comme des ailes, la vague part du corps vers le bout
    bandesV((u) => {
      const d = Math.abs(u - 0.5) * 2;
      return (Math.sin(t * 1.1 - d * 2.4 + ph) * 0.085 * Math.pow(d, 1.5) + Math.sin(t * 2.2 - d * 3 + ph) * 0.01 * d) * h * f;
    });
  } else if (mode === "meduse") {
    // méduse : l'ombrelle se contracte vite puis se relâche lentement (petit rebond),
    // le corps remonte un peu à chaque poussée, les tentacules ondulent derrière en douceur
    const x = ((t * 0.55 + ph * 0.3) % 1 + 1) % 1;
    const k = x < 0.28 ? Math.sin((x / 0.28) * Math.PI / 2) : Math.cos(((x - 0.28) / 0.72) * Math.PI / 2) ** 2; // 0 → 1 (contracté) → 0
    const lisse = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
    c.translate(0, -k * h * 0.025 * f);
    c.scale(1, 1 - k * 0.025);
    bandesH(
      (v) => {
        const q = lisse(0.42, 1, v);
        return (Math.sin(t * 1.3 - v * 4.2 + ph) * 0.034 + Math.sin(t * 0.7 - v * 2.5 + ph * 1.7) * 0.02) * w * f * Math.pow(q, 1.2);
      },
      (v) => {
        const cloche = 1 - lisse(0.35, 0.5, v); // 1 sur l'ombrelle, 0 sur les tentacules
        const q = lisse(0.45, 1, v);
        return 1 + cloche * k * 0.04 - (1 - cloche) * k * 0.05 * q;
      },
    );
  } else if (mode === "pieuvre") {
    // pieuvre : à chaque à-coup les bras se referment d'un coup (propulsion), puis s'ouvrent lentement en glissant
    const pouss = Math.max(0, Math.sin(t * 1.3 + ph));
    const ouvre = Math.max(0, -Math.sin(t * 1.3 + ph));
    c.scale(1 - pouss * 0.02 + ouvre * 0.015, 1 + pouss * 0.025 - ouvre * 0.015);
    bandesH(
      (v) => (Math.sin(t * 0.9 + ph - v * 3.2) * 0.03 + Math.sin(t * 1.7 + ph * 1.3 - v * 4.5) * 0.012) * w * f * Math.pow(Math.max(0, (v - 0.45) / 0.55), 1.2),
      (v) => { const q = Math.pow(Math.max(0, (v - 0.48) / 0.52), 1.2); return 1 - pouss * 0.08 * q + ouvre * 0.05 * q; },
    );
  } else if (mode === "serpent") {
    // dragon : une longue ondulation lente qui parcourt le corps
    bandesH((v) => Math.sin(t * 1.05 - v * 4.2 + ph) * w * 0.045 * (0.2 + 0.8 * v));
  } else if (mode === "vertical") {
    // hippocampe : le corps se balance, la queue enroulée suit à peine
    c.rotate(Math.sin(t * 0.7 + ph) * 0.04);
    bandesH((v) => (Math.sin(t * 0.9 - v * 2.4 + ph) * 0.045 * Math.pow(v, 1.6) + Math.sin(t * 2.4 + ph) * 0.006 * (1 - v)) * w * f);
  } else if (mode === "axolotl") {
    // axolotl : branchies et queue ondulent doucement
    // axolotl : la queue ondule, les branchies frémissent en haut
    bandesV((u) => (Math.sin(t * 1.5 - u * 3.6 + ph) * 0.06 * Math.pow(Math.max(0, (u - 0.4) / 0.6), 1.4) + Math.sin(t * 3.1 + ph) * 0.006 * Math.max(0, 1 - u * 3)) * h * f);
  } else if (mode === "bulle") {
    // dans sa bulle : la bulle se déforme à peine, comme une bulle de savon, et tourne un tout petit peu
    const a = Math.sin(t * 1.3 + ph), b = Math.sin(t * 0.85 + ph * 1.7);
    c.rotate(Math.sin(t * 0.4 + ph) * 0.05);
    c.transform(1, b * 0.012, a * 0.012, 1, 0, 0);
    c.scale(1 + a * 0.022, 1 - a * 0.02);
    c.drawImage(im, -w / 2, -h / 2, w, h);
  } else if (mode === "souple") {
    // comète, phoque de glace… : le corps se plie en vague depuis la tête, la queue fouette doucement
    c.rotate(Math.sin(t * 0.6 + ph) * 0.03);
    bandesV((u) => {
      const q = Math.max(0, (u - 0.25) / 0.75);
      return (Math.sin(t * 1.6 - u * 3 + ph) * 0.07 * Math.pow(q, 1.5) - Math.sin(t * 0.8 + ph) * 0.01 * (1 - u)) * h * f;
    });
  } else if (mode === "etoile") {
    // scintil : flotte et pivote lentement, en respirant
    const p = Math.sin(t * 1.1 + ph);
    c.rotate(Math.sin(t * 0.5 + ph) * 0.08);
    c.scale(1 + p * 0.03, 1 + p * 0.03);
    c.drawImage(im, -w / 2, -h / 2, w, h);
  } else if (mode === "crabe") {
    // crabe : petit trottinement, les pattes (bas de l'image) s'agitent, la carapace tangue à peine
    const sq = 1 + Math.abs(Math.sin(t * 4.5 + ph)) * 0.018;
    c.rotate(Math.sin(t * 4.5 + ph) * 0.018);
    c.scale(1 / Math.sqrt(sq), sq);
    bandesH((v) => Math.sin(t * 9 + ph + v * 2) * w * 0.014 * f * Math.pow(Math.max(0, (v - 0.55) / 0.45), 1.3));
  } else {
    // flotte (tortue, créatures ailées) : elle rame en douceur ; les bords battent lentement, le corps respire
    const sq = 1 + Math.sin(t * 1.1 + ph) * 0.014;
    c.rotate(Math.sin(t * 0.7 + ph) * 0.04);
    c.scale(1 / Math.sqrt(sq), sq);
    bandesV((u) => {
      const d = Math.abs(u - 0.5) * 2;
      return (Math.sin(t * 1.4 - d * 1.8 + ph) * 0.045 * Math.pow(d, 2) + Math.sin(t * 0.9 - u * 2 + ph) * 0.008) * h * f;
    });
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
  // Ombre douce et nette : la forme est remplie de couleur, puis floutée proprement
  // (flou du navigateur s'il existe, sinon réductions successives lissées) sur une marge transparente.
  const marge = 24;
  const w0 = Math.round(i.naturalWidth / 2), h0 = Math.round(i.naturalHeight / 2);
  const forme = document.createElement("canvas");
  forme.width = w0 + marge * 2; forme.height = h0 + marge * 2;
  const f = forme.getContext("2d")!;
  f.drawImage(i, marge, marge, w0, h0);
  f.globalCompositeOperation = "source-in";
  f.fillStyle = couleur;
  f.fillRect(0, 0, forme.width, forme.height);
  const cv = document.createElement("canvas");
  cv.width = forme.width; cv.height = forme.height;
  const c = cv.getContext("2d")!;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  if ("filter" in c && typeof c.filter === "string") {
    c.filter = "blur(7px)";
    c.drawImage(forme, 0, 0);
    c.filter = "none";
  }
  // vérifie que le flou a bien été appliqué (Safari ancien l'ignore) ; sinon, flou par réductions
  const test = c.getImageData(0, 0, cv.width, cv.height).data;
  let vide = true;
  for (let p = 3; p < test.length; p += 400) if (test[p] > 0) { vide = false; break; }
  if (vide) {
    let src: HTMLCanvasElement = forme;
    for (const r of [0.5, 0.25]) {
      const t = document.createElement("canvas");
      t.width = Math.max(4, Math.round(forme.width * r)); t.height = Math.max(4, Math.round(forme.height * r));
      const tc = t.getContext("2d")!; tc.imageSmoothingQuality = "high";
      tc.drawImage(src, 0, 0, t.width, t.height);
      src = t;
    }
    c.drawImage(src, 0, 0, cv.width, cv.height);
  }
  ombres.set(k, cv);
  return cv;
}

// ── Particules ──────────────────────────────────────────────

export type Particule = { x: number; y: number; vx: number; vy: number; vie: number; age: number; taille: number; couleur: string; forme?: "etoile" | "rond" | "coeur" | "note" | "image"; src?: string; ondule?: number; alphaMax?: number };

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
    if (p.age < 0) continue; // apparition légèrement différée
    p.x += p.vx * dt + (p.ondule ? Math.sin(p.age * 2.2 + p.ondule) * p.ondule * dt * 6 : 0);
    p.y += p.vy * dt;
    const k = p.age / p.vie;
    const a = (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) * (p.alphaMax ?? 1);
    c.globalAlpha = Math.max(0, a);
    if (p.forme === "image" && p.src) {
      const im = img(p.src);
      if (pret(im)) {
        const pop = k < 0.12 ? 0.6 + (k / 0.12) * 0.4 : 1; // petit « pop » à l'apparition
        const t = p.taille * pop, r = im.naturalHeight / im.naturalWidth;
        c.drawImage(im, p.x - t / 2, p.y - (t * r) / 2, t, t * r);
      }
      continue;
    }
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

/** Partie de la scène réellement visible (sur téléphone, le Nébularium est recadré au centre). */
export const VUE = { x0: 0, x1: W, marge: 130 }; // marge : place du menu à droite (en px de scène)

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
  /** angle du demi-tour (0 → π) ; sens = côté vers lequel elle se tourne (1 droite, -1 gauche) */
  tour?: number; sens?: number;
};
let tamponSombre: HTMLCanvasElement | null = null;
export function dessinerVivante(c: CanvasRenderingContext2D, im: HTMLImageElement, o: Vivante) {
  const pad = 1.34;
  // résolution du tampon arrondie par paliers : sinon elle suit la respiration de la créature,
  // la taille du tampon change d'un pixel à chaque image et la créature tremble
  const r = Math.round(Math.min(2, Math.max(0.5, o.k * Math.round(o.echelle * 4) / 4)) * 4) / 4;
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
  const th = o.tour || 0;
  if (th > 0.03 && th < Math.PI - 0.03) {
    // ── vrai demi-tour en relief ──
    // la créature pivote autour d'un axe vertical : le côté de la tête vient vers nous (plus grand, en perspective),
    // la queue s'éloigne ; elle ne devient jamais une feuille plate : au milieu du virage elle garde du volume
    // et l'ancienne et la nouvelle silhouette se fondent l'une dans l'autre
    const W = o.w * pad, Hh = o.h * pad;
    const ct = Math.abs(Math.cos(th)), st = Math.sin(th);
    const largeur = 0.3 + 0.7 * ct; // jamais à plat
    const fondu = Math.min(1, Math.max(0, (th / Math.PI - 0.4) / 0.2)); // 0 → 1 autour du milieu
    const fondu2 = fondu * fondu * (3 - 2 * fondu);
    const D = 0.38 * st;
    c.scale(o.echelle, o.echelle * o.etirement);
    const poser = (src: HTMLCanvasElement, tete: number, alpha: number) => {
      if (alpha <= 0.01) return;
      const a0 = c.globalAlpha;
      c.globalAlpha = a0 * alpha;
      const persp = (u: number) => 1 / (1 - u * tete * D);
      const xE = (u: number) => u * W * largeur * persp(u);
      const N = 22;
      for (let j = 0; j < N; j++) {
        const u0 = j / N - 0.5, u1 = (j + 1) / N - 0.5;
        const x0 = xE(u0), x1 = xE(u1), k = persp((u0 + u1) / 2);
        c.drawImage(src, (j / N) * bw, 0, bw / N + 0.6, bh, Math.min(x0, x1), (-Hh / 2) * k, Math.abs(x1 - x0) + 0.7, Hh * k);
      }
      c.globalAlpha = a0;
    };
    // la silhouette de l'autre côté, dans un second tampon
    if (!tamponSombre) tamponSombre = document.createElement("canvas");
    if (tamponSombre.width < bw || tamponSombre.height < bh) { tamponSombre.width = Math.max(tamponSombre.width, bw); tamponSombre.height = Math.max(tamponSombre.height, bh); }
    const d2 = tamponSombre.getContext("2d")!;
    d2.setTransform(1, 0, 0, 1, 0, 0);
    d2.clearRect(0, 0, bw + 2, bh + 2);
    d2.setTransform(-1, 0, 0, 1, bw, 0); // l'autre côté = le même tampon vu en miroir
    d2.drawImage(tampon, 0, 0, bw, bh, 0, 0, bw, bh);
    d2.setTransform(1, 0, 0, 1, 0, 0);
    const avant = th < Math.PI / 2; // avant le milieu, le tampon montre encore l'ancien côté
    const teteT = o.face < 0 ? -1 : 1;
    // tampon = côté courant (o.face) ; miroir = l'autre côté
    // le côté dominant reste opaque, l'autre apparaît (ou s'efface) par-dessus : pas d'effet « fantôme » transparent
    poser(tampon, teteT, 1);
    poser(tamponSombre, -teteT, avant ? fondu2 : 1 - fondu2);
  } else {
    c.scale(o.echelle * o.echelleX, o.echelle * o.etirement);
    c.drawImage(tampon, 0, 0, bw, bh, (-o.w * pad) / 2, (-o.h * pad) / 2, o.w * pad, o.h * pad);
  }
  c.restore();
}

/** Espèces dessinées de face : elles ne font pas demi-tour, elles s'inclinent seulement. */
export const DE_FACE = new Set(["aurorae", "bulloto", "draconis", "meteocrabe", "pieuvrastre", "scintil", "meduzaline", "nyctopus"]);

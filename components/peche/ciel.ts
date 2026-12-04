// Ciel du Nébularium : profondeur (ciel légèrement flouté et assombri, îlot net),
// étoiles qui scintillent et étoiles filantes de temps à autre.

import { H, hautIlot, W } from "./moteur";

const caches = new Map<string, HTMLCanvasElement>();

/** Flou doux et compatible partout : on réduit l'image par paliers puis on la réagrandit. */
function flou(src: CanvasImageSource, w: number, h: number, paliers = [3, 6, 10]) {
  let cur: CanvasImageSource = src, cw = w, ch = h;
  const etapes: HTMLCanvasElement[] = [];
  for (const f of paliers) {
    const cv = document.createElement("canvas");
    cv.width = Math.max(4, Math.round(w / f)); cv.height = Math.max(4, Math.round(h / f));
    const k = cv.getContext("2d")!; k.imageSmoothingQuality = "high";
    k.drawImage(cur, 0, 0, cw, ch, 0, 0, cv.width, cv.height);
    etapes.push(cv); cur = cv; cw = cv.width; ch = cv.height;
  }
  for (let i = etapes.length - 2; i >= 0; i--) {
    const k = etapes[i].getContext("2d")!; k.imageSmoothingQuality = "high";
    k.clearRect(0, 0, etapes[i].width, etapes[i].height);
    k.drawImage(cur, 0, 0, cw, ch, 0, 0, etapes[i].width, etapes[i].height);
    cur = etapes[i]; cw = etapes[i].width; ch = etapes[i].height;
  }
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  const k = out.getContext("2d")!; k.imageSmoothingQuality = "high";
  k.drawImage(cur, 0, 0, cw, ch, 0, 0, w, h);
  return out;
}

/** Masque du ciel : blanc au-dessus du bord de l'îlot, avec une transition douce. */
function masqueCiel() {
  const m = document.createElement("canvas"); m.width = W; m.height = H;
  const k = m.getContext("2d")!;
  k.fillStyle = "#fff";
  k.beginPath(); k.moveTo(0, 0); k.lineTo(W, 0);
  for (let i = 40; i >= 0; i--) { const u = i / 40; k.lineTo(u * W, hautIlot(u) * H - 6); }
  k.closePath(); k.fill();
  return flou(m, W, H, [4, 8]);
}

/** Fond du thème préparé une fois : ciel un peu flou et plus sombre en haut, brume claire à l'horizon. */
export function fondProfond(im: HTMLImageElement, cle: string): HTMLCanvasElement {
  const c0 = caches.get(cle);
  if (c0) return c0;
  const out = document.createElement("canvas"); out.width = W; out.height = H;
  const k = out.getContext("2d")!;
  k.drawImage(im, 0, 0, W, H);
  const masque = masqueCiel();
  const dans = (cv: HTMLCanvasElement) => { const x = cv.getContext("2d")!; x.globalCompositeOperation = "destination-in"; x.drawImage(masque, 0, 0); return cv; };
  // 1. ciel flouté (en partie : on garde la texture des nébuleuses)
  const f = dans(flou(im, W, H, [2, 4]));
  k.globalAlpha = 0.7; k.drawImage(f, 0, 0); k.globalAlpha = 1;
  // 2. assombrissement : plus marqué en haut, presque rien près de l'horizon
  const s = document.createElement("canvas"); s.width = W; s.height = H;
  const ks = s.getContext("2d")!;
  const g = ks.createLinearGradient(0, 0, 0, H * 0.7);
  g.addColorStop(0, "rgba(10,3,30,.34)"); g.addColorStop(0.6, "rgba(10,3,30,.16)"); g.addColorStop(1, "rgba(10,3,30,.04)");
  ks.fillStyle = g; ks.fillRect(0, 0, W, H);
  // coins un peu plus sombres (vignettage léger) pour recentrer le regard
  const v = ks.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, W * 0.72);
  v.addColorStop(0, "rgba(8,2,24,0)"); v.addColorStop(1, "rgba(8,2,24,.3)");
  ks.fillStyle = v; ks.fillRect(0, 0, W, H);
  k.drawImage(dans(s), 0, 0);
  // 3. brume lumineuse juste au-dessus de l'îlot : l'horizon recule
  const b = document.createElement("canvas"); b.width = W; b.height = H;
  const kb = b.getContext("2d")!;
  const hb = kb.createLinearGradient(0, H * 0.48, 0, H * 0.72);
  hb.addColorStop(0, "rgba(220,180,255,0)"); hb.addColorStop(1, "rgba(220,180,255,.13)");
  kb.fillStyle = hb; kb.fillRect(0, 0, W, H);
  k.drawImage(dans(b), 0, 0);
  caches.set(cle, out);
  return out;
}

// ── Étoiles ──
type Etoile = { x: number; y: number; r: number; ph: number; v: number; croix: boolean };
const etoilesPar = new Map<string, Etoile[]>();
function lesEtoiles(horizon: (x: number) => number, cle: string) {
  const deja = etoilesPar.get(cle);
  if (deja) return deja;
  let g = 12345;
  const rnd = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const etoiles: Etoile[] = [];
  let essais = 0;
  while (etoiles.length < 46 && essais++ < 2000) {
    const x = rnd() * W, y = rnd() * H * 0.62;
    if (y > horizon(x)) continue;
    etoiles.push({ x, y, r: 0.8 + rnd() * 1.6, ph: rnd() * 10, v: 0.6 + rnd() * 1.6, croix: rnd() < 0.18 });
  }
  etoilesPar.set(cle, etoiles);
  return etoiles;
}

type Filante = { t0: number; x: number; y: number; dx: number; dy: number; duree: number; long: number };
const filante: { courante: Filante | null; prochaine: number } = { courante: null, prochaine: 0 };

/** Étoiles qui scintillent + une étoile filante de temps en temps (à dessiner juste après le fond). */
const horizonIlot = (x: number) => hautIlot(x / W) * H - 40;
export function dessinerCiel(c: CanvasRenderingContext2D, t: number, horizon: (x: number) => number = horizonIlot) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const e of lesEtoiles(horizon, horizon === horizonIlot ? "ilot" : "mer")) {
    const a = 0.25 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * e.v + e.ph), 2);
    c.fillStyle = `rgba(255,245,255,${a})`;
    c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.fill();
    if (e.croix && a > 0.5) {
      const l = e.r * 4 * (a - 0.4);
      c.fillStyle = `rgba(255,240,255,${(a - 0.5) * 0.9})`;
      c.fillRect(e.x - l, e.y - 0.5, l * 2, 1);
      c.fillRect(e.x - 0.5, e.y - l, 1, l * 2);
    }
  }
  // étoile filante
  if (!filante.prochaine) filante.prochaine = t + 3 + Math.random() * 6;
  if (!filante.courante && t > filante.prochaine) {
    const sens = Math.random() < 0.5 ? 1 : -1;
    const ang = 0.32 + Math.random() * 0.3; // descend en biais
    filante.courante = { t0: t, x: W * (0.15 + Math.random() * 0.7), y: H * (0.05 + Math.random() * 0.22), dx: sens * Math.cos(ang), dy: Math.sin(ang), duree: 0.9 + Math.random() * 0.5, long: 120 + Math.random() * 90 };
    filante.prochaine = t + 7 + Math.random() * 11;
  }
  const f = filante.courante;
  if (f) {
    const u = (t - f.t0) / f.duree;
    if (u >= 1) filante.courante = null;
    else {
      const dist = 420 * u;
      const hx = f.x + f.dx * dist, hy = f.y + f.dy * dist;
      const a = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85;
      const queue = f.long * (0.4 + 0.6 * Math.min(1, u * 3));
      const g = c.createLinearGradient(hx, hy, hx - f.dx * queue, hy - f.dy * queue);
      g.addColorStop(0, `rgba(255,248,230,${0.9 * a})`); g.addColorStop(0.3, `rgba(255,214,240,${0.4 * a})`); g.addColorStop(1, "rgba(255,214,240,0)");
      c.strokeStyle = g; c.lineWidth = 2.2; c.lineCap = "round";
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - f.dx * queue, hy - f.dy * queue); c.stroke();
      const h = c.createRadialGradient(hx, hy, 0, hx, hy, 9);
      h.addColorStop(0, `rgba(255,250,235,${a})`); h.addColorStop(1, "rgba(255,250,235,0)");
      c.fillStyle = h; c.fillRect(hx - 9, hy - 9, 18, 18);
    }
  }
  c.restore();
}

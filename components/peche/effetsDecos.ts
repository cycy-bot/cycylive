// Petites animations des décorations du Nébularium : lumières qui respirent, reflets,
// eau de la fontaine, vraie heure sur l'horloge céleste… Tout reste doux et discret.
// Dessinées par-dessus l'image, dans son repère : l'image occupe x ∈ [-dw/2, dw/2], y ∈ [-dh, 0].

type C = CanvasRenderingContext2D;

/** Point de l'image en fractions (u de gauche à droite, v de haut en bas). */
const P = (dw: number, dh: number, u: number, v: number): [number, number] => [-dw / 2 + u * dw, -dh + v * dh];

/** Halo de lumière (mode « lighter »). */
function halo(c: C, x: number, y: number, r: number, rgb: string, a: number) {
  if (a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.45, `rgba(${rgb},${a * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Petit éclat en étoile à 4 branches, avec un cœur lumineux. */
function eclat(c: C, x: number, y: number, r: number, a: number, rgb = "255,246,220") {
  if (a <= 0.01) return;
  halo(c, x, y, r * 1.4, rgb, a * 0.5);
  c.fillStyle = `rgba(${rgb},${a})`;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r * 0.32, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * 0.32, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.moveTo(x - r * 0.7, y);
  c.quadraticCurveTo(x, y, x, y - r * 0.22);
  c.quadraticCurveTo(x, y, x + r * 0.7, y);
  c.quadraticCurveTo(x, y, x, y + r * 0.22);
  c.quadraticCurveTo(x, y, x - r * 0.7, y);
  c.fill();
}

/** Scintillement : courts éclats espacés, chacun à son rythme. */
const scintille = (t: number, ph: number, periode = 3.2) => {
  const u = ((t + ph * 7.3) % periode) / periode;
  return u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0;
};

/** Reflet qui balaie l'objet de temps en temps (bande claire en diagonale, limitée à l'image). */
function balayage(c: C, im: HTMLImageElement, dw: number, dh: number, t: number, ph: number, periode = 6, force = 0.35) {
  const u = ((t + ph * 3.1) % periode) / 1.1; // le reflet passe en ~1 s, puis repos
  if (u > 1) return;
  const tmp = tampon(dw, dh);
  if (!tmp) return;
  const k = tmp.getContext("2d")!;
  k.clearRect(0, 0, tmp.width, tmp.height);
  k.globalCompositeOperation = "source-over";
  k.drawImage(im, 0, 0, tmp.width, tmp.height);
  k.globalCompositeOperation = "source-in";
  const cx = (-0.3 + u * 1.6) * tmp.width;
  const g = k.createLinearGradient(cx - tmp.width * 0.18, 0, cx + tmp.width * 0.18, tmp.height * 0.4);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, `rgba(255,250,235,${force})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  k.fillStyle = g;
  k.fillRect(0, 0, tmp.width, tmp.height);
  c.drawImage(tmp, -dw / 2, -dh, dw, dh);
}
let _tampon: HTMLCanvasElement | null = null;
function tampon(dw: number, dh: number) {
  if (typeof document === "undefined") return null;
  _tampon ||= document.createElement("canvas");
  const w = Math.max(8, Math.round(dw)), h = Math.max(8, Math.round(dh));
  if (_tampon.width !== w || _tampon.height !== h) { _tampon.width = w; _tampon.height = h; }
  return _tampon;
}

/** Léger balancement (fougère) : à appliquer avant de dessiner l'image. */
export function avantDeco(c: C, cle: string, dh: number, t: number, ph: number) {
  if (cle === "fougere-aurore") {
    const s = Math.sin(t * 0.9 + ph) * 0.035 + Math.sin(t * 2.1 + ph) * 0.008;
    c.transform(1, 0, s, 1, 0, 0); // cisaillement depuis la base : le haut bouge, le pied reste au sol
  }
  void dh;
}

/** Effets d'une décoration (appelé juste après avoir dessiné son image). */
export function effetsDeco(c: C, cle: string, im: HTMLImageElement, dw: number, dh: number, t: number, ph: number, retournee: boolean) {
  const p = (u: number, v: number) => P(dw, dh, u, v);
  c.save();
  switch (cle) {
    case "horloge-celeste": {
      // cadran repeint, puis aiguilles à l'heure réelle (l'horloge garde son sens même retournée)
      if (retournee) c.scale(-1, 1);
      const [x, y] = p(0.5, 0.475);
      const R = dw * 0.3;
      const fond = c.createRadialGradient(x, y, 0, x, y, R);
      fond.addColorStop(0, "rgba(44,20,86,1)"); fond.addColorStop(0.82, "rgba(36,15,72,1)"); fond.addColorStop(1, "rgba(36,15,72,0)");
      c.fillStyle = fond;
      c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(200,170,255,.16)"; c.lineWidth = Math.max(1, dw * 0.004);
      for (const k of [0.32, 0.52, 0.72]) { c.beginPath(); c.arc(x, y, R * k, 0, Math.PI * 2); c.stroke(); }
      const d = new Date();
      const s = d.getSeconds() + d.getMilliseconds() / 1000;
      const m = d.getMinutes() + s / 60;
      const h = (d.getHours() % 12) + m / 60;
      const aiguille = (ang: number, long: number, larg: number, coul: string, bout?: string, rb = 0) => {
        const a = ang * Math.PI * 2 - Math.PI / 2;
        const ex = x + Math.cos(a) * long, ey = y + Math.sin(a) * long;
        c.strokeStyle = coul; c.lineWidth = larg; c.lineCap = "round";
        c.beginPath(); c.moveTo(x - Math.cos(a) * long * 0.12, y - Math.sin(a) * long * 0.12); c.lineTo(ex, ey); c.stroke();
        if (bout) { c.fillStyle = bout; c.beginPath(); c.arc(ex, ey, rb, 0, Math.PI * 2); c.fill(); }
      };
      c.shadowColor = "rgba(255,200,120,.5)"; c.shadowBlur = dw * 0.02;
      aiguille(h / 12, R * 0.5, dw * 0.022, "#f2c766", "#f6a6d8", dw * 0.03);
      aiguille(m / 60, R * 0.74, dw * 0.014, "#f7d98a", "#8fc8ff", dw * 0.024);
      c.shadowBlur = 0;
      aiguille(s / 60, R * 0.82, Math.max(1, dw * 0.006), "rgba(255,190,225,.9)");
      // petit soleil au centre qui rayonne
      c.globalCompositeOperation = "lighter";
      halo(c, x, y, dw * 0.12, "255,200,110", 0.45 + Math.sin(t * 2) * 0.1);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#ffd36b"; c.beginPath(); c.arc(x, y, dw * 0.032, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(x - dw * 0.008, y - dw * 0.008, dw * 0.013, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = "lighter";
      eclat(c, ...p(0.5, 0.075), dw * 0.05, 0.6 * scintille(t, ph, 4));
      break;
    }
    case "fontaine-poussiere": {
      // jets de poussière d'or : des gouttelettes qui suivent des arcs, puis le bassin qui miroite
      c.globalCompositeOperation = "lighter";
      const [bx, by] = p(0.5, 0.3);
      const jets = [-0.27, -0.14, 0.14, 0.27];
      for (let j = 0; j < jets.length; j++) {
        const ex = jets[j] * dw, haut = dh * (0.2 + Math.abs(jets[j]) * 0.25);
        for (let i = 0; i < 7; i++) {
          const u = ((t * 0.55 + i / 7 + j * 0.13) % 1);
          const gx = bx + ex * u;
          const gy = by - 4 * haut * u * (1 - u) + dh * 0.17 * u * u;
          const a = Math.sin(u * Math.PI) * 0.85;
          c.fillStyle = `rgba(255,226,140,${a})`;
          c.beginPath(); c.arc(gx, gy, dw * (0.007 + 0.005 * (1 - u)), 0, Math.PI * 2); c.fill();
        }
      }
      // jet central qui monte et retombe
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.7 + i / 6) % 1;
        c.fillStyle = `rgba(255,240,190,${Math.sin(u * Math.PI) * 0.8})`;
        c.beginPath(); c.arc(bx + Math.sin(i * 2.3 + t) * dw * 0.012, by - dh * 0.24 * Math.sin(u * Math.PI), dw * 0.008, 0, Math.PI * 2); c.fill();
      }
      halo(c, bx, by - dh * 0.06, dw * 0.22, "255,214,140", 0.18 + Math.sin(t * 1.7) * 0.05);
      // surface du bassin : un reflet qui glisse
      const [sx, sy] = p(0.5, 0.455);
      c.save();
      c.beginPath(); c.ellipse(sx, sy, dw * 0.27, dh * 0.035, 0, 0, Math.PI * 2); c.clip();
      const lx = sx + Math.sin(t * 0.8 + ph) * dw * 0.2;
      const g = c.createRadialGradient(lx, sy, 0, lx, sy, dw * 0.12);
      g.addColorStop(0, "rgba(255,236,190,.45)"); g.addColorStop(1, "rgba(255,236,190,0)");
      c.fillStyle = g; c.fillRect(sx - dw * 0.3, sy - dh * 0.05, dw * 0.6, dh * 0.1);
      c.restore();
      break;
    }
    case "lanterne-lune": {
      c.globalCompositeOperation = "lighter";
      const vac = 0.85 + Math.sin(t * 1.3 + ph) * 0.08 + Math.sin(t * 7.1 + ph) * 0.025; // flamme qui vit
      halo(c, ...p(0.5, 0.42), dw * 0.75, "255,214,150", 0.34 * vac);
      halo(c, ...p(0.5, 0.42), dw * 0.22, "255,240,200", 0.4 * vac);
      eclat(c, ...p(0.43, 0.36), dw * 0.05, 0.7 * scintille(t, ph, 3.6));
      break;
    }
    case "neon-cycy": {
      c.globalCompositeOperation = "lighter";
      // néon : lueur violette stable, avec de très rares petits grésillements
      const u = (t + ph * 11) % 9;
      const gres = u > 8.6 && Math.sin(u * 60) > 0 ? 0.35 : 1;
      halo(c, ...p(0.5, 0.5), dw * 0.62, "196,110,255", 0.32 * gres);
      c.globalAlpha = 0.28 * gres;
      c.drawImage(im, -dw / 2, -dh, dw, dh);
      c.globalAlpha = 1;
      eclat(c, ...p(0.6, 0.47), dw * 0.06, 0.7 * scintille(t, ph, 4.2), "255,230,255");
      break;
    }
    case "phare-lunaire": {
      c.globalCompositeOperation = "lighter";
      const [lx, ly] = p(0.5, 0.37);
      // faisceau qui tourne : sa largeur apparente suit la rotation, il pâlit quand il passe derrière
      const a = t * 0.9 + ph;
      const cote = Math.cos(a), devant = Math.sin(a);
      const long = dw * 2.1 * Math.abs(cote);
      if (long > 4) {
        const g = c.createLinearGradient(lx, ly, lx + Math.sign(cote) * long, ly);
        const al = 0.22 + 0.16 * Math.max(0, devant);
        g.addColorStop(0, `rgba(255,240,200,${al})`); g.addColorStop(1, "rgba(255,240,200,0)");
        c.fillStyle = g;
        c.beginPath(); c.moveTo(lx, ly - dh * 0.025); c.lineTo(lx + Math.sign(cote) * long, ly - dh * 0.12); c.lineTo(lx + Math.sign(cote) * long, ly + dh * 0.12); c.lineTo(lx, ly + dh * 0.025); c.fill();
      }
      halo(c, lx, ly, dw * 0.45, "255,236,180", 0.38 + 0.15 * Math.max(0, devant));
      halo(c, ...p(0.27, 0.63), dw * 0.08, "255,220,150", 0.22);
      halo(c, ...p(0.73, 0.63), dw * 0.08, "255,220,150", 0.22);
      break;
    }
    case "champignons-etoiles": {
      c.globalCompositeOperation = "lighter";
      const r = 0.5 + 0.5 * Math.sin(t * 0.9 + ph);
      halo(c, ...p(0.55, 0.3), dw * 0.45, "120,170,255", 0.12 + 0.1 * r);
      halo(c, ...p(0.3, 0.55), dw * 0.25, "220,140,255", 0.1 + 0.08 * (1 - r));
      const pts: [number, number][] = [[0.55, 0.13], [0.72, 0.25], [0.35, 0.3], [0.86, 0.57], [0.2, 0.48]];
      pts.forEach(([u, v], i) => eclat(c, ...p(u, v), dw * 0.045, 0.8 * scintille(t, ph + i * 0.7, 3.8)));
      break;
    }
    case "cristaux": {
      c.globalCompositeOperation = "lighter";
      halo(c, ...p(0.5, 0.45), dw * 0.5, "210,150,255", 0.12 + Math.sin(t * 1.1 + ph) * 0.05);
      c.globalCompositeOperation = "lighter";
      balayage(c, im, dw, dh, t, ph, 5.5, 0.4);
      c.globalCompositeOperation = "lighter";
      eclat(c, ...p(0.44, 0.08), dw * 0.06, 0.9 * scintille(t, ph, 4.5));
      eclat(c, ...p(0.72, 0.33), dw * 0.045, 0.8 * scintille(t, ph + 1.3, 4.5));
      break;
    }
    case "couveuse-etoile": {
      c.globalCompositeOperation = "lighter";
      const b = 0.5 + 0.5 * Math.sin(t * 1.4 + ph);
      halo(c, ...p(0.5, 0.36), dw * 0.6, "255,210,110", 0.18 + 0.14 * b);
      eclat(c, ...p(0.5, 0.12), dw * 0.05, 0.8 * scintille(t, ph, 3.4));
      break;
    }
    case "arche-constellation": {
      c.globalCompositeOperation = "lighter";
      const pts: [number, number, number][] = [[0.63, 0.41, 1], [0.35, 0.47, 0.8], [0.6, 0.56, 0.7], [0.48, 0.63, 0.9], [0.33, 0.68, 0.7]];
      pts.forEach(([u, v, k], i) => {
        const [sx, sy] = p(u, v);
        halo(c, sx, sy, dw * 0.08 * k, "255,226,150", 0.16 + 0.1 * Math.sin(t * 1.6 + i * 1.7));
        eclat(c, sx, sy, dw * 0.05 * k, 0.75 * scintille(t, ph + i * 0.9, 3.6));
      });
      break;
    }
    case "mini-trou-noir": {
      // le disque tourne : des filets de lumière glissent sur l'anneau, le centre aspire
      const [cx, cy] = p(0.5, 0.47);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 14; i++) {
        const a = t * 1.1 + (i / 14) * Math.PI * 2 + ph;
        const rx = dw * (0.2 + 0.03 * Math.sin(i * 1.7)), ry = dh * 0.075;
        const ex = cx + Math.cos(a) * rx, ey = cy + Math.sin(a) * ry;
        const devant = Math.sin(a) > 0 ? 1 : 0.45;
        c.fillStyle = `rgba(255,170,230,${0.5 * devant})`;
        c.beginPath(); c.ellipse(ex, ey, dw * 0.014, dh * 0.006, a + Math.PI / 2, 0, Math.PI * 2); c.fill();
      }
      c.globalCompositeOperation = "source-over";
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, dw * 0.09);
      const k = 0.5 + 0.5 * Math.sin(t * 1.5);
      g.addColorStop(0, `rgba(8,0,18,${0.55 + 0.2 * k})`); g.addColorStop(1, "rgba(8,0,18,0)");
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, dw * 0.09, dh * 0.05, 0, 0, Math.PI * 2); c.fill();
      break;
    }
    case "mini-fusee": {
      c.globalCompositeOperation = "lighter";
      halo(c, ...p(0.5, 0.4), dw * 0.16, "200,170,255", 0.25 + 0.1 * Math.sin(t * 2 + ph));
      eclat(c, ...p(0.44, 0.35), dw * 0.04, 0.8 * scintille(t, ph, 3.5));
      // petite lueur de réacteur sous la fusée
      halo(c, ...p(0.5, 0.97), dw * 0.16, "255,180,120", 0.18 + 0.08 * Math.sin(t * 9 + ph));
      break;
    }
    case "satellite": {
      c.globalCompositeOperation = "lighter";
      eclat(c, ...p(0.53, 0.1), dw * 0.06, 0.3 + 0.6 * scintille(t, ph, 2.6));
      // balise qui clignote doucement
      const bip = ((t + ph) % 2.4) < 0.25 ? 1 : 0;
      halo(c, ...p(0.5, 0.56), dw * 0.07, "255,140,200", 0.15 + 0.4 * bip);
      c.globalCompositeOperation = "lighter";
      balayage(c, im, dw, dh, t, ph, 7, 0.32);
      break;
    }
    case "telescope": {
      c.globalCompositeOperation = "lighter";
      halo(c, ...p(0.84, 0.2), dw * 0.14, "170,200,255", 0.18 + 0.06 * Math.sin(t * 1.4 + ph));
      eclat(c, ...p(0.8, 0.16), dw * 0.05, 0.85 * scintille(t, ph, 5));
      break;
    }
    case "boite-musique": {
      c.globalCompositeOperation = "lighter";
      halo(c, ...p(0.55, 0.45), dw * 0.22, "255,214,240", 0.16 + 0.08 * Math.sin(t * 1.8 + ph));
      eclat(c, ...p(0.5, 0.06), dw * 0.045, 0.8 * scintille(t, ph, 3.9));
      break;
    }
    case "mini-saturne": {
      c.globalCompositeOperation = "lighter";
      balayage(c, im, dw, dh, t, ph, 6.5, 0.28);
      break;
    }
    case "chateau-lunaire": {
      c.globalCompositeOperation = "lighter";
      eclat(c, ...p(0.58, 0.12), dw * 0.045, 0.75 * scintille(t, ph, 4));
      break;
    }
    case "autel-fusion": {
      c.globalCompositeOperation = "lighter";
      halo(c, ...p(0.5, 0.38), dw * 0.22, "255,150,210", 0.12 + 0.08 * Math.sin(t * 1.6 + ph));
      break;
    }
  }
  c.restore();
}

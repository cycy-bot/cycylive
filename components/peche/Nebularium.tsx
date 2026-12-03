"use client";

// Le Nébularium : la bulle de verre posée sur l'îlot, où flottent les créatures pêchées.
// On les caresse, on les nourrit, on joue avec, on les brosse ; heureuses, elles produisent
// de la Poussière d'étoile. Mode « Décorer » : on pose et déplace les décorations sur l'îlot.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { appel, COULEUR_RARETE, ICONE_OBJET, NOMS_RARETE, POUSSIERE, signaler, type Catalogue, type Creature, type Etat, type Placement } from "./api";
import {
  ajuster, AVEC_DODO, DE_FACE, dessinerParticules, dessinerVivante, gerbe, H, hautIlot, img, MODES, pointScene, pret, srcCreature, srcDeco, tailleCreature, tailleDeco, W, type Particule,
} from "./moteur";

type Agent = {
  id: number; e: string; s: number; rarete: string; x: number; y: number; z: number; tx: number; ty: number; tz: number; vx: number; vy: number;
  face: number; faceCible: number; tourneP: number; incl: number; ph: number; w: number; h: number; attente: number; dodo: number; cligne: number; saut: number; bonheur: number;
  ech: number; echX: number; sombre: number; force: number;
};
type Effet = { type: "objet" | "jouet" | "brosse" | "texte"; id?: number; src?: string; texte?: string; couleur?: string; x?: number; y?: number; t0: number; duree: number };

const STADES = ["Bébé", "Jeune", "Adulte"];
// Zone de nage : l'intérieur de la bulle, au-dessus de l'îlot
const BULLE = { cx: 768, cy: 430, rx: 560, ry: 290 };

export default function Nebularium({ etat, cat, majEtat, toast, aller }: { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const agents = useRef(new Map<number, Agent>());
  const ps = useRef<Particule[]>([]);
  const effets = useRef<Effet[]>([]);
  const [choisie, setChoisie] = useState<number | null>(null);
  const [decorer, setDecorer] = useState(false);
  const [decoChoisie, setDecoChoisie] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [recu, setRecu] = useState(Date.now());
  const [, forcer] = useState(0);
  const places = useRef<Placement[]>(etat.decos.placees);
  const glisse = useRef<{ cle: string; dx: number; dy: number; bouge: boolean } | null>(null);
  const vue = useRef({ choisie: null as number | null, decorer: false, decoChoisie: null as string | null, theme: etat.theme });
  vue.current = { choisie, decorer, decoChoisie, theme: etat.theme };

  useEffect(() => { if (!glisse.current) places.current = etat.decos.placees; }, [etat.decos.placees]);
  useEffect(() => setRecu(Date.now()), [etat]);
  // horloge des temps d'attente (caresser, jouer, brosser)
  useEffect(() => { const i = setInterval(() => forcer((n) => n + 1), 15000); return () => clearInterval(i); }, []);

  // Agents : un par créature, créés à leur arrivée, adaptés après une fusion
  useEffect(() => {
    const m = agents.current;
    const ids = new Set(etat.creatures.map((c) => c.id));
    for (const id of [...m.keys()]) if (!ids.has(id)) m.delete(id);
    for (const c of etat.creatures) {
      const [w, h] = tailleCreature(c.e, c.s, c.rarete);
      const a = m.get(c.id);
      if (a) { if (a.s !== c.s) { a.s = c.s; a.w = w; a.h = h; } continue; }
      const p = cible(c.e);
      const face = DE_FACE.has(c.e) ? -1 : Math.random() < 0.5 ? -1 : 1;
      m.set(c.id, { id: c.id, e: c.e, s: c.s, rarete: c.rarete, x: p[0], y: p[1], z: p[2], tx: p[0], ty: p[1], tz: p[2], vx: 0, vy: 0, face, faceCible: face, tourneP: -1, incl: 0, ph: Math.random() * 10, w, h, attente: Math.random() * 2, dodo: 0, cligne: 2 + Math.random() * 4, saut: 0, bonheur: 0, ech: 1, echX: 1, sombre: 0, force: 1 });
    }
  }, [etat.creatures]);

  const creature = etat.creatures.find((c) => c.id === choisie) || null;

  // ── Boucle de dessin ──
  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c || !cv.current) return;
    const reflet = img("/peche/fonds/reflet.webp");
    let raf = 0;
    let prec = performance.now() / 1000;
    const ambiance: Particule[] = [];
    const boucle = () => {
      raf = requestAnimationFrame(boucle);
      if (document.hidden) return;
      const t = performance.now() / 1000;
      const dt = Math.min(0.05, t - prec);
      prec = t;
      const k = ajuster(cv.current!);
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, W, H);
      const v = vue.current;
      const fond = img(`/peche/themes/${v.theme}.webp`);
      if (pret(fond)) c.drawImage(fond, 0, 0, W, H);
      else { c.fillStyle = "#1a0d38"; c.fillRect(0, 0, W, H); }

      // lumière qui respire
      const g = c.createRadialGradient(768, 420, 40, 768, 420, 620);
      g.addColorStop(0, `rgba(255,200,255,${0.07 + Math.sin(t * 0.8) * 0.035})`);
      g.addColorStop(1, "rgba(255,200,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // particules qui flottent dans la bulle
      if (Math.random() < dt * 6) ambiance.push({ x: 260 + Math.random() * 1016, y: 650 + Math.random() * 100, vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 22, vie: 6 + Math.random() * 4, age: 0, taille: 1.6 + Math.random() * 2.6, couleur: ["#ffe9b0", "#f3c8ff", "#c8e6ff"][Math.floor(Math.random() * 3)], forme: Math.random() < 0.7 ? "rond" : "etoile" });
      dessinerParticules(c, ambiance, dt);

      // décorations et crabes, triés par profondeur
      const items: { y: number; dessin: () => void }[] = [];
      for (const p of places.current) {
        const di = img(srcDeco(p.cle));
        if (!pret(di)) continue;
        const [dw, dh] = tailleDeco(p.cle, p.y);
        const x = p.x * W, y = p.y * H;
        items.push({
          y,
          dessin: () => {
            c.save();
            c.globalAlpha = 0.35;
            c.fillStyle = "#1a0b33";
            c.beginPath(); c.ellipse(x, y - 4, dw * 0.38, dh * 0.07, 0, 0, Math.PI * 2); c.fill();
            c.restore();
            c.save();
            c.translate(x, y);
            if (p.f) c.scale(-1, 1);
            if (p.cle === "mini-saturne" || p.cle === "horloge-celeste") c.translate(0, Math.sin(t * 1.5) * 4);
            c.drawImage(di, -dw / 2, -dh, dw, dh);
            c.restore();
            if (v.decorer) {
              c.save();
              c.strokeStyle = v.decoChoisie === p.cle ? "#ffe7a3" : "rgba(255,255,255,.35)";
              c.setLineDash([10, 8]); c.lineWidth = 3;
              c.strokeRect(x - dw / 2, y - dh, dw, dh);
              c.restore();
            }
            // effets des décorations magiques
            if (p.cle === "fontaine-poussiere" && Math.random() < dt * 8) ps.current.push({ x: x + (Math.random() - 0.5) * 12, y: y - dh * 0.8, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 40, vie: 1.2, age: 0, taille: 3, couleur: "#ffd36b", forme: "etoile" });
            if (p.cle === "boite-musique" && Math.random() < dt * 0.9) ps.current.push({ x: x + (Math.random() - 0.5) * 30, y: y - dh * 0.75, vx: (Math.random() - 0.5) * 20, vy: -35, vie: 2.4, age: 0, taille: 8, couleur: "#f3c8ff", forme: "note" });
            if (p.cle === "phare-lunaire") { c.save(); c.globalCompositeOperation = "lighter"; const lg = c.createRadialGradient(x, y - dh * 0.82, 4, x, y - dh * 0.82, 70); lg.addColorStop(0, `rgba(255,240,200,${0.35 + Math.sin(t * 2) * 0.15})`); lg.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = lg; c.fillRect(x - 80, y - dh * 0.82 - 80, 160, 160); c.restore(); }
          },
        });
      }

      const actifs = [...agents.current.values()];
      for (const a of actifs) {
        bouger(a, dt, t);
        const dessin = () => dessinerAgent(c, a, t, v.choisie === a.id, v.decorer, k);
        if (MODES[a.e] === "crabe") items.push({ y: a.y + (a.h * a.ech) / 2, dessin });
      }
      // ombres douces des créatures sur l'îlot : elles donnent la profondeur
      for (const a of actifs) {
        if (MODES[a.e] === "crabe" || a.x < W * 0.07 || a.x > W * 0.93) continue;
        const sol = (hautIlot(a.x / W) + 0.03 + a.z * 0.17) * H;
        const haut = Math.max(0, sol - a.y);
        const f = Math.max(0.15, 1 - haut / 650);
        const rx = a.w * a.ech * 0.4 * (0.7 + 0.3 * f);
        c.save();
        c.globalAlpha = (v.decorer ? 0.08 : 0.2) * f;
        const og = c.createRadialGradient(a.x, sol, 1, a.x, sol, rx);
        og.addColorStop(0, "rgba(20,6,45,1)"); og.addColorStop(1, "rgba(20,6,45,0)");
        c.fillStyle = og;
        c.translate(0, sol); c.scale(1, 0.24); c.translate(0, -sol);
        c.fillRect(a.x - rx, sol - rx, rx * 2, rx * 2);
        c.restore();
      }
      items.sort((p, q) => p.y - q.y).forEach((i) => i.dessin());
      for (const a of actifs.filter((a) => MODES[a.e] !== "crabe").sort((p, q) => p.z - q.z)) dessinerAgent(c, a, t, v.choisie === a.id, v.decorer, k);

      // effets des soins
      const fx = effets.current;
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i];
        const u = (t - f.t0) / f.duree;
        if (u >= 1) { fx.splice(i, 1); continue; }
        if (u < 0) continue;
        const a = f.id != null ? agents.current.get(f.id) : null;
        if (f.type === "texte") {
          c.save();
          c.globalAlpha = u < 0.8 ? 1 : (1 - u) / 0.2;
          c.font = "bold 40px system-ui, sans-serif"; c.textAlign = "center";
          c.lineWidth = 6; c.strokeStyle = "#2a1255"; c.fillStyle = f.couleur || "#ffe7a3";
          const x = a ? a.x : f.x || 768, y = (a ? a.y - a.h * 0.6 : f.y || 400) - u * 70;
          c.strokeText(f.texte || "", x, y); c.fillText(f.texte || "", x, y);
          c.restore();
          continue;
        }
        if (!a || !f.src) continue;
        const o = img(f.src);
        if (!pret(o)) continue;
        c.save();
        if (f.type === "objet") {
          const y = a.y - a.h * 0.9 + Math.min(1, u * 1.6) * a.h * 0.55;
          c.globalAlpha = u > 0.75 ? (1 - u) / 0.25 : 1;
          c.drawImage(o, a.x - 34, y - 34, 68, 68);
          if (u > 0.6 && Math.random() < 0.4) gerbe(ps.current, a.x, a.y - a.h * 0.2, 1, ["#ffd6a0", "#ffb6d9"], { vitesse: 90, taille: 4, vie: 0.6, forme: "rond" });
        } else if (f.type === "jouet") {
          const ang = u * Math.PI * 5;
          const x = a.x + Math.cos(ang) * a.w * 0.75, y = a.y + Math.sin(ang) * a.h * 0.45;
          c.translate(x, y); c.rotate(ang + Math.PI);
          c.drawImage(o, -40, -36, 80, 72);
          if (Math.random() < 0.6) gerbe(ps.current, x, y, 1, ["#ffd1f0", "#fff0b8", "#d8c2ff"], { vitesse: 30, taille: 5, vie: 0.7 });
        } else if (f.type === "brosse") {
          const x = a.x + Math.sin(u * Math.PI * 8) * a.w * 0.25, y = a.y - a.h * 0.1;
          c.translate(x, y); c.rotate(-0.5 + Math.sin(u * Math.PI * 8) * 0.25);
          c.drawImage(o, -34, -38, 68, 76);
          if (Math.random() < 0.5) gerbe(ps.current, a.x + (Math.random() - 0.5) * a.w, a.y + (Math.random() - 0.5) * a.h, 1, ["#ffffff", "#ffe7a3", "#e6d2ff"], { vitesse: 20, taille: 6, vie: 0.8 });
        }
        c.restore();
      }
      dessinerParticules(c, ps.current, dt);

      // reflet de la bulle, par-dessus tout
      if (pret(reflet)) { c.globalAlpha = 0.72 + Math.sin(t * 0.7) * 0.06; c.drawImage(reflet, 0, 0, W, H); c.globalAlpha = 1; }
    };
    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, []);

  function dessinerAgent(c: CanvasRenderingContext2D, a: Agent, t: number, choisi: boolean, attenue: boolean, k: number) {
    const enDodo = AVEC_DODO.has(a.e) && (a.dodo > t || (a.cligne < t && a.cligne > t - 0.14));
    if (a.cligne < t - 0.14) a.cligne = t + 2.5 + Math.random() * 4.5;
    const im = img(srcCreature(a.e, a.s, enDodo));
    const base = img(srcCreature(a.e, a.s));
    const i = pret(im) ? im : base;
    if (!pret(i)) return;
    const crabe = MODES[a.e] === "crabe";
    const saut = a.saut > t ? Math.sin((1 - (a.saut - t) / 0.6) * Math.PI) : 0;
    const y = a.y + Math.sin(t * 1.3 + a.ph) * (crabe ? 1.5 : 6) * a.ech - saut * 26;
    const w = a.w * a.ech, h = a.h * a.ech;
    if (choisi) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const R = Math.max(w, h) * 0.75;
      const g = c.createRadialGradient(a.x, y, 10, a.x, y, R);
      g.addColorStop(0, `rgba(255,230,170,${0.28 + Math.sin(t * 3) * 0.06})`); g.addColorStop(1, "rgba(255,230,170,0)");
      c.fillStyle = g;
      c.fillRect(a.x - R, y - R, R * 2, R * 2);
      c.restore();
    }
    dessinerVivante(c, i, {
      x: a.x, y, w: a.w, h: a.h, mode: MODES[a.e] || "flotte", t, ph: a.ph, face: a.face, force: a.force * (a.bonheur > t ? 1.5 : 1),
      echelle: a.ech * (1 + Math.sin(t * 2 + a.ph) * 0.012) * (1 + saut * 0.05), echelleX: a.echX, etirement: 1 + a.sombre * 0.12 - saut * 0.03,
      incl: a.incl, brume: crabe ? 0 : (1 - a.z) * 0.26, sombre: a.sombre, k, alpha: attenue ? 0.45 : 1,
    });
    // Poussière prête à récolter
    const cr = etatCreatures.current.get(a.id);
    if (cr && cr.res >= 1) {
      const p = img(POUSSIERE);
      if (pret(p)) { c.globalAlpha = 0.85 + Math.sin(t * 3 + a.ph) * 0.15; c.drawImage(p, a.x + w * 0.3, y - h * 0.62 + Math.sin(t * 2 + a.ph) * 4, 30, 33); c.globalAlpha = 1; }
    }
  }

  const etatCreatures = useRef(new Map<number, Creature>());
  etatCreatures.current = useMemo(() => new Map(etat.creatures.map((c) => [c.id, c])), [etat.creatures]);

  // ── Interactions ──
  const toucher = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointScene(ev.currentTarget, ev);
    if (decorer) {
      const liste = [...places.current].sort((p, q) => q.y - p.y);
      for (const p of liste) {
        const [dw, dh] = tailleDeco(p.cle, p.y);
        if (x > p.x * W - dw / 2 && x < p.x * W + dw / 2 && y > p.y * H - dh && y < p.y * H) {
          glisse.current = { cle: p.cle, dx: p.x * W - x, dy: p.y * H - y, bouge: false };
          setDecoChoisie(p.cle);
          ev.currentTarget.setPointerCapture(ev.pointerId);
          return;
        }
      }
      setDecoChoisie(null);
      return;
    }
    const liste = [...agents.current.values()].sort((p, q) => q.z - p.z);
    for (const a of liste) {
      if (Math.abs(x - a.x) < a.w * a.ech * 0.45 && Math.abs(y - a.y) < a.h * a.ech * 0.45) {
        setChoisie(a.id);
        signaler("choisie", { id: a.id });
        a.attente = 2.5; a.vx *= 0.2; a.vy *= 0.2;
        return;
      }
    }
    setChoisie(null);
  };
  const deplacer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = glisse.current;
    if (!g) return;
    const [x, y] = pointScene(ev.currentTarget, ev);
    const nx = Math.min(0.94, Math.max(0.06, (x + g.dx) / W));
    const ny = Math.min(0.97, Math.max(hautIlot(nx) + 0.02, (y + g.dy) / H));
    g.bouge = true;
    places.current = places.current.map((p) => (p.cle === g.cle ? { ...p, x: nx, y: ny } : p));
  };
  const lacher = async () => {
    const g = glisse.current;
    glisse.current = null;
    if (!g?.bouge) return;
    const p = places.current.find((q) => q.cle === g.cle);
    if (!p) return;
    try { majEtat(await appel("placer", { cle: p.cle, x: p.x, y: p.y, f: p.f })); signaler("deco"); } catch (e) { toast((e as Error).message, "erreur"); }
  };

  const agir = useCallback(async (action: string, corps: Record<string, unknown> = {}) => {
    if (occupe || choisie == null) return;
    setOccupe(true);
    try {
      const n = await appel(action, { id: choisie, ...corps });
      majEtat(n);
      signaler("soin", { action, niveaux: n.resultat?.niveaux || [] });
      const a = agents.current.get(choisie);
      const t = performance.now() / 1000;
      if (a) {
        a.saut = t + 0.6; a.bonheur = t + 2.5;
        if (action === "caresser") { a.dodo = t + 1.6; gerbe(ps.current, a.x, a.y - a.h * 0.3, 10, ["#ff9fd2", "#ffc2e4", "#ff7ec0"], { vitesse: 70, taille: 9, haut: 90, forme: "coeur", vie: 1.3 }); }
        if (action === "nourrir") effets.current.push({ type: "objet", id: a.id, src: ICONE_OBJET[corps.objet === "festin" ? "festin" : "biscuit"], t0: t, duree: 1.1 });
        if (action === "jouer") effets.current.push({ type: "jouet", id: a.id, src: "/peche/objets/jouet-comete.webp", t0: t, duree: 2.2 });
        if (action === "brosser") effets.current.push({ type: "brosse", id: a.id, src: "/peche/objets/brosse.webp", t0: t, duree: 1.6 });
        if (action === "elixir") { gerbe(ps.current, a.x, a.y, 34, ["#c48bff", "#ff9fe0", "#ffffff"], { vitesse: 200, taille: 8 }); effets.current.push({ type: "texte", id: a.id, texte: "+120 XP", couleur: "#e2c2ff", t0: t, duree: 1.6 }); }
        if (action === "nourrir" || action === "caresser") a.dodo = Math.max(a.dodo, t + (action === "nourrir" ? 1.4 : 1.6));
        for (const niv of n.resultat?.niveaux || []) {
          effets.current.push({ type: "texte", id: a.id, texte: `Niveau ${niv} !`, couleur: "#ffe7a3", t0: t + (action === "elixir" ? 1.3 : 0.3) + 0.9 * (n.resultat?.niveaux || []).indexOf(niv), duree: 1.8 });
          gerbe(ps.current, a.x, a.y, 40, ["#ffd36b", "#ffffff", "#ffb3e6"], { vitesse: 260, taille: 8 });
        }
      }
    } catch (e) {
      toast((e as Error).message, "erreur");
    }
    setOccupe(false);
  }, [occupe, choisie, majEtat, toast]);

  const recolter = async () => {
    if (occupe) return;
    setOccupe(true);
    try {
      const n = await appel("recolter");
      const t = performance.now() / 1000;
      for (const a of agents.current.values()) {
        const cr = etatCreatures.current.get(a.id);
        if (cr && cr.res >= 1) for (let i = 0; i < 8; i++) ps.current.push({ x: a.x, y: a.y - a.h * 0.4, vx: (60 - a.x) * 0.9 + (Math.random() - 0.5) * 120, vy: (40 - a.y) * 0.9 + (Math.random() - 0.5) * 120, vie: 1.1, age: Math.random() * 0.2, taille: 7, couleur: i % 2 ? "#ffd36b" : "#fff3c4" });
      }
      effets.current.push({ type: "texte", texte: `+${n.resultat?.gain || 0} Poussière d'étoile`, x: 768, y: 330, t0: t, duree: 2 });
      majEtat(n);
      signaler("recolte");
    } catch (e) {
      toast((e as Error).message, "erreur");
    }
    setOccupe(false);
  };

  const placerDeco = async (cle: string, corps: Partial<Placement> = {}) => {
    const p = places.current.find((q) => q.cle === cle);
    const base = p || { cle, x: 0.3 + Math.random() * 0.4, y: 0.84, f: 0 };
    try {
      const n = await appel("placer", { ...base, ...corps, cle });
      majEtat(n);
      setDecoChoisie(cle);
      signaler("deco");
    } catch (e) { toast((e as Error).message, "erreur"); }
  };
  const rangerDeco = async (cle: string) => {
    try { majEtat(await appel("ranger", { cle })); setDecoChoisie(null); } catch (e) { toast((e as Error).message, "erreur"); }
  };

  const aRecolter = Math.floor(etat.creatures.reduce((t, c) => t + c.res, 0));
  const cd = (s: number) => Math.max(0, s - Math.floor((Date.now() - recu) / 1000));

  return (
    <div>
      <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/10 shadow-glow" style={{ aspectRatio: "3 / 2" }}>
        <canvas
          ref={cv}
          className={`absolute inset-0 h-full w-full touch-none ${decorer ? "cursor-move" : "cursor-pointer"}`}
          onPointerDown={toucher}
          onPointerMove={deplacer}
          onPointerUp={lacher}
          onPointerCancel={lacher}
          aria-label="Le Nébularium, la bulle où vivent tes créatures"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
          <span className="pointer-events-auto hidden rounded-full bg-[#140b2c]/70 px-3 py-1 text-xs text-ink-soft backdrop-blur sm:inline">
            {etat.creatures.length} / {etat.maxCreatures} créatures
          </span>
          <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
            {!decorer && (
              <button type="button" data-tuto="recolter" onClick={recolter} disabled={occupe || aRecolter < 1} className="pe-bouton inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#ffe08a] to-[#f4a93b] px-2.5 py-1 text-xs font-bold text-[#3b1a6e] shadow disabled:opacity-50 sm:px-3.5 sm:py-1.5 sm:text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={POUSSIERE} alt="" className="h-4 w-4 sm:h-5 sm:w-5" /> Récolter {aRecolter > 0 ? `(${aRecolter})` : ""}
              </button>
            )}
            <button type="button" data-tuto="decorer" onClick={() => { setDecorer((d) => !d); setChoisie(null); setDecoChoisie(null); signaler(decorer ? "decorer-fin" : "decorer"); }} className={`rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur sm:px-3.5 sm:py-1.5 sm:text-sm ${decorer ? "bg-[#ffe7a3] text-[#3b1a6e]" : "bg-[#140b2c]/70 text-ink hover:bg-[#140b2c]/90"}`}>
              {decorer ? "Terminer" : "Décorer"}
            </button>
          </div>
        </div>
        {etat.creatures.length === 0 && !decorer && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="pe-pop max-w-sm rounded-3xl bg-[#140b2c]/75 p-6 text-center backdrop-blur">
              <p className="font-display text-xl font-bold text-ink">Ton Nébularium attend ses habitants</p>
              <p className="mt-2 text-sm text-ink-soft">Lance ta ligne dans la mer de nébuleuses : chaque créature pêchée viendra flotter ici.</p>
              <button type="button" onClick={() => aller("peche")} className="pe-bouton mt-4 rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-6 py-2.5 font-bold text-white">Aller pêcher</button>
            </div>
          </div>
        )}
      </div>

      {/* Toutes les créatures, pour les choisir facilement (surtout sur téléphone) */}
      {!decorer && etat.creatures.length > 0 && (
        <div className="mx-auto mt-3 flex max-w-5xl gap-2 overflow-x-auto pb-1" role="list" aria-label="Tes créatures" data-tuto="vignettes">
          {etat.creatures.map((c) => {
            const basse = Math.min(c.sat, c.joie, c.ecl) < 30;
            return (
              <button key={c.id} type="button" role="listitem" onClick={() => { setChoisie(c.id); signaler("choisie", { id: c.id }); }} className={`relative flex w-16 shrink-0 flex-col items-center rounded-2xl border p-1.5 ${choisie === c.id ? "border-[#ffe7a3] bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`} title={c.nom}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(c.e, c.s)} alt={c.nom} className="h-11 w-11 object-contain" />
                <span className="text-[10px] text-ink-soft">Niv. {c.n}</span>
                {basse && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#ff7a9a] shadow-[0_0_6px_#ff7a9a]" title="A besoin de soins" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Fiche de la créature choisie */}
      {!decorer && creature && (
        <FicheCreature c={creature} cat={cat} objets={etat.objets} occupe={occupe} cd={cd} agir={agir} fermer={() => setChoisie(null)} />
      )}
      {!decorer && !creature && etat.creatures.length > 0 && (
        <p className="mt-4 text-center text-sm text-ink-soft/80">Touche une créature pour t&apos;en occuper. Heureuses, elles produisent de la Poussière d&apos;étoile à récolter.</p>
      )}

      {/* Mode décoration */}
      {decorer && (
        <div className="mx-auto mt-4 max-w-5xl rounded-3xl border border-white/10 bg-card/70 p-4">
          {decoChoisie && (
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
              <span className="text-sm text-ink">{cat.decos[decoChoisie]?.nom}</span>
              <button type="button" onClick={() => { const p = places.current.find((q) => q.cle === decoChoisie); if (p) placerDeco(decoChoisie, { f: p.f ? 0 : 1 }); }} className="rounded-full bg-white/10 px-3 py-1 text-sm text-ink hover:bg-white/20">Retourner</button>
              <button type="button" onClick={() => rangerDeco(decoChoisie)} className="rounded-full bg-white/10 px-3 py-1 text-sm text-ink hover:bg-white/20">Ranger</button>
            </div>
          )}
          {etat.decos.possedees.length === 0 ? (
            <p className="text-center text-sm text-ink-soft">
              Tu n&apos;as pas encore de décoration.{" "}
              <button type="button" onClick={() => aller("boutique")} className="font-semibold text-lilac underline">Va voir la boutique</button>
            </p>
          ) : (
            <>
              <p className="mb-3 text-center text-xs text-ink-soft/80">Touche une décoration pour la poser, puis fais-la glisser sur l&apos;îlot.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {etat.decos.possedees.map((k) => {
                  const posee = etat.decos.placees.some((p) => p.cle === k);
                  return (
                    <button key={k} type="button" data-tuto={`deco-${k}`} onClick={() => (posee ? setDecoChoisie(k) : placerDeco(k))} className={`relative flex w-24 flex-col items-center rounded-2xl border p-2 text-[11px] leading-tight transition ${decoChoisie === k ? "border-[#ffe7a3] bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={srcDeco(k)} alt="" className="h-14 w-14 object-contain" />
                      <span className="mt-1 text-ink-soft">{cat.decos[k]?.nom}</span>
                      {posee && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#8ff0b5]" title="Posée" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {etat.themes.length > 1 && (
            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-ink-soft/70">Thème</p>
              <div className="flex flex-wrap justify-center gap-2">
                {etat.themes.map((k) => (
                  <button key={k} type="button" onClick={async () => { try { majEtat(await appel("theme", { cle: k })); } catch (e) { toast((e as Error).message, "erreur"); } }} className={`overflow-hidden rounded-xl border-2 ${etat.theme === k ? "border-[#ffe7a3]" : "border-transparent opacity-80 hover:opacity-100"}`} title={cat.themes[k]?.nom}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/peche/themes/${k}-mini.webp`} alt={cat.themes[k]?.nom} className="h-14 w-20 object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FicheCreature({ c, cat, objets, occupe, cd, agir, fermer }: { c: Creature; cat: Catalogue; objets: Record<string, number>; occupe: boolean; cd: (s: number) => number; agir: (a: string, corps?: Record<string, unknown>) => void; fermer: () => void }) {
  const [relacher, setRelacher] = useState(false);
  useEffect(() => setRelacher(false), [c.id]);
  const coul = COULEUR_RARETE[c.rarete];
  const attente = (s: number) => (s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`);
  const btn = "pe-soin flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-ink transition hover:bg-white/10 disabled:opacity-40";
  return (
    <div data-tuto="fiche" className="pe-pop mx-auto mt-4 grid max-w-5xl gap-4 rounded-3xl border border-white/10 bg-card/80 p-4 sm:p-5 md:grid-cols-[auto_1fr]">
      <div className="flex items-center gap-4 md:flex-col md:items-center">
        <div className="relative h-24 w-24 shrink-0 md:h-28 md:w-28">
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${coul}55, transparent 68%)` }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={srcCreature(c.e, c.s)} alt={c.nom} className="relative h-full w-full object-contain" />
        </div>
        <div className="md:text-center">
          <p className="font-display text-xl font-bold text-ink">{c.nom}</p>
          <p className="text-xs font-semibold" style={{ color: coul }}>{NOMS_RARETE[c.rarete]} · {STADES[c.s - 1]}</p>
          <p className="mt-1 text-xs text-ink-soft">Niveau {c.n} / {cat.niveauMax}</p>
          {c.xpMax > 0 && <Barre v={c.xp} max={c.xpMax} couleur="#c79bff" fine />}
          <p className="mt-1 text-[11px] text-ink-soft/70">≈ {c.prod} Poussière / heure si heureuse</p>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            <Jauge nom="Satiété" v={c.sat} couleur="#ffb27a" icone={ICONE_OBJET.biscuit} />
            <Jauge nom="Joie" v={c.joie} couleur="#ff8fd0" icone="/peche/objets/jouet-comete.webp" />
            <Jauge nom="Éclat" v={c.ecl} couleur="#9fd8ff" icone="/peche/objets/brosse.webp" />
          </div>
          <button type="button" onClick={fermer} className="rounded-full px-2 text-lg text-ink-soft hover:text-ink" aria-label="Fermer">×</button>
        </div>
        <div className="flex flex-wrap gap-2" data-tuto="soins">
          <button type="button" className={btn} disabled={occupe || cd(c.cd.caresser) > 0} onClick={() => agir("caresser")}>
            <span className="text-xl" aria-hidden>💜</span>{cd(c.cd.caresser) > 0 ? attente(cd(c.cd.caresser)) : "Caresser"}
          </button>
          <button type="button" className={btn} disabled={occupe || !(objets.biscuit > 0) || c.sat >= 98} onClick={() => agir("nourrir", { objet: "biscuit" })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET.biscuit} alt="" className="h-7 w-7 object-contain" />Biscuit × {objets.biscuit || 0}
          </button>
          <button type="button" className={btn} disabled={occupe || !(objets.festin > 0)} onClick={() => agir("nourrir", { objet: "festin" })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET.festin} alt="" className="h-7 w-7 object-contain" />Festin × {objets.festin || 0}
          </button>
          <button type="button" className={btn} disabled={occupe || cd(c.cd.jouer) > 0} onClick={() => agir("jouer")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/objets/jouet-comete.webp" alt="" className="h-7 w-7 object-contain" />{cd(c.cd.jouer) > 0 ? attente(cd(c.cd.jouer)) : "Jouer"}
          </button>
          <button type="button" className={btn} disabled={occupe || cd(c.cd.brosser) > 0} onClick={() => agir("brosser")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/objets/brosse.webp" alt="" className="h-7 w-7 object-contain" />{cd(c.cd.brosser) > 0 ? attente(cd(c.cd.brosser)) : "Brosser"}
          </button>
          <button type="button" data-tuto="elixir" className={btn} disabled={occupe || !(objets.elixir > 0) || c.n >= cat.niveauMax} onClick={() => agir("elixir")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET.elixir} alt="" className="h-7 w-7 object-contain" />Élixir × {objets.elixir || 0}
          </button>
          <span className="flex-1" />
          {relacher ? (
            <span className="flex items-center gap-2 text-xs text-ink-soft">
              La relâcher ?
              <button type="button" className="rounded-full bg-[#ff9fb5]/20 px-3 py-1.5 text-[#ffc2d0] hover:bg-[#ff9fb5]/30" onClick={() => agir("relacher")}>Oui</button>
              <button type="button" className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/20" onClick={() => setRelacher(false)}>Non</button>
            </span>
          ) : (
            <button type="button" className="self-end text-xs text-ink-soft/60 underline hover:text-ink-soft" onClick={() => setRelacher(true)}>Relâcher</button>
          )}
        </div>
      </div>
    </div>
  );
}

function Jauge({ nom, v, couleur, icone }: { nom: string; v: number; couleur: string; icone: string }) {
  return (
    <div className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icone} alt="" className="h-7 w-7 object-contain" />
      <div className="flex-1">
        <div className="flex justify-between text-[11px] text-ink-soft"><span>{nom}</span><span>{v}</span></div>
        <Barre v={v} max={100} couleur={couleur} />
      </div>
    </div>
  );
}
export function Barre({ v, max, couleur, fine }: { v: number; max: number; couleur: string; fine?: boolean }) {
  return (
    <div className={`${fine ? "h-1.5" : "h-2.5"} w-full overflow-hidden rounded-full bg-white/10`}>
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, (v / max) * 100))}%`, background: `linear-gradient(90deg, ${couleur}aa, ${couleur})`, boxShadow: `0 0 8px ${couleur}88` }} />
    </div>
  );
}

// ── Déplacements ──
// Nage pilotée : la créature accélère et freine en douceur, décrit des courbes (elle ne
// peut pas tourner sur place), avance et recule en profondeur (plus petite et brumeuse
// au loin), s'incline dans le sens de la nage et fait de vrais demi-tours.

function cible(e: string): [number, number, number] {
  if (MODES[e] === "crabe") {
    const x = 0.24 + Math.random() * 0.52;
    const y = hautIlot(x) + 0.06 + Math.random() * 0.12;
    return [x * W, y * H, 1];
  }
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
    const x = BULLE.cx + Math.cos(a) * BULLE.rx * r, y = BULLE.cy + Math.sin(a) * BULLE.ry * r;
    if (y < 610 && y > 150) return [x, y, 0.15 + Math.random() * 0.85];
  }
  return [768, 400, 0.6];
}

function bouger(a: Agent, dt: number, t: number) {
  const mode = MODES[a.e];
  const crabe = mode === "crabe";
  const vMax = (crabe ? 60 : 42 + 46 / a.s) * (a.bonheur > t ? 1.5 : 1);
  let vise = 0;
  if (a.attente > 0) {
    a.attente -= dt;
    // sur place : elle flotte doucement au lieu de s'arrêter net
    a.vx += (Math.sin(t * 0.6 + a.ph) * 6 - a.vx) * Math.min(1, dt * 1.5);
    a.vy += (Math.cos(t * 0.5 + a.ph) * 4 - a.vy) * Math.min(1, dt * 1.5);
    if (a.attente <= 0) { const [x, y, z] = cible(a.e); a.tx = x; a.ty = y; a.tz = z; }
  } else {
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy) || 1;
    if (d < 16) a.attente = crabe ? 0.8 + Math.random() * 2.5 : 1.2 + Math.random() * 3.5;
    let v = vMax * Math.min(1, d / 150);
    // la méduse et la pieuvre avancent par poussées, au rythme de leur ombrelle
    if (mode === "meduse") v *= 0.3 + 1.15 * Math.max(0, Math.sin(t * 1.8 * a.force + a.ph));
    // le crabe trottine par petits pas
    if (crabe) v *= 0.55 + 0.45 * Math.abs(Math.sin(t * 7 + a.ph));
    // petite ondulation de trajectoire
    const ox = (-dy / d) * Math.sin(t * 0.8 + a.ph) * 0.25, oy = (dx / d) * Math.sin(t * 0.8 + a.ph) * 0.25;
    const vx = (dx / d + ox) * v, vy = (dy / d + oy) * v * (crabe ? 0.5 : 0.85);
    const acc = (crabe ? 140 : mode === "queue" ? 70 : 45) * dt;
    const ax = vx - a.vx, ay = vy - a.vy, am = Math.hypot(ax, ay);
    const f = am > acc ? acc / am : 1;
    a.vx += ax * f; a.vy += ay * f;
    vise = Math.sign(dx);
  }
  // pendant un demi-tour, elle ralentit
  if (a.tourneP >= 0) { a.vx *= 1 - Math.min(0.9, dt * 2.2); }
  a.x += a.vx * dt; a.y += a.vy * dt;
  a.z += (a.tz - a.z) * Math.min(1, dt * 0.35);
  const vit = Math.hypot(a.vx, a.vy);
  a.force = crabe ? 1 : 0.65 + Math.min(1.3, vit / Math.max(1, vMax)) * 0.9;

  // demi-tour (espèces de profil) : la créature s'aplatit, passe de profil, puis repart de l'autre côté
  if (!DE_FACE.has(a.e)) {
    const voulu = a.vx > 14 ? 1 : a.vx < -14 ? -1 : vise && Math.abs(a.vx) > 4 ? vise : a.face;
    if (voulu !== a.face && a.tourneP < 0) { a.tourneP = 0; a.faceCible = voulu; }
  }
  if (a.tourneP >= 0) {
    a.tourneP += dt / 0.7;
    if (a.tourneP >= 0.5 && a.face !== a.faceCible) a.face = a.faceCible;
    if (a.tourneP >= 1) a.tourneP = -1;
  }
  const p = a.tourneP >= 0 ? a.tourneP : 1;
  const ease = 0.5 - 0.5 * Math.cos(p * Math.PI); // 0 → 1 en douceur
  a.echX = a.tourneP >= 0 ? Math.max(0.07, Math.abs(Math.cos(ease * Math.PI))) : 1;
  a.sombre = a.tourneP >= 0 ? Math.sin(ease * Math.PI) * 0.3 : 0;

  // inclinaison dans le sens de la nage
  const s = Math.max(30, vit);
  let incl = 0;
  if (crabe) incl = 0;
  else if (DE_FACE.has(a.e) || mode === "vertical") incl = (a.vx / s) * 0.14;
  else incl = (-a.vy / s) * 0.34 * (a.face < 0 ? 1 : -1);
  a.incl += (incl - a.incl) * Math.min(1, dt * 2.5);

  // taille selon la profondeur (le crabe : selon sa place sur l'îlot)
  a.ech = crabe ? 0.85 + (a.y / H - 0.72) * 1.1 : 0.78 + 0.36 * a.z;
}

"use client";

// Le Nébularium : la bulle de verre posée sur l'îlot, où flottent les créatures pêchées.
// On les caresse, on les nourrit, on joue avec, on les brosse ; heureuses, elles produisent
// de la Poussière d'étoile. Mode « Décorer » : on pose et déplace les décorations sur l'îlot.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { appel, COULEUR_RARETE, ICONE_OBJET, nombre, NOMS_RARETE, petit, POUSSIERE, signaler, type Catalogue, type Creature, type Etat, type Placement } from "./api";
import { DispositionScene } from "./Cadre";
import { Elements, NomCreature } from "./NomCreature";
import { avantDeco, effetsDeco } from "./effetsDecos";
import { dessinerCiel, fondProfond } from "./ciel";
import { Icone } from "./Ornements";
import { musique } from "./musique";
import type { Jeu } from "./PecheEtoiles";
import {
  ajuster, VUE, AVEC_DODO, DE_FACE, modeDe, dessinerParticules, dessinerVivante, gerbe, H, hautIlot, img, MODES, pointScene, pret, srcCreature, srcDeco, tailleCreature, tailleDeco, W, type Particule,
} from "./moteur";

type Agent = {
  id: number; e: string; s: number; rarete: string; x: number; y: number; z: number; tx: number; ty: number; tz: number; vx: number; vy: number;
  face: number; faceCible: number; tourneP: number; incl: number; ph: number; w: number; h: number; attente: number; dodo: number; cligne: number; saut: number; bonheur: number;
  ech: number; echX: number; sombre: number; force: number; anim: number;
};
type Effet = { type: "objet" | "jouet" | "brosse" | "texte"; id?: number; src?: string; texte?: string; couleur?: string; x?: number; y?: number; t0: number; duree: number; petit?: boolean };

const STADES = ["Bébé", "Jeune", "Adulte"];
const FILTRES_DECO = [["tout", "Tout"], ["pouvoir", "À pouvoir"], ["sol", "Au sol"], ["air", "Flottantes"], ["posees", "Posées"], ["rangees", "Rangées"]] as const;
const COEUR_IMG = "/peche/objets/coeur.webp";
const BULLE_IMG = "/peche/objets/bulle.webp";
const COFFRE_IMG = "/peche/objets/coffre.webp";

/** Quelques cœurs qui « pop » autour d'un point : tailles variées, montée douce. */
function popCoeurs(ps: Particule[], x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    ps.push({ x: x + (Math.random() - 0.5) * 70, y: y - Math.random() * 20, vx: (Math.random() - 0.5) * 50, vy: -55 - Math.random() * 45, vie: 0.9 + Math.random() * 0.5, age: -i * 0.06, taille: 18 + Math.random() * 20, couleur: "", forme: "image", src: COEUR_IMG, ondule: 1 + Math.random() * 2 });
  }
}
/** De petites bulles qui s'élèvent en ondulant. */
function popBulles(ps: Particule[], x: number, y: number, n: number, dispersion = 60) {
  for (let i = 0; i < n; i++) {
    ps.push({ x: x + (Math.random() - 0.5) * dispersion, y: y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 14, vy: -30 - Math.random() * 40, vie: 1.4 + Math.random() * 1.2, age: -Math.random() * 0.3, taille: 10 + Math.random() * 18, couleur: "", forme: "image", src: BULLE_IMG, ondule: 2 + Math.random() * 3, alphaMax: 0.85 });
  }
}
// Zone de nage : l'intérieur de la bulle, au-dessus de l'îlot
const BULLE = { x0: 190, x1: 1346, y0: 170, y1: 600 };

export default function Nebularium({ etat, cat, majEtat, toast, aller, taper, taperCoeur, actif }: Jeu & { actif: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const agents = useRef(new Map<number, Agent>());
  const ps = useRef<Particule[]>([]);
  const effets = useRef<Effet[]>([]);
  const [choisie, setChoisie] = useState<number | null>(null);
  const [decorer, setDecorer] = useState(false);
  const [themes, setThemes] = useState(false);
  // le menu du jeu sait si l'atelier « Aménager » est ouvert (pour allumer son bouton)
  useEffect(() => { signaler("amenager-etat", { ouvert: decorer || themes }); }, [decorer, themes]);
  const [decoChoisie, setDecoChoisie] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  // filtre des décorations en mode Décorer
  const [filtre, setFiltre] = useState<(typeof FILTRES_DECO)[number][0]>("tout");
  const garderDeco = (k: string) => {
    const air = cat.decosAir?.includes(k);
    const pouvoir = !!cat.boosts?.[k];
    const posee = etat.decos.placees.some((p) => p.cle === k);
    return filtre === "tout" || (filtre === "pouvoir" && pouvoir) || (filtre === "sol" && !air) || (filtre === "air" && air) || (filtre === "posees" && posee) || (filtre === "rangees" && !posee);
  };
  // la rangée des créatures peut se replier pour laisser voir tout le Nébularium
  const [replie, setReplie] = useState(false);
  useEffect(() => { try { setReplie(localStorage.getItem("pe-replie") === "1"); } catch { /* rien */ } }, []);
  const replier = (r: boolean) => { setReplie(r); try { localStorage.setItem("pe-replie", r ? "1" : "0"); } catch { /* rien */ } };

  const places = useRef<Placement[]>(etat.decos.placees);
  const glisse = useRef<{ cle: string; dx: number; dy: number; bouge: boolean } | null>(null);
  const guide = useRef<HTMLDivElement>(null);
  const outilsDeco = useRef<HTMLDivElement>(null);
  const coeurGuide = useRef<HTMLDivElement>(null);
  const battement = useRef(0);
  const fusionPrete = useRef(false);
  fusionPrete.current = Object.values(etat.creatures.reduce<Record<string, number>>((g, c) => { if (c.s < 3 && c.n >= (etat.fusionNiv ?? 1)) g[`${c.e}:${c.s}`] = (g[`${c.e}:${c.s}`] || 0) + 1; return g; }, {})).some((n) => n >= 3);
  // machines : le Cœur bat tout seul (Pulsar), les créatures scintillent en récoltant (Récolteur)
  const machines = useRef({ pulsar: 0, recolteur: 0, parTap: 0, prochain: 0 });
  machines.current.pulsar = etat.auto?.machines.pulsar?.n || 0;
  machines.current.recolteur = etat.auto?.machines.recolteur?.n || 0;
  machines.current.parTap = etat.coeur.parTap;
  const montrer = useRef<Record<string, number>>({});
  // union en cours et œufs de la couveuse (temps recalés à chaque nouvel état)
  const nid = useRef({ union: etat.union || null, couvee: etat.couvee || [], recu: Date.now() });
  useEffect(() => {
    nid.current = { union: etat.union || null, couvee: etat.couvee || [], recu: Date.now() };
    oeufsCourants = etat.couvee || []; oeufsRecu = Date.now();
  }, [etat.union, etat.couvee]);
  const naissance = useRef<{ id: number; x: number; y: number } | null>(null);
  const tutoFini = useRef(etat.tuto.fini);
  tutoFini.current = etat.tuto.fini;
  const boosts = useRef({ etat: {} as Record<string, { fin: number; pret: number }>, recu: Date.now() });
  useEffect(() => { boosts.current = { etat: etat.boosts || {}, recu: Date.now() }; }, [etat.boosts]);
  const actifRef = useRef(actif);
  actifRef.current = actif;
  const vue = useRef({ choisie: null as number | null, decorer: false, decoChoisie: null as string | null, theme: etat.theme });
  vue.current = { choisie, decorer, decoChoisie, theme: etat.theme };

  useEffect(() => { if (!glisse.current) places.current = etat.decos.placees; }, [etat.decos.placees]);


  // Agents : un par créature, créés à leur arrivée, adaptés après une fusion
  useEffect(() => {
    const m = agents.current;
    const ids = new Set(etat.creatures.map((c) => c.id));
    for (const id of [...m.keys()]) if (!ids.has(id)) { m.delete(id); destinations.delete(id); }
    for (const c of etat.creatures) {
      const [w, h] = tailleCreature(c.e, c.s, c.rarete);
      const a = m.get(c.id);
      if (a) { if (a.s !== c.s) { a.s = c.s; a.w = w; a.h = h; } continue; }
      const p: [number, number, number] = naissance.current?.id === c.id ? [naissance.current.x, naissance.current.y, 0.9] : cible(c.e, c.s, undefined, c.id);
      const face = DE_FACE.has(c.e) ? -1 : Math.random() < 0.5 ? -1 : 1;
      m.set(c.id, { id: c.id, e: c.e, s: c.s, rarete: c.rarete, x: p[0], y: p[1], z: p[2], tx: p[0], ty: p[1], tz: p[2], vx: 0, vy: 0, face, faceCible: face, tourneP: -1, incl: 0, ph: Math.random() * 10, w, h, attente: Math.random() * 2, dodo: 0, cligne: 2 + Math.random() * 4, saut: 0, bonheur: 0, ech: 1, echX: 1, sombre: 0, force: 1, anim: Math.random() * 20 });
    }
  }, [etat.creatures]);

  // yeux fermés préchargés : ils doivent s'afficher dès le premier câlin
  useEffect(() => { for (const c of etat.creatures) if (AVEC_DODO.has(c.e)) img(srcCreature(c.e, c.s, true)); img(COEUR_IMG); img(BULLE_IMG); img(COFFRE_IMG); img("/peche/objets/coeur-nebularium.webp"); }, [etat.creatures]);

  // ── Coffre surprise : le serveur dit dans combien de temps il apparaît ; un seul à la fois ──
  const coffre = useRef<{ des: number; x: number; y: number; ouvre: number; ouvert: boolean; arrivee: number; pose: number; dx: number; dy: number; vx?: number; vy?: number } | null>(null);
  const coffreOuvre = useRef(false);
  useEffect(() => {
    if (!etat.coffre) return;
    const des = Date.now() + etat.coffre.dans * 1000;
    const k = coffre.current;
    if (k && !k.ouvert && Math.abs(k.des - des) < 5000) return; // c'est le même coffre : il reste à sa place
    const autel = etat.decos.placees.find((p) => p.cle === "autel-fusion");
    let x = 0.5;
    for (let i = 0; i < 12; i++) {
      x = Math.random() < 0.5 ? 0.24 + Math.random() * 0.17 : 0.59 + Math.random() * 0.17;
      if (!autel || Math.abs(autel.x - x) > 0.12) break;
    }
    // il arrive en dérivant depuis un côté ou depuis le haut de la bulle
    const cote = Math.random();
    const [dx, dy] = cote < 0.35 ? [-90, H * (0.15 + Math.random() * 0.3)] : cote < 0.7 ? [W + 90, H * (0.15 + Math.random() * 0.3)] : [W * (0.2 + Math.random() * 0.6), -110];
    coffre.current = { des, x, y: hautIlot(x) + 0.07 + Math.random() * 0.05, ouvre: 0, ouvert: false, arrivee: 0, pose: 0, dx, dy };
  }, [etat.coffre, etat.decos.placees]);
  const coffreVisible = () => { const k = coffre.current; return !!k && !k.ouvert && etat.tuto.fini && Date.now() >= k.des; };
  const coffreVisibleRef = useRef(coffreVisible);
  coffreVisibleRef.current = coffreVisible;

  const ouvrirCoffre = async () => {
    const k = coffre.current;
    if (!k || coffreOuvre.current) return;
    coffreOuvre.current = true;
    const t = performance.now() / 1000;
    k.ouvre = t;
    musique.tinte();
    const x = k.vx ?? k.x * W, y = k.vy ?? k.y * H;
    gerbe(ps.current, x, y - 40, 26, ["#ffd36b", "#ffffff", "#f3c8ff"], { vitesse: 240, taille: 7, haut: 120 });
    popBulles(ps.current, x, y - 40, 5, 90);
    try {
      const n = await appel("coffre");
      majEtat(n);
      const r = n.resultat || {};
      effets.current.push({ type: "texte", texte: `+${nombre(Number(r.gain) || 0)}`, couleur: "#ffe7a3", x, y: y - 90, t0: t + 0.15, duree: 1.6 });
      if (r.objetNom) effets.current.push({ type: "texte", texte: `+${r.qte} ${r.objetNom}`, couleur: "#f3c8ff", x, y: y - 40, t0: t + 0.5, duree: 1.7, petit: true });
      toast(`Coffre ouvert : +${nombre(Number(r.gain) || 0)} Poussière d'étoile${r.objetNom ? ` et ${r.qte} ${r.objetNom}` : ""} !`, "ok");
      signaler("coffre");
    } catch (e) {
      toast((e as Error).message, "erreur");
    }
    k.ouvert = true;
    coffreOuvre.current = false;
  };

  // menu « Aménager » du bas de l'écran : décorer ou changer de thème
  useEffect(() => {
    const f = (ev: Event) => {
      const d = (ev as CustomEvent).detail;
      if (d?.type !== "amenager") return;
      setChoisie(null);
      if (d.quoi === "decorer") { setThemes(false); setDecorer(true); signaler("decorer"); }
      if (d.quoi === "themes") { setDecorer(false); setThemes(true); }
      if (d.quoi === "fin") { setDecorer(false); setThemes(false); setDecoChoisie(null); }
    };
    window.addEventListener("pe-evenement", f);
    return () => window.removeEventListener("pe-evenement", f);
  }, []);
  // « Voir » depuis la collection : la créature est choisie et sa fiche s'ouvre
  useEffect(() => {
    const f = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d?.type === "voir-creature") { setChoisie(Number(d.id)); setDecorer(false); setThemes(false); } };
    window.addEventListener("pe-evenement", f);
    return () => window.removeEventListener("pe-evenement", f);
  }, []);
  const creature = etat.creatures.find((c) => c.id === choisie) || null;

  // ── Boucle de dessin ──
  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c || !cv.current) return;
    let raf = 0;
    let prec = performance.now() / 1000;
    const ambiance: Particule[] = [];
    const boucle = () => {
      raf = requestAnimationFrame(boucle);
      if (document.hidden || !actifRef.current) { prec = performance.now() / 1000; return; }
      const t = performance.now() / 1000;
      const dt = Math.min(0.05, t - prec);
      prec = t;
      if (!cv.current) return; // scène démontée entre deux images
      const k = ajuster(cv.current);
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, W, H);
      const v = vue.current;
      const fond = img(`/peche/themes/${v.theme}.webp`);
      if (pret(fond)) c.drawImage(fondProfond(fond, v.theme), 0, 0, W, H);
      else { c.fillStyle = "#1a0d38"; c.fillRect(0, 0, W, H); }
      dessinerCiel(c, t);

      // lumière qui respire
      const g = c.createRadialGradient(768, 420, 40, 768, 420, 620);
      g.addColorStop(0, `rgba(255,200,255,${0.07 + Math.sin(t * 0.5) * 0.02})`);
      g.addColorStop(1, "rgba(255,200,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // particules qui flottent dans la bulle
      if (Math.random() < dt * 3) ambiance.push({ x: 260 + Math.random() * 1016, y: 650 + Math.random() * 100, vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 22, vie: 6 + Math.random() * 4, age: 0, taille: 1.6 + Math.random() * 2.6, couleur: ["#ffe9b0", "#f3c8ff", "#c8e6ff"][Math.floor(Math.random() * 3)], forme: Math.random() < 0.7 ? "rond" : "etoile" });
      // de temps en temps, quelques petites bulles montent de l'îlot, discrètes
      if (Math.random() < dt * 0.35) { const bx = 300 + Math.random() * 936; popBulles(ambiance, bx, 700 + Math.random() * 60, 1 + Math.floor(Math.random() * 3), 40); for (const b of ambiance.slice(-3)) if (b.forme === "image") { b.vie = 4 + Math.random() * 3; b.vy = -40 - Math.random() * 30; b.alphaMax = 0.55; } }
      dessinerParticules(c, ambiance, dt);

      // coffre surprise posé sur l'îlot
      const kf = coffre.current;
      if (kf && !v.decorer && (coffreVisibleRef.current() || (kf.ouvre && t - kf.ouvre < 0.5))) {
        const ci = img(COFFRE_IMG);
        if (pret(ci)) {
          if (!kf.arrivee) { kf.arrivee = t; musique.scintillement(); }
          const ARR = 9;
          // toujours dans la partie visible de l'îlot (sur téléphone, les côtés de la scène sont recadrés)
          if (!kf.ouvre) {
            const xmin = Math.max(0.2, VUE.x0 / W + 0.08), xmax = Math.min(0.8, (VUE.x1 - VUE.marge) / W - 0.08);
            const nx = Math.min(Math.max(kf.x, xmin), Math.max(xmin, xmax));
            if (nx !== kf.x) { kf.x = nx; kf.y = hautIlot(nx) + 0.08; }
          }
          const ua = Math.min(1, (t - kf.arrivee) / ARR);
          const lx = kf.x * W, ly = kf.y * H;
          let x = lx, y = ly, rot = Math.sin(t * 1.7) * 0.03, alpha = 1;
          if (ua < 1) {
            // dérive dans l'espace : une courbe douce, un léger roulis, puis il se pose
            // départ doux, puis une longue approche qui ralentit : on sent qu'il flotte, sans pesanteur
            const e = 1 - Math.pow(1 - ua, 2.6) * (1 - 0.35 * ua);
            const cx = (kf.dx + lx) / 2, cy = Math.min(kf.dy, ly) - 140;
            x = (1 - e) * (1 - e) * kf.dx + 2 * (1 - e) * e * cx + e * e * lx + Math.sin(t * 0.9) * 22 * (1 - ua);
            y = (1 - e) * (1 - e) * kf.dy + 2 * (1 - e) * e * cy + e * e * ly + Math.sin(t * 1.3 + 1) * 10 * (1 - ua);
            rot = Math.sin(t * 0.8) * 0.22 * (1 - ua) + (1 - ua) * 0.15;
            alpha = Math.min(1, ua / 0.12);
            if (Math.random() < dt * 14) ps.current.push({ x: x + (Math.random() - 0.5) * 50, y: y - 40 + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 10, vy: -8, vie: 0.9, age: 0, taille: 3 + Math.random() * 3, couleur: Math.random() < 0.5 ? "#ffe7a3" : "#f3c8ff", forme: "etoile" });
          } else if (!kf.pose && !kf.ouvre) {
            kf.pose = t;
            musique.pose();
            gerbe(ps.current, lx, ly - 6, 10, ["#e8d6ff", "#f3c8ff", "#ffffff"], { vitesse: 90, taille: 5, haut: 25, vie: 0.7, forme: "rond" });
          }
          const rebond = kf.pose && t - kf.pose < 0.7 ? -Math.sin(((t - kf.pose) / 0.7) * Math.PI) * 6 : 0;
          const u = kf.ouvre ? (t - kf.ouvre) / 0.5 : 0;
          const ech = kf.ouvre ? 1 + u * 0.35 : 1;
          const cw = 118 * ech, ch = cw * (ci.naturalHeight / ci.naturalWidth);
          const flotte = kf.ouvre ? -u * 30 : ua < 1 ? 0 : Math.sin(t * 2.2) * 3 + rebond;
          const sol = Math.max(0, (ua - 0.55) / 0.45); // l'ombre apparaît quand il approche du sol
          c.save();
          c.globalAlpha = 0.3 * sol * (1 - u);
          c.fillStyle = "#1a0b33"; c.beginPath(); c.ellipse(lx, ly, cw * 0.42 * (0.5 + 0.5 * sol), cw * 0.09 * (0.5 + 0.5 * sol), 0, 0, Math.PI * 2); c.fill();
          c.globalCompositeOperation = "lighter";
          c.globalAlpha = (0.35 + Math.sin(t * 3) * 0.12) * alpha * (1 - u);
          const lg = c.createRadialGradient(x, y - ch * 0.5, 4, x, y - ch * 0.5, cw * 0.85);
          lg.addColorStop(0, "rgba(255,220,150,1)"); lg.addColorStop(1, "rgba(255,220,150,0)");
          c.fillStyle = lg; c.fillRect(x - cw, y - ch * 1.4, cw * 2, ch * 1.8);
          c.globalCompositeOperation = "source-over";
          c.globalAlpha = alpha * (1 - u);
          kf.vx = x; kf.vy = y + flotte; // position affichée (pour pouvoir le toucher pendant qu'il dérive)
          c.translate(x, y + flotte); c.rotate(rot);
          c.drawImage(ci, -cw / 2, -ch, cw, ch);
          c.restore();
          if (ua >= 1 && !kf.ouvre && Math.random() < dt * 2.5) ps.current.push({ x: x + (Math.random() - 0.5) * cw * 0.8, y: y - ch * (0.3 + Math.random() * 0.7), vx: 0, vy: -18, vie: 1, age: 0, taille: 4 + Math.random() * 3, couleur: "#ffe7a3", forme: "etoile" });
        }
      }

      // décorations et crabes, triés par profondeur
      const items: { y: number; dessin: () => void }[] = [];
      for (const p of places.current) {
        const di = img(srcDeco(p.cle));
        if (!pret(di)) continue;
        const [dw, dh] = tailleDeco(p.cle, p.y);
        // décoration qui flotte dans la bulle (au-dessus de l'îlot) : pas d'ombre au sol, elle se balance doucement
        const air = p.y < hautIlot(p.x) + 0.005;
        const x = p.x * W, y = p.y * H + (air ? Math.sin(t * 1.3 + p.x * 9) * 5 : 0);
        const bo = boosts.current.etat[p.cle];
        const ecoule = (Date.now() - boosts.current.recu) / 1000;
        const fin = bo ? bo.fin - ecoule : 0, recharge = bo ? bo.pret - ecoule : 0;
        items.push({
          // les objets en l'air se rangent à mi-profondeur : les créatures passent devant ou derrière
          y: air ? (hautIlot(p.x) + 0.1) * H : y,
          dessin: () => {
            if (!air) {
              c.save();
              c.globalAlpha = 0.35;
              c.fillStyle = "#1a0b33";
              c.beginPath(); c.ellipse(x, y - 4, dw * 0.38, dh * 0.07, 0, 0, Math.PI * 2); c.fill();
              c.restore();
            }
            // pouvoir actif : halo doré qui respire
            if (bo && fin > 0 && !v.decorer) {
              c.save(); c.globalCompositeOperation = "lighter";
              const lg = c.createRadialGradient(x, y - dh * 0.5, 4, x, y - dh * 0.5, Math.max(dw, dh) * 0.8);
              lg.addColorStop(0, `rgba(255,220,140,${0.45 + Math.sin(t * 3) * 0.15})`); lg.addColorStop(1, "rgba(255,220,140,0)");
              c.fillStyle = lg; c.fillRect(x - dw * 1.2, y - dh * 1.5, dw * 2.4, dh * 2);
              c.restore();
              if (Math.random() < dt * 4) ps.current.push({ x: x + (Math.random() - 0.5) * dw * 0.8, y: y - dh * Math.random(), vx: 0, vy: -25, vie: 1.1, age: 0, taille: 4, couleur: "#ffe7a3", forme: "etoile" });
            }
            c.save();
            c.translate(x, y);
            if (p.r) { c.translate(0, -dh / 2); c.rotate((p.r * Math.PI) / 180); c.translate(0, dh / 2); }
            if (p.f) c.scale(-1, 1);
            if (!air && p.cle === "mini-saturne") c.translate(0, Math.sin(t * 1.5) * 4);
            c.save();
            avantDeco(c, p.cle, dh, t, p.x * 13);
            c.drawImage(di, -dw / 2, -dh, dw, dh);
            c.restore();
            effetsDeco(c, p.cle, di, dw, dh, t, p.x * 13, !!p.f);
            if (p.cle === "couveuse-etoile" && !v.decorer) dessinerOeufs(c, di, dw, dh, t);
            c.restore();
            // pastilles : union en cours (♥ + minuteur) ou évolution possible sur l'autel ; œufs dans la couveuse
            const ecoule2 = (Date.now() - nid.current.recu) / 1000;
            let pastille = "";
            if (p.cle === "autel-fusion" && nid.current.union) pastille = `♥ ${mmss(Math.max(0, nid.current.union.dans - ecoule2))}`;
            
            if (p.cle === "couveuse-etoile" && nid.current.couvee.length) {
              const restes = nid.current.couvee.map((o) => o.dans - ecoule2);
              pastille = restes.some((r) => r <= 0) ? "Prêt à éclore !" : mmss(Math.min(...restes));
            }
            if (pastille && !v.decorer) {
              c.save();
              c.font = "600 22px system-ui, sans-serif"; c.textAlign = "center";
              const lw = c.measureText(pastille).width + 26;
              const ly = y - dh - 14 + Math.sin(t * 2) * 3;
              c.fillStyle = "rgba(20,11,44,.78)";
              c.beginPath(); c.roundRect(x - lw / 2, ly - 23, lw, 32, 16); c.fill();
              c.fillStyle = pastille.startsWith("♥") ? "#ffb3dd" : "#ffe7a3"; c.fillText(pastille, x, ly);
              c.restore();
            }
            // pastille du pouvoir : minuteur quand il agit, recharge ensuite, petite étoile quand il est prêt
            // en recharge, le temps restant ne s'affiche que quelques secondes (fin du pouvoir, ou quand on la touche)
            const montrerRecharge = recharge > 0 && (fin > -4 || (montrer.current[p.cle] || 0) > Date.now());
            if (bo && !v.decorer && (fin > 0 || recharge <= 0 || montrerRecharge)) {
              const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
              const txt = fin > 0 ? mmss(fin) : recharge > 0 ? `${Math.ceil(recharge / 60)} min` : "✦";
              const by = y - dh - 14 + (recharge <= 0 ? Math.sin(t * 3) * 3 : 0);
              c.save();
              c.font = `600 ${txt === "✦" ? 24 : 20}px system-ui, sans-serif`; c.textAlign = "center";
              const lw = Math.max(34, c.measureText(txt).width + 18);
              c.fillStyle = fin > 0 ? "rgba(255,211,107,.92)" : recharge > 0 ? "rgba(20,11,44,.7)" : "rgba(60,30,110,.85)";
              c.beginPath(); c.roundRect(x - lw / 2, by - 22, lw, 30, 15); c.fill();
              if (recharge <= 0) { c.strokeStyle = `rgba(255,231,163,${0.6 + Math.sin(t * 3) * 0.3})`; c.lineWidth = 2; c.stroke(); }
              c.fillStyle = fin > 0 ? "#3b1a6e" : recharge > 0 ? "rgba(233,216,255,.75)" : "#ffe7a3";
              c.fillText(txt, x, by);
              c.restore();
            }
            if (v.decorer) {
              c.save();
              c.strokeStyle = v.decoChoisie === p.cle ? "#ffe7a3" : "rgba(255,255,255,.35)";
              c.setLineDash([10, 8]); c.lineWidth = 3;
              c.strokeRect(x - dw / 2, y - dh, dw, dh);
              c.restore();
            }
            // effets des décorations magiques
            if (p.cle === "boite-musique" && Math.random() < dt * 0.9) ps.current.push({ x: x + (Math.random() - 0.5) * 30, y: y - dh * 0.75, vx: (Math.random() - 0.5) * 20, vy: -35, vie: 2.4, age: 0, taille: 8, couleur: "#f3c8ff", forme: "note" });
          },
        });
      }

      const actifs = [...agents.current.values()];
      for (const a of actifs) {
        // la créature dont la fiche est ouverte ralentit ; pendant le tutoriel tout le monde nage calmement
        bouger(a, dt, t, (v.choisie === a.id ? 0.35 : 1) * (tutoFini.current ? 1 : 0.4));
        const dessin = () => dessinerAgent(c, a, t, v.choisie === a.id, v.decorer, k);
        // chaque créature se range selon sa profondeur dans la bulle : devant ou derrière les décorations
        items.push({ y: MODES[a.e] === "crabe" ? a.y + (a.h * a.ech) / 2 : (hautIlot(a.x / W) + 0.03 + a.z * 0.17) * H + 1, dessin });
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
      const un = nid.current.union;
      if (un && Math.random() < dt * 1.2) for (const id of [un.a, un.b]) { const a = agents.current.get(id); if (a) popCoeurs(ps.current, a.x, a.y - a.h * a.ech * 0.4, 1); }
      const mc = machines.current;
      if (mc.pulsar && !v.decorer && t > mc.prochain) {
        // un battement tout seul toutes les 2 s, avec un petit gain discret
        mc.prochain = t + 2;
        battement.current = t;
        effets.current.push({ type: "texte", texte: `+${petit(mc.parTap * mc.pulsar * 2)}`, couleur: "#f3d9ff", x: COEUR.x + (Math.random() - 0.5) * 120, y: COEUR.y - COEUR.r * 1.05, t0: t, duree: 1.1, petit: true });
        if (Math.random() < 0.5) popBulles(ps.current, COEUR.x, COEUR.y, 1, COEUR.r);
      }
      if (mc.recolteur && !v.decorer && Math.random() < dt * 0.8) {
        const liste = [...agents.current.values()];
        const a = liste[Math.floor(Math.random() * liste.length)];
        if (a) gerbe(ps.current, a.x, a.y - a.h * 0.3, 3, ["#ffd36b", "#fff3c4"], { vitesse: 50, taille: 4, haut: 70, vie: 0.9 });
      }
      if (!v.decorer) items.push({ y: (hautIlot(0.5) + 0.03 + 0.45 * 0.17) * H, dessin: () => dessinerCoeur(c, t, battement.current) });
      items.sort((p, q) => p.y - q.y).forEach((i) => i.dessin());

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
          c.textAlign = "center";
          const x = a ? a.x : f.x || 768, y = (a ? a.y - a.h * 0.6 : f.y || 400) - u * (f.petit ? 60 : 70);
          if (f.petit) {
            // discret mais lisible : plus petit, demi-gras, une ombre douce au lieu du contour
            c.font = "600 25px system-ui, sans-serif";
            c.shadowColor = "rgba(30,10,60,.75)"; c.shadowBlur = 8; c.shadowOffsetY = 1;
            c.fillStyle = f.couleur || "#ffe7a3"; c.fillText(f.texte || "", x, y);
          } else {
            // messages (niveau gagné, coffre…) : un peu plus grands que les gains, mais fins et sans contour
            c.font = "600 30px system-ui, sans-serif";
            c.shadowColor = "rgba(30,10,60,.8)"; c.shadowBlur = 10; c.shadowOffsetY = 1;
            c.fillStyle = f.couleur || "#ffe7a3"; c.fillText(f.texte || "", x, y);
          }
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

      // repère invisible sur la première créature : la main du tutoriel vient la tapoter
      if (coeurGuide.current) { coeurGuide.current.style.left = `${(COEUR.x / W) * 100}%`; coeurGuide.current.style.top = `${(COEUR.y / H) * 100}%`; }
      const premier = actifs[0];
      if (guide.current) {
        if (premier) { guide.current.style.left = `${(premier.x / W) * 100}%`; guide.current.style.top = `${(premier.y / H) * 100}%`; guide.current.style.display = "block"; }
        else guide.current.style.display = "none";
      }
      // outils de la décoration choisie (pivoter, retourner), juste sous elle ; cachés pendant qu'on la fait glisser
      const od = outilsDeco.current;
      if (od) {
        const p = v.decorer && v.decoChoisie && !glisse.current?.bouge ? places.current.find((q) => q.cle === v.decoChoisie) : null;
        if (p) { od.style.display = "flex"; od.style.left = `${p.x * 100}%`; od.style.top = `${Math.min(91, p.y * 100 + 1.5)}%`; }
        else od.style.display = "none";
      }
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
    const y = a.y + Math.sin(t * 0.8 + a.ph) * (crabe ? 1 : 4) * a.ech - saut * 18;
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
      x: a.x, y, w: a.w, h: a.h, mode: modeDe(a.e, a.s), t: a.anim, ph: a.ph, face: a.face, force: a.force * (a.bonheur > t ? 1.2 : 1),
      echelle: a.ech * (1 + Math.sin(t * 2 + a.ph) * 0.012) * (1 + saut * 0.05), echelleX: a.echX, etirement: 1 + a.sombre * 0.05 - saut * 0.03,
      incl: a.incl, brume: crabe ? 0 : (1 - a.z) * 0.26, sombre: a.sombre, k, alpha: attenue ? 0.45 : 1,
      tour: a.tourneP >= 0 ? (0.5 - 0.5 * Math.cos(a.tourneP * Math.PI)) * Math.PI : 0, sens: a.faceCible,
    });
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
    // une créature qui passe devant le Cœur (ou pendant le tutoriel) est prioritaire : c'est elle qu'on touche
    const devant = [...agents.current.values()].some((a) => (a.z > 0.45 || !tutoFini.current) && Math.abs(x - a.x) < a.w * a.ech * 0.45 && Math.abs(y - a.y) < a.h * a.ech * 0.45);
    // le Cœur du Nébularium : chaque tap le fait battre, rapporte de la Poussière et fait grandir le Nébularium
    if (!devant && Math.hypot(x - COEUR.x, y - COEUR.y) < COEUR.r * 1.05) {
      const g = taperCoeur();
      musique.coeur();
      const t = performance.now() / 1000;
      battement.current = t;
      gerbe(ps.current, COEUR.x, COEUR.y, 5, ["#ffb3dd", "#ffe7a3", "#ffffff"], { vitesse: 160, taille: 6, haut: 40 });
      if (Math.random() < 0.45) popCoeurs(ps.current, COEUR.x, COEUR.y - COEUR.r * 0.5, 1);
      if (Math.random() < 0.35) popBulles(ps.current, COEUR.x, COEUR.y, 1 + Math.floor(Math.random() * 2), COEUR.r * 1.4);
      effets.current.push({ type: "texte", texte: `+${petit(g)}`, couleur: "#ffe7a3", x: COEUR.x + (Math.random() - 0.5) * 110, y: COEUR.y - COEUR.r * 1.1, t0: t, duree: 0.9, petit: true });
      signaler("coeur");
      setChoisie(null);
      return;
    }
    const kc = coffre.current;
    if (kc && coffreVisible() && kc.arrivee && !kc.ouvre) {
      const cx = kc.vx ?? kc.x * W, cy = kc.vy ?? kc.y * H;
      if (Math.abs(x - cx) < 85 && y > cy - 120 && y < cy + 25) { ouvrirCoffre(); return; }
    }
    const liste = [...agents.current.values()].sort((p, q) => q.z - p.z);
    for (const a of liste) {
      if (Math.abs(x - a.x) < a.w * a.ech * 0.45 && Math.abs(y - a.y) < a.h * a.ech * 0.45) {
        setChoisie(a.id);
        signaler("choisie", { id: a.id });
        a.attente = Math.max(a.attente, 1.6); a.vx *= 0.3; a.vy *= 0.3;
        // un câlin : de la Poussière tout de suite, des cœurs, et elle ferme les yeux de bonheur
        const gain = taper(a.id);
        musique.bloup();
        const t = performance.now() / 1000;
        a.saut = t + 0.45; a.bonheur = t + 1.5;
        a.dodo = t + 0.9;
        popCoeurs(ps.current, a.x, a.y - a.h * a.ech * 0.35, 2 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.5) popBulles(ps.current, a.x, a.y, 1 + Math.floor(Math.random() * 2), a.w * 0.6);
        if (gain > 0) {
          effets.current.push({ type: "texte", texte: `+${petit(gain)}`, couleur: "#ffe7a3", x: a.x + (Math.random() - 0.5) * 50, y: a.y - a.h * a.ech * 0.62 - 18, t0: t, duree: 0.9, petit: true });
          signaler("calin");
        }
        return;
      }
    }
    // décorations à pouvoir : on les touche pour les activer
    for (const p of [...places.current].sort((p, q) => q.y - p.y)) {
      if (!cat.boosts?.[p.cle]) continue;
      const [dw, dh] = tailleDeco(p.cle, p.y);
      if (x > p.x * W - dw / 2 && x < p.x * W + dw / 2 && y > p.y * H - dh - 30 && y < p.y * H) { activerBoost(p.cle); return; }
    }
    // la couveuse : un œuf prêt éclot, sinon on va voir l'Union
    const cvP = places.current.find((q) => q.cle === "couveuse-etoile");
    if (cvP) {
      const [dw, dh] = tailleDeco("couveuse-etoile", cvP.y);
      if (x > cvP.x * W - dw / 2 && x < cvP.x * W + dw / 2 && y > cvP.y * H - dh - 30 && y < cvP.y * H) {
        const ecoule = (Date.now() - nid.current.recu) / 1000;
        const pret = nid.current.couvee.find((o) => o.dans - ecoule <= 0);
        if (pret) eclore(pret.id, cvP.x * W, cvP.y * H - dh * 0.45);
        else { musique.bloup(); aller("union"); }
        return;
      }
    }
    // l'autel posé sur l'îlot : on le touche pour aller fusionner
    const autel = places.current.find((p) => p.cle === "autel-fusion");
    if (autel) {
      const [dw, dh] = tailleDeco(autel.cle, autel.y);
      if (x > autel.x * W - dw / 2 && x < autel.x * W + dw / 2 && y > autel.y * H - dh && y < autel.y * H) { musique.bloup(); aller("union"); return; }
    }
    setChoisie(null);
  };
  const eclore = async (id: number, x: number, y: number) => {
    try {
      const n = await appel("eclore", { id });
      const r = n.resultat || {};
      naissance.current = { id: Number(r.id), x, y: y - 40 };
      musique.eclosion();
      gerbe(ps.current, x, y, 50, ["#ffe7a3", "#ffffff", "#f3c8ff", "#ffb3dd"], { vitesse: 320, taille: 9 });
      popCoeurs(ps.current, x, y - 30, 5);
      majEtat(n);
      signaler("eclosion", { e: r.e, nom: r.nom, rarete: r.rarete, nouvelle: !!r.nouvelle });
    } catch (e) { toast((e as Error).message, "erreur"); }
  };
  const activerBoost = async (cle: string) => {
    const bo = boosts.current.etat[cle];
    const ecoule = (Date.now() - boosts.current.recu) / 1000;
    const nom = cat.decos[cle]?.nom || "Elle";
    if (bo && bo.fin - ecoule > 0) { toast(`${nom} agit encore ${Math.ceil((bo.fin - ecoule) / 60)} min : ${cat.boosts?.[cle]?.texte}`, "ok"); return; }
    if (bo && bo.pret - ecoule > 0) { montrer.current[cle] = Date.now() + 4000; musique.bloup(); return; }
    try {
      const n = await appel("activer", { cle });
      majEtat(n);
      musique.tinte();
      const p = places.current.find((q) => q.cle === cle);
      if (p) { const [, dh] = tailleDeco(cle, p.y); gerbe(ps.current, p.x * W, p.y * H - dh * 0.5, 30, ["#ffd36b", "#ffffff", "#f3c8ff"], { vitesse: 220, taille: 7 }); }
      toast(`${nom} : ${cat.boosts?.[cle]?.texte}`, "ok");
      if (cle === "horloge-celeste") for (const a of agents.current.values()) { const t = performance.now() / 1000; a.bonheur = t + 2; popCoeurs(ps.current, a.x, a.y - a.h * 0.3, 2); }
    } catch (e) { toast((e as Error).message, "erreur"); }
  };
  const deplacer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = glisse.current;
    if (!g) return;
    const [x, y] = pointScene(ev.currentTarget, ev);
    const nx = Math.min(0.94, Math.max(0.06, (x + g.dx) / W));
    // certaines décorations peuvent flotter dans la bulle, les autres restent au sol
    const ny = Math.min(0.97, Math.max(cat.decosAir?.includes(g.cle) ? 0.24 : hautIlot(nx) + 0.02, (y + g.dy) / H));
    g.bouge = true;
    places.current = places.current.map((p) => (p.cle === g.cle ? { ...p, x: nx, y: ny } : p));
  };
  const lacher = async () => {
    const g = glisse.current;
    glisse.current = null;
    if (!g?.bouge) return;
    const p = places.current.find((q) => q.cle === g.cle);
    if (!p) return;
    try { majEtat(await appel("placer", { cle: p.cle, x: p.x, y: p.y, f: p.f, r: p.r })); signaler("deco"); } catch (e) { toast((e as Error).message, "erreur"); }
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
        a.saut = t + 0.6; a.bonheur = t + 2.5; a.dodo = Math.max(a.dodo, t + 1);
        popCoeurs(ps.current, a.x, a.y - a.h * 0.4, 4);
        popBulles(ps.current, a.x, a.y, 3, a.w * 0.7);
        if (action === "nourrir") { effets.current.push({ type: "objet", id: a.id, src: ICONE_OBJET[corps.objet === "festin" ? "festin" : "biscuit"], t0: t, duree: 1.1 }); a.dodo = t + 1.4; }
        if (action === "ameliorer" || action === "elixir") gerbe(ps.current, a.x, a.y, 40, ["#ffd36b", "#ffffff", "#c48bff"], { vitesse: 260, taille: 8 });
        for (const niv of n.resultat?.niveaux || []) effets.current.push({ type: "texte", id: a.id, texte: `Niveau ${niv} !`, couleur: "#ffe7a3", t0: t + 0.1, duree: 1.8 });
        if (action === "relacher") setChoisie(null);
      }
      if (action === "relacher") { setChoisie(null); toast(`${String(n.resultat?.nom || "Elle")} est retournée dans la mer de nébuleuses (+${n.resultat?.gain || 0} ✦)`, "ok"); }
    } catch (e) {
      toast((e as Error).message, "erreur");
    }
    setOccupe(false);
  }, [occupe, choisie, majEtat, toast]);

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
  // vendre : un premier toucher affiche le prix, un second confirme
  const [aVendre, setAVendre] = useState<string | null>(null);
  useEffect(() => { if (!aVendre) return; const k = setTimeout(() => setAVendre(null), 3500); return () => clearTimeout(k); }, [aVendre]);
  useEffect(() => setAVendre(null), [decoChoisie]);
  const vendreDeco = async (cle: string) => {
    if (aVendre !== cle) { setAVendre(cle); return; }
    setAVendre(null);
    try {
      const n = await appel("vendre-deco", { cle });
      majEtat(n); setDecoChoisie(null); musique.tinte();
      toast(`${String(n.resultat?.nom)} vendue : +${nombre(Number(n.resultat?.gain) || 0)} Poussière d'étoile`, "ok");
    } catch (e) { toast((e as Error).message, "erreur"); }
  };
  const rangerDeco = async (cle: string) => {
    try { majEtat(await appel("ranger", { cle })); setDecoChoisie(null); } catch (e) { toast((e as Error).message, "erreur"); }
  };


  const sceneNeb = (
    <>
      <canvas
        ref={cv}
        className={`absolute inset-0 h-full w-full touch-none ${decorer ? "cursor-move" : "cursor-pointer"}`}
        onPointerDown={toucher}
        onPointerMove={deplacer}
        onPointerUp={lacher}
        onPointerCancel={lacher}
        aria-label="Le Nébularium : touche tes créatures pour leur faire des câlins"
      />
      <div ref={coeurGuide} data-tuto="coeur-guide" className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2" aria-hidden />
      <div ref={guide} data-tuto="creature-guide" className="pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2" aria-hidden />
      <div ref={outilsDeco} className="absolute z-[5] -translate-x-1/2 gap-1.5" style={{ display: "none" }}>
        {decoChoisie && cat.decosAir?.includes(decoChoisie) && (
          <button type="button" onClick={() => { const p = places.current.find((q) => q.cle === decoChoisie); if (p) { const r = (p.r || 0) + 15; placerDeco(decoChoisie, { r: r > 45 ? -45 : r }); } }} className="pe-verre flex h-10 w-10 items-center justify-center rounded-full shadow-lg hover:bg-white/15" aria-label="Pivoter" title="Pivoter (jusqu'à 45° de chaque côté)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/icones/pivoter.webp" alt="" className="h-6 w-6 object-contain" />
          </button>
        )}
        {decoChoisie && (
          <button type="button" onClick={() => { const p = places.current.find((q) => q.cle === decoChoisie); if (p) placerDeco(decoChoisie, { f: p.f ? 0 : 1 }); }} className="pe-verre flex h-10 w-10 items-center justify-center rounded-full shadow-lg hover:bg-white/15" aria-label="Retourner" title="Retourner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/icones/retourner.webp" alt="" className="h-6 w-6 object-contain" />
          </button>
        )}
        {decoChoisie && decoChoisie !== "autel-fusion" && decoChoisie !== "couveuse-etoile" && (
          <button type="button" onClick={() => rangerDeco(decoChoisie)} className="pe-verre flex h-10 w-10 items-center justify-center rounded-full shadow-lg hover:bg-white/15" aria-label="Ranger" title="Ranger dans ta collection (tu pourras la reposer)">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/icones/ranger.webp" alt="" className="h-6 w-6 object-contain" />
          </button>
        )}
        {decoChoisie && decoChoisie !== "autel-fusion" && decoChoisie !== "couveuse-etoile" && etat.prix.decos[decoChoisie] && (
          <button type="button" onClick={() => vendreDeco(decoChoisie)} className={`pe-verre flex h-10 items-center justify-center gap-1 rounded-full text-[#ffe7a3] shadow-lg hover:bg-white/15 ${aVendre === decoChoisie ? "px-3 !bg-[#ffe7a3]/20 ring-1 ring-[#ffe7a3]" : "w-10"}`} aria-label="Vendre" title={`Vendre pour ${nombre(Math.round(etat.prix.decos[decoChoisie].prix / 2))} Poussière d'étoile`}>
            {aVendre === decoChoisie ? <span className="whitespace-nowrap text-xs font-bold">Vendre +{nombre(Math.round(etat.prix.decos[decoChoisie].prix / 2))} ?</span> : (
              <>{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/icones/vendre.webp" alt="" className="h-6 w-6 object-contain" /></>
            )}
          </button>
        )}
      </div>
    </>
  );
  const surScene = (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
        <span className="pe-verre hidden rounded-full px-3 py-1 text-xs text-ink-soft sm:inline">{etat.creatures.length} / {etat.maxCreatures} créatures</span>
        <span className="flex-1 sm:hidden" />

      </div>
      {etat.creatures.length === 0 && !decorer && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="pe-verre pe-pop max-w-xs rounded-3xl p-5 text-center">
            <p className="font-display text-lg font-bold text-ink">Ton Nébularium attend ses habitants</p>
            <p className="mt-1 text-sm text-ink-soft">Chaque créature pêchée viendra flotter ici.</p>
            <button type="button" onClick={() => aller("peche")} className="pe-bouton pe-violet mt-3 rounded-full px-5 py-2 text-sm font-bold">Aller pêcher</button>
          </div>
        </div>
      )}
    </>
  );

  const terminer = () => { if (decorer) signaler("decorer-fin"); setDecorer(false); setThemes(false); setDecoChoisie(null); };
  const enteteAmenager = (
    <div className="flex items-center gap-2 px-1 pb-2">
      <div className="flex gap-1 rounded-full bg-white/5 p-0.5" role="tablist" aria-label="Aménager">
        {([["decorer", "Décorer"], ["themes", "Thèmes"]] as const).map(([k, nom]) => {
          const on = k === "decorer" ? decorer : themes;
          return (
            <button key={k} type="button" role="tab" aria-selected={on} onClick={() => { if (k === "decorer") { setThemes(false); setDecorer(true); } else { setDecorer(false); setDecoChoisie(null); setThemes(true); } }} className={`rounded-full px-3.5 py-1 text-xs font-bold sm:text-sm ${on ? "bg-[#ffe7a3] text-[#3b1a6e]" : "text-ink-soft hover:text-ink"}`}>{nom}</button>
          );
        })}
      </div>
      <span className="flex-1" />
      <button type="button" data-tuto="decorer" onClick={terminer} className="pe-bouton pe-or flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold sm:text-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        Terminer
      </button>
    </div>
  );
  let console_: React.ReactNode = null;
  if (decorer) {
    console_ = (
      <div className="pe-verre w-full max-w-3xl rounded-[20px] p-2">
        {enteteAmenager}
        {etat.decos.possedees.length === 0 ? (
          <p className="p-2 text-center text-sm text-ink-soft">
            Pas encore de décoration. <button type="button" onClick={() => aller("boutique")} className="font-semibold text-lilac underline">Va voir la boutique</button>
          </p>
        ) : (
          <>
            <div className="flex items-center gap-2 px-1 pb-1.5">
              <p className="flex-1 text-[11px] text-ink-soft/80">{decoChoisie ? cat.decos[decoChoisie]?.nom : "Touche une décoration pour la poser, puis fais-la glisser sur l'îlot."}</p>
              {decoChoisie && (
                <>
                </>
              )}
            </div>
            <div className="flex gap-1 overflow-x-auto px-1 pb-1.5">
              {FILTRES_DECO.map(([f, nom]) => (
                <button key={f} type="button" onClick={() => setFiltre(f)} className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${filtre === f ? "bg-[#ffe7a3] text-[#3b1a6e]" : "bg-white/5 text-ink-soft hover:bg-white/10"}`}>{nom}</button>
              ))}
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {etat.decos.possedees.filter((k) => garderDeco(k)).map((k) => {
                const posee = etat.decos.placees.some((p) => p.cle === k);
                return (
                  <button key={k} type="button" data-tuto={`deco-${k}`} onClick={() => (posee ? setDecoChoisie(k) : placerDeco(k))} className={`relative flex w-16 shrink-0 flex-col items-center rounded-2xl border p-1 text-[10px] leading-tight ${decoChoisie === k ? "border-[#ffe7a3] bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`} title={cat.decos[k]?.nom}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={srcDeco(k)} alt="" className="h-10 w-10 object-contain" />
                    <span className="line-clamp-1 text-ink-soft">{cat.decos[k]?.nom || "Autel"}</span>
                    {posee && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#8ff0b5]" title="Posée" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  } else if (themes) {
    console_ = (
      <div className="pe-verre w-full max-w-3xl rounded-[20px] p-2">
        {enteteAmenager}
        <p className="px-1 pb-1.5 text-[11px] text-ink-soft/80">Choisis le ciel de ton Nébularium. D&apos;autres thèmes t&apos;attendent à la boutique.</p>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {etat.themes.map((k) => (
            <button key={k} type="button" onClick={async () => { try { majEtat(await appel("theme", { cle: k })); } catch (e) { toast((e as Error).message, "erreur"); } }} className={`shrink-0 overflow-hidden rounded-xl border-2 ${etat.theme === k ? "border-[#ffe7a3]" : "border-transparent opacity-80 hover:opacity-100"}`} title={`Thème ${cat.themes[k]?.nom}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/peche/themes/${k}-mini.webp`} alt={cat.themes[k]?.nom} className="h-[3.4rem] w-20 object-cover" />
            </button>
          ))}
          <button type="button" onClick={() => aller("boutique:themes")} className="flex h-[3.4rem] w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-white/20 text-[10px] text-ink-soft hover:bg-white/5">
            <Icone nom="boutique" className="h-5 w-5" />Boutique
          </button>
        </div>
      </div>
    );
  } else if (creature) {
    const jumelles = etat.creatures.filter((x) => x.e === creature.e && x.s === creature.s && x.n >= (etat.fusionNiv ?? 1)).length;
    const evoluable = creature.s < 3 && creature.n >= (etat.fusionNiv ?? 1) && jumelles >= 3;
    const enUnion = !!etat.union && (etat.union.a === creature.id || etat.union.b === creature.id);
    console_ = <FicheCreature c={creature} cat={cat} objets={etat.objets} poussiere={etat.poussiere} occupe={occupe} agir={agir} fermer={() => setChoisie(null)} majEtat={majEtat} toast={toast} evoluer={evoluable ? () => aller("fusion") : undefined} enUnion={enUnion} />;
  } else if (etat.creatures.length > 0 && replie && etat.tuto.fini) {
    console_ = (
      <button type="button" onClick={() => replier(false)} className="pe-verre flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-[11px] font-semibold text-ink-soft hover:text-ink" aria-label="Afficher mes créatures">
        <span className="flex -space-x-2">
          {etat.creatures.slice(0, 3).map((c) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c.id} src={srcCreature(c.e, c.s)} alt="" className="h-7 w-7 rounded-full bg-[#1a0f38] object-contain" />
          ))}
        </span>
        {etat.creatures.length} ▴
      </button>
    );
  } else if (etat.creatures.length > 0) {
    console_ = (
      <div className="pe-verre flex w-fit max-w-full items-center gap-1 rounded-[18px] bg-[#140b2e]/40 p-1" data-tuto="vignettes">
        <div className="flex min-w-0 gap-1 overflow-x-auto">
          {etat.creatures.map((c, k) => (
            <button key={c.id} type="button" data-tuto={k === 0 ? "vignette-1" : undefined} onClick={() => { setChoisie(c.id); signaler("choisie", { id: c.id }); }} className="relative flex w-11 shrink-0 flex-col items-center rounded-xl border border-white/10 bg-white/5 p-0.5 hover:bg-white/10" title={`${c.nom} · touche-la dans le Nébularium pour un câlin`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcCreature(c.e, c.s)} alt={c.nom} className="h-7 w-7 object-contain" />
              <span className="text-[9px] leading-tight text-ink-soft">Niv. {c.n}</span>
              {c.bon < 30 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#ff7a9a] shadow-[0_0_6px_#ff7a9a]" title="Triste : nourris-la" />}
            </button>
          ))}
        </div>
        {etat.tuto.fini && <button type="button" onClick={() => replier(true)} className="flex h-10 w-6 shrink-0 items-center justify-center rounded-lg text-xs text-ink-soft/70 hover:bg-white/10 hover:text-ink" aria-label="Replier la rangée des créatures">▾</button>}
      </div>
    );
  }

  return <DispositionScene cadrable scene={sceneNeb} dansScene={surScene} console={console_} tuto="scene-neb" zone="zone-neb" apart={decorer ? 168 : themes ? 128 : 0} dehors={decorer || themes} />;
}

function FicheCreature({ c, cat, objets, poussiere, occupe, agir, fermer, majEtat, toast, evoluer, enUnion }: { c: Creature; cat: Catalogue; objets: Record<string, number>; poussiere: number; occupe: boolean; agir: (a: string, corps?: Record<string, unknown>) => void; fermer: () => void; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; evoluer?: () => void; enUnion?: boolean }) {
  const [plus, setPlus] = useState(false);
  // objets précieux (festin, élixir) : un premier toucher demande confirmation, pour ne pas les utiliser par erreur
  const [confirme, setConfirme] = useState<string | null>(null);
  useEffect(() => { setPlus(false); setConfirme(null); }, [c.id]);
  useEffect(() => { if (!confirme) return; const t = setTimeout(() => setConfirme(null), 3500); return () => clearTimeout(t); }, [confirme]);
  const precieux = (cle: string, faire: () => void) => { if (confirme === cle) { setConfirme(null); faire(); } else setConfirme(cle); };
  const coul = COULEUR_RARETE[c.rarete];
  const max = c.n >= (c.nmax || cat.niveauMax);
  const btnPetit = "pe-bouton flex h-10 items-center gap-1 rounded-2xl border border-white/10 bg-white/5 px-2 text-xs font-semibold text-ink hover:bg-white/10 disabled:opacity-40";
  const humeur = c.bon >= 70 ? "Heureuse" : c.bon >= 50 ? "Contente" : c.bon >= 20 ? "Un peu triste" : "Triste";
  return (
    <div className="pe-verre pe-pop relative flex w-full max-w-full flex-wrap sm:w-fit items-center gap-x-2.5 gap-y-1.5 rounded-[18px] p-1.5 pr-2 sm:flex-nowrap">
      <div className="flex min-w-0 flex-1 items-center gap-2 pr-16 sm:pr-0">
        <div className="relative h-10 w-10 shrink-0">
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${coul}66, transparent 70%)` }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={srcCreature(c.e, c.s)} alt="" className="relative h-full w-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1 text-sm font-bold text-ink"><NomCreature id={c.id} nom={c.nom} majEtat={majEtat} toast={toast} /> <span className="shrink-0 font-semibold text-[#ffe7a3]">· Niv. {c.n}</span></p>
          {c.perso && c.espece && <p className="-mt-0.5 text-[10px] text-ink-soft/70">{c.espece}</p>}
          {enUnion && <p className="text-[10px] font-semibold text-[#ffb3dd]">♥ En pleine union à l&apos;Autel</p>}
          <div className="mt-0.5 flex items-center gap-1.5">
            <Icone nom="coeur" className="h-3.5 w-3.5 shrink-0" />
            <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${c.bon}%`, background: c.bon >= 50 ? "linear-gradient(90deg,#ff9fd2,#ff5fae)" : "linear-gradient(90deg,#9b8bb8,#c9a0c0)" }} /></div>
            <span className="text-[10px] text-ink-soft">{humeur}</span>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[10px] text-ink-soft/80"><Elements e={c.e} cat={cat} /><span style={{ color: coul }}>{NOMS_RARETE[c.rarete]}</span> · <strong className="text-[#ffe7a3]">+{petit(c.parCalin)}</strong> par câlin{c.bon < 50 ? " (réduit : nourris-la)" : ""}{c.parCalinEvol ? <> · <span className="text-[#c79bff]">évoluée : +{petit(c.parCalinEvol)}</span></> : null}</p>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5 sm:w-auto sm:shrink-0 sm:flex-nowrap">
        <button type="button" data-tuto="nourrir" className={btnPetit} disabled={occupe || !(objets.biscuit > 0) || (c.bon >= 98 && !c.amour)} onClick={() => agir("nourrir", { objet: "biscuit" })} title="Biscuit stellaire : +35 de bonheur (elle donne plus de Poussière quand elle est heureuse)">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ICONE_OBJET.biscuit} alt="Biscuit" className="h-7 w-7 object-contain" />×{objets.biscuit || 0}
        </button>
        {objets.festin > 0 && (
          <button type="button" className={`${btnPetit} ${confirme === "festin" ? "!border-[#ffe7a3] !bg-[#ffe7a3]/15" : ""}`} disabled={occupe} onClick={() => precieux("festin", () => agir("nourrir", { objet: "festin" }))} title="Festin céleste : bonheur au maximum, et il ne baisse plus pendant 6 heures">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET.festin} alt="Festin" className="h-7 w-7 object-contain" />{confirme === "festin" ? <span className="text-[10px] leading-tight text-[#ffe7a3]">Donner<br />le festin ?</span> : `×${objets.festin}`}
          </button>
        )}
        {objets.elixir > 0 && !max && !c.amour && (
          <button type="button" className={`${btnPetit} ${confirme === "elixir" ? "!border-[#ffe7a3] !bg-[#ffe7a3]/15" : ""}`} disabled={occupe} onClick={() => precieux("elixir", () => agir("elixir"))} title="Élixir de nébuleuse : un niveau gratuit pour cette créature">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET.elixir} alt="Élixir" className="h-7 w-7 object-contain" />{confirme === "elixir" ? <span className="text-[10px] leading-tight text-[#ffe7a3]">Utiliser<br />l&apos;élixir ?</span> : `×${objets.elixir}`}
          </button>
        )}
        {evoluer && (
          <button type="button" data-tuto="evoluer-fiche" onClick={evoluer} className="pe-bouton flex h-10 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-3 text-[11px] font-bold leading-tight text-white" title="Tu as 3 créatures identiques prêtes : elles peuvent grandir en une seule">
            Faire<br />évoluer
          </button>
        )}
        {c.amour ? (
          // Givrou grandit avec l'amour : câlins et repas remplissent sa jauge
          <div className="flex h-10 w-32 flex-col justify-center rounded-2xl border border-[#bfe6ff]/30 bg-[#bfe6ff]/10 px-2.5" title="Câlins et repas remplissent sa jauge d'amour : jeune au niveau 25, adulte au niveau 50">
            <span className="flex items-baseline justify-between text-[10px] font-bold text-[#bfe6ff]"><span>{max ? "Amour max ✓" : "Amour"}</span>{!max && <span className="tabular-nums">{c.amour.pts}/{c.amour.besoin}</span>}</span>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffb3e6] to-[#bfe6ff] transition-all duration-500" style={{ width: `${max ? 100 : (c.amour.pts / Math.max(1, c.amour.besoin)) * 100}%` }} /></div>
          </div>
        ) : (
        <button type="button" data-tuto="ameliorer" disabled={occupe || max || poussiere < c.cout} onClick={() => agir("ameliorer")} className="pe-bouton pe-or flex h-10 flex-col items-center justify-center rounded-2xl px-3 leading-tight disabled:opacity-50" title="Améliorer : +1 niveau, plus de Poussière par câlin">
          <span className="text-[11px] font-bold">{max ? "Niveau max" : "Améliorer"}</span>
          {!max && <span className="flex items-center gap-0.5 text-xs font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={POUSSIERE} alt="" className="h-3.5 w-3.5" />{nombre(c.cout)}
          </span>}
        </button>
        )}
        {/* sur téléphone, « ⋯ » et la croix se placent en haut à droite de la fiche */}
        <div className="absolute right-1 top-1 flex items-center sm:static">
        <div className="relative">
          <button type="button" onClick={() => setPlus((p) => !p)} className="flex h-8 w-7 sm:h-10 items-center justify-center rounded-xl text-ink-soft hover:bg-white/10" aria-label="Plus d'options">⋯</button>
          {plus && (
            <div className="pe-pop absolute right-0 top-9 z-10 w-48 sm:bottom-12 sm:top-auto rounded-2xl border border-white/10 bg-[#1a0f38]/95 p-1.5 text-xs shadow-2xl">
              {c.amour ? <p className="px-2 py-1.5 text-ink-soft">Givrou reste toujours avec toi.</p> : <button type="button" className="pe-menu text-[#ffc2d0]" onClick={() => { setPlus(false); agir("relacher"); }}>La relâcher dans la mer</button>}
            </div>
          )}
        </div>
        <button type="button" onClick={fermer} className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-white/10 hover:text-ink" aria-label="Fermer la fiche">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        </div>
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

// Comment chaque créature se déplace :
//  • « nage » : elle traverse le Nébularium de gauche à droite, pique parfois vers le haut ou le bas ;
//  • « vertical » : la méduse et l'hippocampe montent et descendent surtout ;
//  • « bulle » : le bébé axolotl dans sa bulle dérive tout doucement ;
//  • « crabe » : il trottine sur l'îlot.
type Style = "nage" | "vertical" | "bulle" | "crabe";
const styleDe = (e: string, s: number): Style => {
  const m = modeDe(e, s);
  return m === "crabe" ? "crabe" : m === "bulle" ? "bulle" : m === "meduse" || m === "vertical" ? "vertical" : "nage";
};
// vitesse de croisière (pixels de scène par seconde) et nervosité (accélération)
const ALLURE: Record<string, [number, number]> = {
  comete: [105, 1.3], aurorae: [95, 1], draconis: [85, 1], lanterne: [80, 1.1], bulloto: [70, 1.1],
  pieuvrastre: [62, 1.6], celestiale: [52, 0.6], orbitorte: [42, 0.7], scintil: [40, 0.9],
  hippocosme: [38, 0.9], meduzaline: [34, 0.8], meteocrabe: [26, 2],
  vapeurine: [95, 1.1], nenulotl: [62, 1], volcrabe: [24, 2], jardinorte: [38, 0.7], pixidrake: [78, 1], nyctopus: [58, 1.6],
  givrou: [55, 0.8],
  flammeche: [68, 1], ondea: [55, 0.9], nautilith: [34, 0.8], lucioline: [80, 1.2], geodelle: [24, 2], petaline: [75, 1], moussiron: [38, 0.8],
  hydracier: [62, 0.9], spectrale: [48, 0.8], abyssine: [58, 1], psychondine: [85, 1], lamantine: [32, 0.7], leviathine: [70, 0.9], fornaxe: [26, 1.6], folletine: [72, 1.1], braisombre: [85, 1.1], mirafox: [30, 1.5], magmorte: [18, 1.8], pyrodrake: [80, 1], horlofee: [90, 1.3], phalene: [60, 1], nocturnelle: [75, 1.2], songelune: [28, 1.4], fongelle: [18, 1.8], ferrolin: [22, 1.7], lithodrake: [22, 1.6], obsidienne: [26, 1.7],
};
// à droite, on garde de la marge : le menu du jeu est posé en haut à droite de la scène
const gauche = () => Math.max(BULLE.x0 - 60, VUE.x0 + 70), droite = () => Math.min(BULLE.x1 - 20, VUE.x1 - VUE.marge - 70);
const bornes = (x: number, y: number): [number, number] => [Math.min(droite(), Math.max(gauche(), x)), Math.min(BULLE.y1, Math.max(BULLE.y0, y))];

// Où chaque créature se dirige : sert à les répartir dans tout le Nébularium plutôt qu'au centre
const destinations = new Map<number, [number, number]>();
function cible(e: string, s: number, depuis?: [number, number], id?: number): [number, number, number] {
  const st = styleDe(e, s);
  if (st === "crabe" || st === "bulle") { const c = cible1(e, s, depuis); if (id != null) destinations.set(id, [c[0], c[1]]); return c; }
  // le Nébularium est découpé en cases (5 × 3) ; chaque créature part vers une case peu fréquentée,
  // de préférence assez loin de là où elle est : elles se croisent, mais occupent tout l'espace
  const g = gauche(), d = droite(), NX = 5, NY = 3;
  const lx = (d - g) / NX, ly = (BULLE.y1 - BULLE.y0) / NY;
  const compte = Array.from({ length: NX * NY }, () => 0);
  for (const [autre, [ox, oy]] of destinations) {
    if (autre === id) continue;
    const cx = Math.min(NX - 1, Math.max(0, Math.floor((ox - g) / lx))), cy = Math.min(NY - 1, Math.max(0, Math.floor((oy - BULLE.y0) / ly)));
    compte[cy * NX + cx]++;
  }
  let meilleur: [number, number, number] | null = null, score = Infinity;
  for (let k = 0; k < 14; k++) {
    const ci = Math.floor(Math.random() * NX * NY), cx = ci % NX, cy = Math.floor(ci / NX);
    let x = g + (cx + 0.15 + Math.random() * 0.7) * lx, y = BULLE.y0 + (cy + 0.15 + Math.random() * 0.7) * ly;
    [x, y] = bornes(x, y);
    if (Math.hypot(x - COEUR.x, y - COEUR.y) < COEUR.r + 70) continue; // pas de pause sur le Cœur
    // peu de monde dans la case, pas trop près d'où elle est déjà (sinon elle tourne en rond)
    const loin = depuis ? Math.hypot(x - depuis[0], y - depuis[1]) : 400;
    // ni sur place, ni toujours d'un bout à l'autre (sinon tout le monde traverse le centre)
    const sc = compte[ci] * 3 + (loin < 200 ? 2 : 0) + (loin > 650 ? 1.6 : 0) + Math.random();
    if (sc < score) { score = sc; meilleur = [x, y, 0.15 + Math.random() * 0.85]; }
  }
  const c = meilleur || cible1(e, s, depuis);
  if (id != null) destinations.set(id, [c[0], c[1]]);
  return c;
}
function cible1(e: string, s: number, depuis?: [number, number]): [number, number, number] {
  const st = styleDe(e, s);
  if (st === "crabe") {
    const x = 0.24 + Math.random() * 0.52;
    const y = hautIlot(x) + 0.06 + Math.random() * 0.12;
    return [x * W, y * H, 1];
  }
  const [x0, y0] = depuis || [BULLE.x0 + Math.random() * (BULLE.x1 - BULLE.x0), BULLE.y0 + Math.random() * (BULLE.y1 - BULLE.y0)];
  for (let i = 0; i < 30; i++) {
    let x: number, y: number;
    if (!depuis) { x = x0; y = y0; }
    else if (st === "bulle") { x = x0 + (Math.random() - 0.5) * 260; y = y0 + (Math.random() - 0.5) * 160; }
    else if (st === "vertical") {
      // surtout vers le haut ou vers le bas, un peu de côté
      const monte = y0 > (BULLE.y0 + BULLE.y1) / 2 ? Math.random() < 0.8 : Math.random() < 0.2;
      x = x0 + (Math.random() - 0.5) * 220;
      y = y0 + (monte ? -1 : 1) * (150 + Math.random() * 230);
    } else {
      // une vraie traversée : vers l'autre côté de la bulle, souvent en restant à la même hauteur, parfois en piquant
      const autreCote = Math.random() < 0.75;
      const g = gauche(), d = droite(), m = (g + d) / 2, l = (d - g) / 2;
      x = autreCote ? (x0 < m ? m + l * (0.2 + Math.random() * 0.8) : g + l * Math.random() * 0.8) : x0 + (Math.random() - 0.5) * l * 1.2;
      const pique = Math.random() < 0.4;
      y = pique ? BULLE.y0 + Math.random() * (BULLE.y1 - BULLE.y0) : y0 + (Math.random() - 0.5) * 240;
    }
    [x, y] = bornes(x, y);
    if (Math.hypot(x - COEUR.x, y - COEUR.y) < COEUR.r + 60) continue; // pas de pause sur le Cœur
    return [x, y, 0.15 + Math.random() * 0.85];
  }
  return [x0, y0, 0.6];
}

function bouger(a: Agent, dt: number, t: number, frein = 1) {
  const mode = MODES[a.e];
  const st = styleDe(a.e, a.s);
  const crabe = st === "crabe";
  const [croisiere, nerf] = st === "bulle" ? [13, 0.5] : ALLURE[a.e] || [60, 1];
  // partie visible qui change (téléphone recadré, menu) : la créature reste dans le cadre
  if (!crabe) {
    a.tx = bornes(a.tx, a.ty)[0];
    if (a.x < VUE.x0 + 20 || a.x > VUE.x1 - 20) a.x = Math.min(droite(), Math.max(gauche(), a.x));
  }
  const vMax = croisiere * (a.s === 1 ? 0.85 : 1) * (a.bonheur > t ? 1.25 : 1) * frein;
  let vise = 0;
  if (a.attente > 0) {
    a.attente -= dt;
    // petite pause : elle glisse sur son élan puis flotte doucement
    const amort = Math.min(1, dt * (st === "nage" ? 0.9 : 1.4));
    a.vx += (Math.sin(t * 0.4 + a.ph) * 3 - a.vx) * amort;
    a.vy += (Math.cos(t * 0.35 + a.ph) * 2 - a.vy) * amort;
    if (a.attente <= 0) { const [x, y, z] = cible(a.e, a.s, [a.x, a.y], a.id); a.tx = x; a.ty = y; a.tz = z; }
  } else {
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy) || 1;
    if (d < 24) a.attente = crabe ? 2 + Math.random() * 4 : st === "bulle" ? 2 + Math.random() * 4 : st === "vertical" ? 1.5 + Math.random() * 3 : 1.8 + Math.random() * 3.5; // elles flânent un peu à chaque étape
    // elle ralentit en approchant, sans s'arrêter net
    let v = vMax * Math.max(0.3, Math.min(1, d / 220));
    // méduse : poussées au rythme de l'ombrelle (même horloge que l'animation)
    if (mode === "meduse") { const x = ((a.anim * 0.55 + a.ph * 0.3) % 1 + 1) % 1; v *= 0.25 + 1.6 * (x < 0.55 ? Math.sin((x / 0.55) * Math.PI) : 0); }
    // pieuvre : à-coups (les bras se referment, elle file, puis glisse)
    if (mode === "pieuvre") v *= 0.3 + 1.5 * Math.pow(Math.max(0, Math.sin(a.anim * 1.3 + a.ph)), 2);
    // le crabe trottine par petits pas
    if (crabe) v *= 0.55 + 0.45 * Math.abs(Math.sin(t * 4.5 + a.ph));
    // légère ondulation de trajectoire (plus marquée pour la raie et le dragon)
    const ond = mode === "ailes" || mode === "serpent" ? 0.28 : 0.15;
    const ox = (-dy / d) * Math.sin(t * 0.7 + a.ph) * ond, oy = (dx / d) * Math.sin(t * 0.7 + a.ph) * ond;
    const vx = (dx / d + ox) * v, vy = (dy / d + oy) * v * (crabe ? 0.5 : 1);
    const acc = (crabe ? 60 : vMax * 0.9 * nerf) * dt;
    const ax = vx - a.vx, ay = vy - a.vy, am = Math.hypot(ax, ay);
    const f = am > acc ? acc / am : 1;
    a.vx += ax * f; a.vy += ay * f;
    vise = Math.sign(dx);
  }
  // pendant un demi-tour, elle ralentit
  if (a.tourneP >= 0) { a.vx *= 1 - Math.min(0.9, dt * 1.6); }
  a.x += a.vx * dt; a.y += a.vy * dt;
  a.z += (a.tz - a.z) * Math.min(1, dt * 0.15);
  const vit = Math.hypot(a.vx, a.vy);
  const effort = Math.min(1.2, vit / Math.max(1, vMax));
  a.force = crabe ? 1 : 0.6 + Math.min(1, effort) * 0.7;
  // nageoires, queue et tentacules battent plus vite quand elle avance vite (sans à-coup : on intègre le temps)
  a.anim += dt * (mode === "meduse" || mode === "pieuvre" || st === "bulle" ? 1 : 0.55 + 1.15 * effort);

  // demi-tour (espèces de profil) : la créature s'aplatit, passe de profil, puis repart de l'autre côté
  if (!DE_FACE.has(a.e)) {
    const voulu = a.vx > 7 ? 1 : a.vx < -7 ? -1 : vise && Math.abs(a.vx) > 3 ? vise : a.face;
    if (voulu !== a.face && a.tourneP < 0) { a.tourneP = 0; a.faceCible = voulu; }
  }
  if (a.tourneP >= 0) {
    a.tourneP += dt / 1.5;
    if (a.tourneP >= 0.5 && a.face !== a.faceCible) a.face = a.faceCible;
    if (a.tourneP >= 1) a.tourneP = -1;
  }
  const p = a.tourneP >= 0 ? a.tourneP : 1;
  const ease = 0.5 - 0.5 * Math.cos(p * Math.PI); // 0 → 1 en douceur
  a.echX = a.tourneP >= 0 ? Math.max(0.07, Math.abs(Math.cos(ease * Math.PI))) : 1;
  a.sombre = a.tourneP >= 0 ? Math.sin(ease * Math.PI) * 0.22 : 0;

  // inclinaison dans le sens de la nage
  const s = Math.max(20, vit);
  let incl = 0;
  if (crabe) incl = 0;
  else if (DE_FACE.has(a.e) || mode === "vertical") incl = (a.vx / s) * 0.14;
  else incl = Math.max(-0.45, Math.min(0.45, (-a.vy / s) * 0.4)) * (a.face < 0 ? 1 : -1);
  a.incl += (incl - a.incl) * Math.min(1, dt * 1.2);

  // taille selon la profondeur (le crabe : selon sa place sur l'îlot)
  a.ech = crabe ? 0.85 + (a.y / H - 0.72) * 1.1 : (0.78 + 0.36 * a.z) * (1 + (a.tourneP >= 0 ? Math.sin(ease * Math.PI) * 0.07 : 0));
}

const mmss = (n: number) => (n >= 3600 ? `${Math.floor(n / 3600)} h ${String(Math.floor((n % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`);
const SRC_OEUF: Record<string, string> = { commune: "commun", rare: "rare", epique: "epique", legendaire: "legendaire" };
/** Œufs posés dans le nid de nuages de la couveuse (repère de l'image : x ∈ [-dw/2, dw/2], y ∈ [-dh, 0]). */
let oeufsCourants: { dans: number; rarete: string }[] = [];
let oeufsRecu = 0;
function dessinerOeufs(c: CanvasRenderingContext2D, di: HTMLImageElement, dw: number, dh: number, t: number) {
  const liste = oeufsCourants;
  if (!liste.length) return;
  const ecoule = (Date.now() - oeufsRecu) / 1000;
  const n = liste.length;
  const eh = dh * (n === 1 ? 0.52 : 0.4);
  liste.forEach((o, i) => {
    const im = img(`/peche/oeufs/${SRC_OEUF[o.rarete] || "commun"}.webp`);
    if (!pret(im)) return;
    const ew = eh * (im.naturalWidth / im.naturalHeight);
    const u = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.24;
    const bx = -dw / 2 + u * dw, by = -dh + 0.66 * dh;
    const prete = o.dans - ecoule <= 0;
    // prêt à éclore : il scintille et se balance doucement de gauche à droite
    const bal = prete ? Math.sin(t * 5 + i) * 0.13 * (0.6 + 0.4 * Math.sin(t * 1.3 + i)) : Math.sin(t * 0.8 + i) * 0.02;
    c.save();
    if (prete) {
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(bx, by - eh * 0.5, 2, bx, by - eh * 0.5, eh * 0.9);
      g.addColorStop(0, `rgba(255,236,170,${0.45 + Math.sin(t * 4) * 0.15})`); g.addColorStop(1, "rgba(255,236,170,0)");
      c.fillStyle = g; c.fillRect(bx - eh, by - eh * 1.5, eh * 2, eh * 2);
      c.globalCompositeOperation = "source-over";
    }
    c.translate(bx, by); c.rotate(bal);
    c.drawImage(im, -ew / 2, -eh, ew, eh);
    c.restore();
  });
  // le bas du nid repasse devant les œufs : ils sont bien posés dedans
  const sy = di.naturalHeight * 0.62;
  c.drawImage(di, 0, sy, di.naturalWidth, di.naturalHeight - sy, -dw / 2, -dh + dh * 0.62, dw, dh * 0.38);
}

// ── Le Cœur du Nébularium ──
// Un cœur de cristal qui flotte au-dessus de l'îlot et bat doucement. On le tape sans fin :
// il rapporte de la Poussière et fait grandir le Nébularium (qui multiplie tous les gains).
const COEUR = { x: 768, y: 350, r: 112 };
function dessinerCoeur(c: CanvasRenderingContext2D, t: number, tape: number) {
  const { x, r } = COEUR;
  const y = COEUR.y + Math.sin(t * 0.9) * 6;
  // battement : un double battement lent, plus un rebond quand on le touche
  const b = (Math.pow(Math.max(0, Math.sin(t * 2.4)), 12) + Math.pow(Math.max(0, Math.sin(t * 2.4 - 0.5)), 12) * 0.6) * 0.035;
  const rebond = t - tape < 0.35 ? Math.sin(((t - tape) / 0.35) * Math.PI) * 0.12 : 0;
  const k = 1 + b + rebond;
  c.save();
  // halo
  c.globalCompositeOperation = "lighter";
  const h = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.1);
  h.addColorStop(0, `rgba(255,150,210,${0.28 + b * 3 + rebond})`); h.addColorStop(0.5, "rgba(190,120,255,.10)"); h.addColorStop(1, "rgba(190,120,255,0)");
  c.fillStyle = h; c.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  c.globalCompositeOperation = "source-over";
  c.translate(x, y); c.scale(k, k);
  const ci = img("/peche/objets/coeur-nebularium.webp");
  if (pret(ci)) {
    const cw = r * 2.25, ch = cw * (ci.naturalHeight / ci.naturalWidth);
    c.drawImage(ci, -cw / 2, -ch * 0.52, cw, ch);
    // éclat de lumière au battement
    if (b + rebond > 0.01) {
      c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(0.5, (b + rebond) * 4);
      c.drawImage(ci, -cw / 2, -ch * 0.52, cw, ch);
    }
  }
  c.restore();
  // petites étoiles en orbite
  for (let i = 0; i < 3; i++) {
    const a = t * 0.7 + (i * Math.PI * 2) / 3;
    const ox = x + Math.cos(a) * r * 1.45, oy = y + Math.sin(a) * r * 0.45;
    c.save();
    c.globalAlpha = 0.55 + 0.45 * Math.sin(a);
    c.fillStyle = "#fff3c4";
    c.translate(ox, oy);
    const e = 6 + 2 * Math.sin(t * 3 + i);
    c.beginPath(); c.moveTo(0, -e); c.quadraticCurveTo(0, 0, e, 0); c.quadraticCurveTo(0, 0, 0, e); c.quadraticCurveTo(0, 0, -e, 0); c.quadraticCurveTo(0, 0, 0, -e); c.fill();
    c.restore();
  }
}

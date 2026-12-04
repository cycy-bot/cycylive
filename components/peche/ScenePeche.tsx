"use client";

// La pêche : la barque-croissant tangue sur la mer de nébuleuses, on lance la ligne,
// des silhouettes rôdent sous les nuages, l'une mord… et il faut ferrer au bon moment.
// La prise est tirée par CycyBot au lancer ; le site ne fait que l'animer.

import { useCallback, useEffect, useRef, useState } from "react";
import { appel, COULEUR_RARETE, ICONE_CANNE, ICONE_OBJET, nombre, NOMS_RARETE, POUSSIERE, signaler, type Catalogue, type Etat, type Prise } from "./api";
import { ajuster, dessinerParticules, gerbe, H, img, pointScene, pret, srcCreature, tailleCreature, W, type Particule } from "./moteur";
import { NomCreature } from "./NomCreature";
import { dessinerCiel } from "./ciel";
import { DispositionScene } from "./Cadre";
import { Doigt, Icone } from "./Ornements";
import { musique } from "./musique";
import type { Jeu } from "./PecheEtoiles";

type Phase = "repos" | "lance" | "attente" | "ferrage" | "remonte" | "fuite" | "carte";
type Carte =
  | { type: "creature"; id: number; e: string; nom: string; rarete: string; gain: number; parfait: boolean; nouvelleEspece: boolean }
  | { type: "tresor"; tresor: string; nom: string; gain: number; objetNom: string | null }
  | { type: "echappee"; gain: number };

const SRC_TRESOR: Record<string, string> = { bouteille: "/peche/scene/tresor-bouteille.webp", meteorite: "/peche/scene/tresor-geode.webp", chaussette: "/peche/scene/tresor-chaussette.webp" };
const LEURRES = ["meduzaline", "comete", "scintil", "bulloto", "meteocrabe"];
const BARQUE = { x: 600, y: 556, w: 360 };
const MAIN = { x: 690, y: 560 };
const TAILLE_CANNE = 340;
const CIBLE = { x: 1080, y: 800 }; // point d'arrivée de l'hameçon (déplacé là où on touche la mer)
const SURFACE = 640;

type Ombre = { src: string; x: number; y: number; vx: number; w: number; h: number; ph: number; vise?: boolean; part?: number };

export default function ScenePeche({ etat, cat, majEtat, toast, aller }: Jeu) {
  const cv = useRef<HTMLCanvasElement>(null);
  const curseur = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("repos");
  const [appat, setAppat] = useState<"commun" | "rare" | "legendaire" | "givre">(() => ((etat.objets.appat_givre || 0) > 0 ? "givre" : "commun"));
  // appât épuisé (ou Appât de givre utilisé) : retour à l'appât ordinaire
  useEffect(() => { if (appat !== "commun" && !(etat.objets["appat_" + appat] > 0) && !etat.prise) setAppat("commun"); }, [appat, etat.objets, etat.prise]);
  const [occupe, setOccupe] = useState(false);
  const [carte, setCarte] = useState<Carte | null>(null);
  const [zone, setZone] = useState({ c: 0.5, l: 0.24 });
  const [message, setMessage] = useState("");
  const S = useRef({
    phase: "repos" as Phase, t0: 0, prise: null as Prise | null, ombres: [] as Ombre[], ps: [] as Particule[],
    hook: { x: 0, y: 0 }, angle: 0, remonte: null as null | { src: string; w: number; h: number }, ferrageT0: 0, vitesse: 1, touche: 0,
  });
  const etatRef = useRef(etat);
  etatRef.current = etat;

  const changer = useCallback((p: Phase) => {
    S.current.phase = p;
    S.current.t0 = performance.now() / 1000;
    setPhase(p);
    signaler("peche", { phase: p });
  }, []);

  // Une prise déjà en cours (page rechargée pendant la pêche) : on reprend où on en était
  useEffect(() => {
    if (etat.prise && S.current.phase === "repos") demarrerAttente(etat.prise, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function demarrerAttente(p: Prise, direct = false) {
    const s = S.current;
    s.prise = p;
    s.vitesse = p.vitesse;
    const ombres: Ombre[] = [];
    const cote = Math.random() < 0.5 ? -1 : 1;
    const src = p.type === "creature" && p.e ? srcCreature(p.e, 1) : SRC_TRESOR[p.tresor || "bouteille"];
    let [w, h] = p.type === "creature" && p.e ? tailleCreature(p.e, 1, p.rarete || "commune") : [110, 110];
    w *= 1.35; h *= 1.35;
    ombres.push({ src, x: CIBLE.x + cote * 520, y: 860 + Math.random() * 60, vx: 0, w, h, ph: Math.random() * 6, vise: true });
    for (let i = 0; i < 2; i++) {
      const e = LEURRES[Math.floor(Math.random() * LEURRES.length)];
      const [lw, lh] = tailleCreature(e, 1, "commune");
      ombres.push({ src: srcCreature(e, 1), x: 200 + Math.random() * 1100, y: 720 + Math.random() * 230, vx: (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50), w: lw * 1.3, h: lh * 1.3, ph: Math.random() * 6 });
    }
    s.ombres = ombres;
    s.touche = 2.6 + Math.random() * 2.8;
    if (direct) s.hook = { ...CIBLE };
    setZone({ c: 0.3 + Math.random() * 0.4, l: p.zone });
    setMessage("");
    changer("attente");
  }

  const lancer = async (x?: number) => {
    if (occupe || S.current.phase !== "repos") return;
    if (etatRef.current.lancers.max - etatRef.current.lancers.faits <= 0) return;
    CIBLE.x = x != null ? Math.max(860, Math.min(1380, x)) : 1080;
    setOccupe(true);
    try {
      const n = await appel("lancer", { appat, canne: etatRef.current.canne });
      majEtat(n);
      if (!n.prise) throw new Error("La ligne s'est emmêlée, réessaie.");
      changer("lance");
      const p = n.prise;
      setTimeout(() => demarrerAttente(p), 950);
    } catch (e) {
      toast((e as Error).message, "erreur");
    }
    setOccupe(false);
  };

  const ferrer = useCallback(async () => {
    const s = S.current;
    if (s.phase !== "ferrage" || occupe) return;
    const t = performance.now() / 1000 - s.ferrageT0;
    const pos = tri(t * 0.62 * s.vitesse);
    const ecart = Math.abs(pos - zone.c);
    const reussi = ecart <= zone.l / 2;
    const parfait = ecart <= zone.l / 6;
    s.phase = "remonte"; // bloque les appuis répétés
    setOccupe(true);
    try {
      const n = await appel("ferrer", { reussi, parfait });
      majEtat(n);
      const r = (n.resultat || {}) as Record<string, unknown>;
      if (r.encore) {
        setMessage(`Elle se débat ! Encore ${r.essais} chance${Number(r.essais) > 1 ? "s" : ""}…`);
        s.vitesse *= 1.15;
        setZone((z) => ({ ...z, c: 0.25 + Math.random() * 0.5 }));
        s.ferrageT0 = performance.now() / 1000;
        changer("ferrage");
      } else if (r.echappee) {
        changer("fuite");
        setTimeout(() => { setCarte({ type: "echappee", gain: Number(r.gain) || 0 }); changer("carte"); }, 1100);
      } else if (r.tresor) {
        s.remonte = { src: SRC_TRESOR[String(r.tresor)], w: 150, h: 150 };
        gerbe(s.ps, s.hook.x, SURFACE, 40, ["#ffe7a3", "#ffffff", "#f6b7ff"], { vitesse: 380, taille: 9 });
        changer("remonte");
        setTimeout(() => { musique.objet(); setCarte({ type: "tresor", tresor: String(r.tresor), nom: String(r.nom), gain: Number(r.gain) || 0, objetNom: (r.objetNom as string) || null }); changer("carte"); }, 1300);
      } else {
        const e = String(r.e);
        const [w, h] = tailleCreature(e, 1, String(r.rarete));
        s.remonte = { src: srcCreature(e, 1), w: w * 1.5, h: h * 1.5 };
        const coul = COULEUR_RARETE[String(r.rarete)] || "#fff";
        gerbe(s.ps, s.hook.x, SURFACE, 60, [coul, "#ffffff", "#ffe7a3"], { vitesse: 440, taille: 10 });
        changer("remonte");
        setTimeout(() => {
          if (e === "givrou") musique.priseGlace(); else musique.prise(String(r.rarete)); // un son différent selon la rareté (et un son à part pour la créature de glace)
          setCarte({ type: "creature", id: Number(r.creature), e, nom: String(r.nom), rarete: String(r.rarete), gain: Number(r.gain) || 0, parfait: !!r.parfait, nouvelleEspece: !!r.nouvelleEspece });
          changer("carte");
        }, 1400);
      }
    } catch (e) {
      toast((e as Error).message, "erreur");
      s.ferrageT0 = performance.now() / 1000;
      changer("ferrage");
    }
    setOccupe(false);
  }, [occupe, zone, majEtat, toast, changer]);

  // Espace / Entrée pour ferrer
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "Enter") return;
      if ((e.target as HTMLElement)?.closest?.("button,input,textarea,a")) return;
      if (S.current.phase === "ferrage") { e.preventDefault(); ferrer(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [ferrer]);

  // ── Boucle de dessin ──
  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c || !cv.current) return;
    const fond = img("/peche/fonds/peche.webp");
    const barque = img("/peche/scene/barque.webp");
    const hamecon = img("/peche/scene/hamecon.webp");
    let raf = 0;
    let prec = performance.now() / 1000;
    const decor: Particule[] = [];
    const boucle = () => {
      raf = requestAnimationFrame(boucle);
      const s = S.current;
      const t = performance.now() / 1000;
      const dt = Math.min(0.05, t - prec);
      prec = t;
      if (!cv.current) return; // scène démontée entre deux images
      const k = ajuster(cv.current);
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, W, H);
      if (pret(fond)) c.drawImage(fond, 0, 0, W, H);
      dessinerCiel(c, t, (x) => SURFACE - 60 - Math.abs(x / W - 0.5) * 40); // étoiles qui scintillent et étoiles filantes
      const tp = t - s.t0;

      // paillettes qui montent des nuages
      if (Math.random() < dt * 5) decor.push({ x: Math.random() * W, y: 700 + Math.random() * 320, vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 30, vie: 4 + Math.random() * 3, age: 0, taille: 2 + Math.random() * 3, couleur: Math.random() < 0.5 ? "#ffe9b0" : "#f3c8ff", forme: Math.random() < 0.6 ? "rond" : "etoile" });
      dessinerParticules(c, decor, dt);

      // barque et canne
      const by = BARQUE.y + Math.sin(t * 1.25) * 6;
      const bang = Math.sin(t * 0.9) * 0.035;
      let angle = 0;
      if (s.phase === "lance") angle = tp < 0.3 ? -0.45 * (tp / 0.3) : tp < 0.5 ? -0.45 + 0.6 * ((tp - 0.3) / 0.2) : 0.15 * (1 - Math.min(1, (tp - 0.5) / 0.4));
      if (s.phase === "ferrage") angle = 0.1 + Math.sin(t * 22) * 0.025;
      if (s.phase === "remonte") angle = -0.3 * Math.min(1, tp / 0.3);
      if (s.phase === "attente" && tp > s.touche - 1.1 && tp < s.touche) angle = Math.abs(Math.sin(tp * 12)) * 0.05;
      s.angle += (angle - s.angle) * Math.min(1, dt * 14);
      const mx = MAIN.x + (by - BARQUE.y) * 0.2, my = MAIN.y + (by - BARQUE.y);
      const a = s.angle + bang;
      const L = TAILLE_CANNE * 0.85 * Math.SQRT2;
      const base = -Math.PI / 4 + a;
      const tip = { x: mx + Math.cos(base) * L, y: my + Math.sin(base) * L };

      // position de l'hameçon
      const repos = { x: tip.x + 14 + Math.sin(t * 1.4) * 8, y: tip.y + 150 };
      if (s.phase === "repos" || s.phase === "carte") s.hook = repos;
      else if (s.phase === "lance") {
        const u = Math.max(0, Math.min(1, (tp - 0.35) / 0.55));
        s.hook = { x: repos.x + (CIBLE.x - repos.x) * u, y: repos.y + (SURFACE - repos.y) * u - Math.sin(u * Math.PI) * 220 };
        if (u >= 1 && !s.ps.some((p) => p.couleur === "#bfe8ff")) { gerbe(s.ps, CIBLE.x, SURFACE, 22, ["#bfe8ff", "#ffffff", "#f4c6ff"], { vitesse: 200, taille: 6 }); musique.plouf(); }
      } else if (s.phase === "attente") {
        const u = Math.min(1, tp / 0.8);
        const mord = tp > s.touche - 1.1 ? Math.abs(Math.sin(tp * 9)) * 16 : 0;
        s.hook = { x: CIBLE.x + Math.sin(t * 1.1) * 6, y: SURFACE + (CIBLE.y - SURFACE) * u + Math.sin(t * 1.7) * 5 + mord };
        if (tp > s.touche) {
          gerbe(s.ps, CIBLE.x, SURFACE + 10, 26, ["#ffe7a3", "#ffffff"], { vitesse: 260, taille: 7 });
          s.ferrageT0 = t;
          if (s.prise?.sure) setMessage("Ton appât l'a bien accrochée : elle ne peut pas s'échapper !");
          changer("ferrage");
        }
      } else if (s.phase === "ferrage") s.hook = { x: CIBLE.x + Math.sin(t * 19) * 10, y: CIBLE.y + 10 + Math.sin(t * 13) * 8 };
      else if (s.phase === "remonte") {
        const u = Math.min(1, tp / 0.7);
        s.hook = { x: CIBLE.x - 60 * u, y: CIBLE.y - (CIBLE.y - 380) * easeOut(u) };
      } else if (s.phase === "fuite") s.hook = { x: CIBLE.x, y: CIBLE.y - Math.min(1, tp / 0.6) * 160 };

      // silhouettes sous les nuages
      if (s.phase === "attente" || s.phase === "ferrage" || s.phase === "fuite" || s.phase === "lance") {
        for (const o of s.ombres) {
          if (o.vise) {
            if (s.phase === "fuite") { o.x += (o.x < CIBLE.x ? -1 : 1) * 900 * dt; o.y += 120 * dt; }
            else if (s.phase === "ferrage") { o.x = s.hook.x + Math.sin(t * 17) * 12; o.y = s.hook.y + o.h * 0.25; }
            else {
              const dx = CIBLE.x - o.x;
              o.vx = dx * 0.9;
              o.x += o.vx * dt;
              o.y += (CIBLE.y + o.h * 0.25 - o.y) * dt * 0.8;
            }
          } else {
            o.x += o.vx * dt;
            if (o.x < 120 || o.x > W - 120) o.vx *= -1;
          }
          // une simple forme ovale floue, de taille au hasard : on ne devine pas la créature avant de l'avoir pêchée
          const oo = o as typeof o & { rx?: number; ry?: number };
          if (!oo.rx) { oo.rx = 45 + Math.random() * 75; oo.ry = oo.rx * (0.45 + Math.random() * 0.3); }
          const ry = oo.ry || 30;
          c.save();
          c.globalAlpha = 0.6;
          c.translate(o.x, o.y + Math.sin(t * 1.6 + o.ph) * 8);
          c.rotate(Math.sin(t * 1.4 + o.ph) * 0.08);
          const resp = 1 + Math.sin(t * 2.2 + o.ph) * 0.05;
          c.scale(resp, 1 / resp);
          const og = c.createRadialGradient(0, 0, 1, 0, 0, oo.rx);
          og.addColorStop(0, "rgba(24,8,56,1)"); og.addColorStop(0.6, "rgba(24,8,56,.9)"); og.addColorStop(1, "rgba(28,10,62,0)");
          c.fillStyle = og;
          c.scale(1, ry / oo.rx);
          c.beginPath(); c.arc(0, 0, oo.rx, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        // voile de nuages par-dessus : les ombres semblent sous la surface
        if (pret(fond)) { c.globalAlpha = 0.32; c.drawImage(fond, 0, 700, W, H - 700, 0, 700, W, H - 700); c.globalAlpha = 1; }
      }

      // barque
      if (pret(barque)) {
        const bw = BARQUE.w, bh = (bw * barque.naturalHeight) / barque.naturalWidth;
        c.save();
        c.translate(BARQUE.x, by);
        c.rotate(bang);
        c.drawImage(barque, -bw / 2, -bh / 2, bw, bh);
        c.restore();
      }
      // canne : poignée dans la barque, pointe vers le haut à droite
      const canne = img(ICONE_CANNE[etatRef.current.canne] || ICONE_CANNE.lune);
      if (pret(canne)) {
        c.save();
        c.translate(mx, my);
        c.rotate(a);
        c.drawImage(canne, -0.08 * TAILLE_CANNE, -0.92 * TAILLE_CANNE, TAILLE_CANNE, (TAILLE_CANNE * canne.naturalHeight) / canne.naturalWidth);
        c.restore();
      }
      // ligne lumineuse
      const tendu = s.phase === "ferrage" || s.phase === "remonte";
      const cx = (tip.x + s.hook.x) / 2 + (tendu ? 0 : 40), cy = (tip.y + s.hook.y) / 2 + (tendu ? 0 : 70);
      c.lineCap = "round";
      c.strokeStyle = "rgba(255,214,140,.28)";
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(tip.x, tip.y); c.quadraticCurveTo(cx, cy, s.hook.x, s.hook.y); c.stroke();
      c.strokeStyle = "#fff3d2";
      c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(tip.x, tip.y); c.quadraticCurveTo(cx, cy, s.hook.x, s.hook.y); c.stroke();
      // ce qui remonte au bout de la ligne
      if ((s.phase === "remonte" || s.phase === "carte") && s.remonte) {
        const r = img(s.remonte.src);
        if (pret(r)) {
          const u = Math.min(1, tp / 0.7);
          const sc = s.phase === "carte" ? 1 : 0.5 + 0.5 * easeOut(u);
          c.save();
          c.translate(s.hook.x, s.hook.y + s.remonte.h * 0.45 * sc);
          c.rotate(Math.sin(t * 5) * 0.08);
          // proportions de l'image respectées (la bouteille astrale est plus haute que large)
          const rw = s.remonte.w * sc, rh = r.naturalWidth ? rw * (r.naturalHeight / r.naturalWidth) : s.remonte.h * sc;
          c.drawImage(r, -rw / 2, -rh / 2, rw, rh);
          c.restore();
          if (Math.random() < dt * 20) gerbe(s.ps, s.hook.x + (Math.random() - 0.5) * s.remonte.w, s.hook.y + s.remonte.h * 0.4, 1, ["#ffe7a3", "#ffffff"], { vitesse: 60, taille: 6, vie: 0.8 });
        }
      }
      // hameçon-étoile
      if (pret(hamecon)) {
        const hw = 46, hh = (hw * hamecon.naturalHeight) / hamecon.naturalWidth;
        c.save();
        c.globalAlpha = s.hook.y > SURFACE + 20 && s.phase !== "remonte" ? 0.75 : 1;
        c.drawImage(hamecon, s.hook.x - hw / 2, s.hook.y - 4, hw, hh);
        c.restore();
      }
      // ça mord !
      if (s.phase === "ferrage") {
        const p = 1 + Math.sin(t * 10) * 0.08;
        c.save();
        c.translate(s.hook.x + 70, s.hook.y - 120);
        c.scale(p, p);
        c.fillStyle = "#ffd36b";
        c.shadowColor = "#ffd36b"; c.shadowBlur = 24;
        c.beginPath(); c.arc(0, 0, 36, 0, Math.PI * 2); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#3b1a6e";
        c.font = "bold 52px system-ui, sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("!", 0, 3);
        c.restore();
      }
      dessinerParticules(c, s.ps, dt);

      // curseur de la jauge de ferrage (sans re-rendu React)
      if (s.phase === "ferrage" && curseur.current) {
        const pos = tri((t - s.ferrageT0) * 0.62 * s.vitesse);
        curseur.current.style.left = `${pos * 100}%`;
      }
    };
    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, [changer]);

  const reste = etat.lancers.max - etat.lancers.faits;
  const plein = etat.creatures.length >= etat.maxCreatures;
  const enPeche = phase !== "repos" && phase !== "carte";

  const toucher = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const ph = S.current.phase;
    if (ph === "ferrage") { ferrer(); return; }
    if (ph !== "repos") return;
    if (plein) { toast("Ton Nébularium est plein : fusionne ou relâche des créatures avant de pêcher.", "erreur"); return; }
    if (reste <= 0) return;
    const [x, y] = pointScene(ev.currentTarget, ev);
    lancer(y > 560 ? x : undefined);
  };

  const scene = (
    <>
      <canvas ref={cv} className={`absolute inset-0 h-full w-full touch-none ${phase === "repos" && reste > 0 ? "cursor-pointer" : ""}`} onPointerDown={toucher} aria-label="Scène de pêche : touche la mer pour commencer à pêcher" />
      {/* créatures dans le Nébularium (les lancers restants sont sur l'icône Pêche du menu) */}
      <span className={`pe-verre pointer-events-none absolute left-2 top-2 rounded-full px-3 py-1 text-xs sm:left-3 sm:top-3 ${plein ? "text-[#ffb3c0]" : "text-ink-soft"}`}>
        {etat.creatures.length} / {etat.maxCreatures} créatures{plein ? " · Nébularium plein" : ""}
      </span>
      {/* invitation à toucher la mer */}
      {phase === "repos" && reste > 0 && !plein && (
        <button type="button" data-tuto="mer" onClick={() => lancer()} className="absolute left-[64%] top-[74%] flex h-[30%] w-[34%] -translate-x-1/2 -translate-y-1/2 items-center justify-center" aria-label="Commencer à pêcher">
          <span className="pe-onde left-1/2 top-1/2 h-24 w-24" />
          <span className="pe-onde left-1/2 top-1/2 h-24 w-24" style={{ animationDelay: ".9s" }} />
          {etat.tuto.fini && <Doigt className="left-[calc(50%-21px)] top-[calc(50%-4px)]" />}
          <span className="pe-verre absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold text-[#ffe7a3] sm:px-3 sm:text-sm">Touche la mer pour commencer à pêcher</span>
        </button>
      )}
      {phase === "repos" && (reste <= 0 || plein) && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="pe-verre pe-pop max-w-xs rounded-3xl p-5 text-center">
            {plein ? (
              <>
                <p className="font-display text-lg font-bold text-ink">Nébularium plein</p>
                <p className="mt-1 text-sm text-ink-soft">Fusionne ou relâche des créatures pour faire de la place.</p>
                <button type="button" onClick={() => aller("fusion")} className="pe-bouton pe-violet mt-3 rounded-full px-5 py-2 text-sm font-bold">Aller à l&apos;autel</button>
              </>
            ) : (
              <>
                <p className="font-display text-lg font-bold text-ink">Plus de lancers aujourd&apos;hui</p>
                <p className="mt-1 text-sm text-ink-soft">La mer se repose : 3 nouveaux lancers demain.</p>
                {etat.objets.ticket > 0 ? (
                  <button type="button" onClick={async () => { try { majEtat(await appel("ticket")); toast("Ticket utilisé : un lancer de plus !", "ok"); } catch (e) { toast((e as Error).message, "erreur"); } }} className="pe-bouton pe-or mt-3 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ICONE_OBJET.ticket} alt="" className="h-5 w-8 object-contain" /> Utiliser un ticket ({etat.objets.ticket})
                  </button>
                ) : (
                  <button type="button" onClick={() => aller("boutique:ticket")} className="pe-bouton pe-violet mt-3 rounded-full px-5 py-2 text-sm font-bold">Acheter un ticket de pêche</button>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {phase === "attente" && <Bulle texte={message || "Chut… quelque chose approche…"} />}
      {phase === "lance" && <Bulle texte="Et hop !" />}
      {phase === "fuite" && <Bulle texte="Oh non, elle s'est échappée…" />}
      {phase === "ferrage" && (
        <div data-tuto="ferrage" className="absolute inset-x-0 bottom-[5%] flex flex-col items-center gap-2 px-3">
          <p className="pe-pop pe-verre rounded-full px-4 py-1.5 text-center text-xs font-semibold text-[#ffe7a3] sm:text-sm">{message || "Ça mord ! Touche l'écran quand le curseur est dans la zone dorée"}</p>
          <div className="relative h-6 w-[min(520px,88%)] rounded-full border border-white/25 bg-[#120a28]/85 shadow-inner" onPointerDown={ferrer}>
            <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-[#ffd36b]/50 via-[#ffe7a3]/80 to-[#ffd36b]/50" style={{ left: `${(zone.c - zone.l / 2) * 100}%`, width: `${zone.l * 100}%` }} />
            <div className="absolute inset-y-0 rounded-full bg-white/80" style={{ left: `${(zone.c - zone.l / 6) * 100}%`, width: `${(zone.l / 3) * 100}%`, boxShadow: "0 0 14px #fff" }} />
            <div ref={curseur} className="absolute -top-2 h-10 w-1.5 -translate-x-1/2 rounded-full bg-[#ff9de6] shadow-[0_0_12px_#ff9de6]" />
          </div>
          <button type="button" data-tuto="ferrer" onClick={ferrer} className="pe-bouton pe-or rounded-full px-8 py-2 text-base font-bold">Ferrer !</button>
        </div>
      )}
    </>
  );

  // Appâts et canne : petits boutons, sous la scène (écran en hauteur) ou posés dessus (écran large)
  const console_ = (
    <div className="pe-verre flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-[20px] px-2 py-1.5">
      <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">Appât</span>
      {(["commun", "rare", "legendaire", ...((etat.objets.appat_givre || 0) > 0 ? ["givre"] as const : [])] as const).map((a) => {
        const nb = a === "commun" ? Infinity : etat.objets["appat_" + a] || 0;
        return (
          <button key={a} type="button" disabled={enPeche || nb <= 0} onClick={() => setAppat(a)} className={`pe-puce ${appat === a ? "pe-puce-on" : ""}`} title={`${cat.appats[a]?.nom} : ${cat.appats[a]?.texte}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICONE_OBJET["appat_" + a]} alt={cat.appats[a]?.nom} className="h-7 w-7 object-contain" />
            <span className="text-[11px] font-bold">{a === "commun" ? "∞" : nb}</span>
          </button>
        );
      })}
      {etat.cannes.length > 1 && (
        <>
          <span className="mx-1 h-6 w-px bg-white/15" />
          {etat.cannes.map((k) => (
            <button key={k} type="button" disabled={enPeche} onClick={async () => { try { majEtat(await appel("canne", { cle: k })); } catch (e) { toast((e as Error).message, "erreur"); } }} className={`pe-puce ${etat.canne === k ? "pe-puce-on" : ""}`} title={`Canne ${cat.cannes[k]?.nom}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ICONE_CANNE[k]} alt={`Canne ${cat.cannes[k]?.nom}`} className="h-7 w-7 object-contain" />
            </button>
          ))}
        </>
      )}
      <style>{`
        .pe-puce{display:flex;align-items:center;gap:.2rem;border-radius:9999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);padding:.15rem .5rem .15rem .2rem;color:#F5F1FF;transition:background .15s,transform .15s}
        .pe-puce:hover:not(:disabled){background:rgba(255,255,255,.12)}
        .pe-puce:disabled{opacity:.35}
        .pe-puce-on{border-color:rgba(255,231,163,.7);background:rgba(255,231,163,.14);box-shadow:0 0 14px rgba(255,211,107,.25)}
      `}</style>
    </div>
  );

  const surcouche = carte && phase === "carte" ? (
    <div className="flex h-full w-full items-center justify-center rounded-[22px] bg-[#0b0817]/55 backdrop-blur-[2px]">
      <CartePrise carte={carte} cat={cat} reste={reste} etat={etat} majEtat={majEtat} toast={toast} onFermer={() => { setCarte(null); S.current.remonte = null; changer("repos"); }} aller={aller} />
    </div>
  ) : null;

  return <DispositionScene scene={scene} console={phase === "repos" ? console_ : undefined} tuto="scene-peche" surcouche={surcouche} />;
}

function Bulle({ texte }: { texte: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[6%] flex justify-center px-3">
      <p className="pe-pop pe-verre rounded-full px-4 py-1.5 text-center text-xs text-ink sm:text-sm">{texte}</p>
    </div>
  );
}

function CartePrise({ carte, cat, reste, onFermer, aller, etat, majEtat, toast }: { carte: Carte; cat: Catalogue; reste: number; onFermer: () => void; aller: (o: string) => void; etat: Etat; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void }) {
  const couleur = carte.type === "creature" ? COULEUR_RARETE[carte.rarete] : carte.type === "tresor" ? "#ffd36b" : "#c9b8ff";
  const [relache, setRelache] = useState<"" | "confirme" | "fait">("");
  // déjà dans le Nébularium : combien de cette espèce (toutes formes), sans la nouvelle
  const meme = carte.type === "creature" ? etat.creatures.filter((c) => c.e === carte.e && c.id !== carte.id) : [];
  const relacher = async () => {
    if (carte.type !== "creature") return;
    if (relache !== "confirme") { setRelache("confirme"); return; }
    try { const n = await appel("relacher", { id: carte.id }); majEtat(n); setRelache("fait"); toast(`${carte.nom} est retournée dans la mer de nébuleuses (+${nombre(Number(n.resultat?.gain) || 0)} ✦)`, "ok"); onFermer(); }
    catch (e) { toast((e as Error).message, "erreur"); setRelache(""); }
  };
  return (
    <div className="pe-carte relative max-h-full w-full max-w-xs overflow-y-auto rounded-3xl border border-white/15 bg-gradient-to-b from-[#2a1659]/95 to-[#140b2c]/95 p-4 text-center shadow-2xl sm:p-5" style={{ boxShadow: `0 0 60px ${couleur}55` }}>
      {carte.type === "creature" && (
        <>
          {carte.nouvelleEspece && <p className="pe-pop mb-1 inline-block rounded-full bg-[#ffd36b] px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#3b1a6e]">Nouvelle espèce !</p>}
          <div className="relative mx-auto my-1 h-24 w-24 sm:h-32 sm:w-32">
            <span className="pe-halo absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${couleur}88, transparent 65%)` }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={srcCreature(carte.e, 1)} alt={carte.nom} className="pe-flotte relative h-full w-full object-contain" />
          </div>
          <p className="text-sm text-ink-soft">Tu as pêché</p>
          <h3 className="flex justify-center font-display text-xl font-bold text-ink sm:text-2xl">
            {etat.creatures.some((c) => c.id === carte.id)
              ? <NomCreature id={carte.id} nom={etat.creatures.find((c) => c.id === carte.id)!.nom} majEtat={majEtat} toast={toast} taille="h-5 w-5" />
              : carte.nom}
          </h3>
          <p className="mt-1 text-sm font-semibold" style={{ color: couleur }}>{NOMS_RARETE[carte.rarete]}{carte.parfait ? " · Ferrage parfait : niveau 2 !" : ""}</p>
          {!carte.nouvelleEspece && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-ink-soft">
              {meme.length ? <>Tu en as déjà <strong className="text-ink">{meme.length}</strong>{(() => { const ev = meme.filter((c) => c.s > 1).length; return ev ? ` (dont ${ev} évoluée${ev > 1 ? "s" : ""})` : ""; })()}</> : "Déjà dans ta collection"}
            </p>
          )}
        </>
      )}
      {carte.type === "tresor" && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SRC_TRESOR[carte.tresor]} alt={carte.nom} className="pe-flotte mx-auto my-1 h-24 w-24 object-contain sm:h-28 sm:w-28" />
          <p className="text-sm text-ink-soft">{carte.tresor === "chaussette" ? "Euh… tu as pêché" : "Un trésor !"}</p>
          <h3 className="font-display text-2xl font-bold text-ink">{carte.nom}</h3>
          {carte.objetNom && <p className="mt-1 text-sm text-[#ffe7a3]">Il contenait : {carte.objetNom}</p>}
        </>
      )}
      {carte.type === "echappee" && (
        <>
          <span className="mx-auto my-3 flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-[#c9b8ff]"><Icone nom="brume" className="h-10 w-10" /></span>
          <h3 className="font-display text-2xl font-bold text-ink">Elle s&apos;est échappée…</h3>
          <p className="mt-1 text-sm text-ink-soft">Elle reviendra rôder une autre fois.</p>
        </>
      )}
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#ffe7a3]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={POUSSIERE} alt="" className="h-5 w-5" /> +{nombre(carte.gain)} Poussière d&apos;étoile
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {carte.type === "creature" && (
          <button type="button" data-tuto="voir-nebularium" onClick={() => { onFermer(); aller("nebularium"); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-white/20">
            Voir au Nébularium
          </button>
        )}
        <button type="button" onClick={onFermer} className="pe-bouton pe-violet rounded-full px-5 py-2 text-sm font-bold">
          {reste > 0 ? "Pêcher encore" : "Continuer"}
        </button>
      </div>
      {carte.type === "creature" && etat.tuto.fini && etat.creatures.some((c) => c.id === carte.id) && (
        <button type="button" onClick={relacher} className={`mt-3 text-xs underline-offset-2 hover:underline ${relache === "confirme" ? "font-bold text-[#ffb3c0]" : "text-ink-soft/70"}`}>
          {relache === "confirme" ? "Confirmer : la relâcher dans la mer ?" : "La relâcher dans la mer"}
        </button>
      )}
    </div>
  );
}

function tri(x: number) {
  const f = x - Math.floor(x);
  return f < 0.5 ? f * 2 : 2 - f * 2;
}
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);

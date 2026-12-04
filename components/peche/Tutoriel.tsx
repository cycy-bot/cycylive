"use client";

// ============================================================
// PÊCHE AUX ÉTOILES — cinématique d'ouverture et tutoriel guidé
// ============================================================
// La première fois : une petite cinématique raconte l'histoire, puis
// Scintilla (la petite étoile) guide le joueur pas à pas : pêcher,
// s'occuper de sa créature, gagner des niveaux, récolter, acheter
// l'autel, fusionner, décorer, la collection et les missions.
// Chaque étape met en lumière l'élément à toucher ; le reste de la
// page est voilé et ne réagit pas, pour ne pas se perdre.

import { useCallback, useEffect, useRef, useState } from "react";
import { appel, signaler, type Etat } from "./api";
import { BoutonSon, CielEtoile, Doigt } from "./Ornements";
import { musique } from "./musique";

type Ctx = { etat: Etat; vue: string };
type Etape = {
  id: string;
  texte: string | ((c: Ctx) => string);
  cible?: string[];
  onglet?: string; // onglet à afficher si on reprend le tutoriel à cette étape
  suivant?: string; // bouton pour continuer (étape d'explication)
  don?: string; // cadeau donné par CycyBot en arrivant sur l'étape
  evenement?: string;
  pres?: boolean; // bulle juste à côté de l'élément (icônes en haut du jeu)
  bulle?: "haut" | "bas"; // place préférée de la bulle (elle va de l'autre côté si elle cacherait la main)
  main?: string[] | ((c: Ctx) => string[]); // où la main vient tapoter (par défaut : l'élément mis en lumière)
  quand?: (c: Ctx) => boolean;
  sauter?: (c: Ctx) => boolean;
};

// Dans les textes, **mot** s'affiche en gras doré (les mots importants, les objets à acheter…).
const ETAPES: Etape[] = [
  { id: "peche-lancer", onglet: "peche", cible: ["mer"], bulle: "haut", texte: "Bienvenue ! Je suis **Scintilla**. **Touche la mer** pour commencer à pêcher." },
  { id: "peche-ferrer", onglet: "peche", cible: ["scene-peche"], bulle: "haut", main: ["ferrer"], quand: (c) => c.etat.stats.prises >= 1, texte: "Quand ça mord, **touche l'écran** quand le curseur passe dans la **zone dorée**." },
  { id: "peche-carte", onglet: "peche", cible: ["voir-nebularium", "dock-nebularium"], bulle: "haut", quand: (c) => c.vue === "nebularium", texte: "Ton premier **Cométin** ! Va le voir dans ton **Nébularium**." },
  { id: "neb-calins", onglet: "nebularium", cible: ["scene-neb"], bulle: "haut", main: ["creature-guide"], texte: "**Touche ton Cométin** pour lui faire des câlins : chacun rapporte de la **Poussière d'étoile**. Fais-en **5** !" },
  { id: "neb-coeur", onglet: "nebularium", cible: ["scene-neb"], bulle: "haut", main: ["coeur-guide"], texte: "Et voici le **Cœur du Nébularium** ! Tape-le autant que tu veux : il rapporte de la **Poussière** et fait **grandir ton Nébularium**, ce qui **multiplie tous tes gains**." },
  { id: "neb-nourrir", onglet: "nebularium", cible: ["nourrir", "vignettes"], main: ["nourrir", "vignette-1"], bulle: "haut", texte: "Touche ton **Cométin**, puis donne-lui un **Biscuit** : une créature **heureuse** rapporte plus." },
  { id: "neb-ameliorer", onglet: "nebularium", cible: ["ameliorer", "vignettes"], main: ["ameliorer", "vignette-1"], bulle: "haut", texte: "Touche **Améliorer** : il monte de niveau et chaque câlin rapporte plus." },
  { id: "cadeau-cometes", onglet: "nebularium", don: "cometes", bulle: "haut", suivant: "Merci !", texte: "Cadeau : **2 Cométins** de plus ! Avec **3 créatures identiques**, tu peux les **fusionner**." },
  { id: "boutique-aller", cible: ["dock-boutique"], pres: true, quand: (c) => c.vue === "boutique", texte: "Pour faire évoluer tes créatures, il faut l'**Autel de l'Union**. Ouvre la **Boutique**." },
  { id: "boutique-autel", onglet: "boutique", cible: ["autel"], bulle: "bas", quand: (c) => c.etat.autel, texte: "Achète l'**Autel de l'Union**." },
  { id: "fusion-aller", cible: ["aller-autel"], pres: true, quand: (c) => c.vue === "fusion", texte: "Ton **Autel** est posé dans ton Nébularium : plus tard, il suffira de **le toucher** pour faire évoluer tes créatures ou en unir deux. Pour l'instant, touche **Faire évoluer**." },
  { id: "fusion-faire", onglet: "fusion", cible: ["fusionner", "fusion-groupe"], bulle: "bas", evenement: "fusion", texte: "Tes **3 Cométins** sont prêts : touche **Fusionner**." },
  { id: "fusion-fin", onglet: "fusion", cible: ["fusion-voir", "fusion-continuer"], bulle: "haut", evenement: "fusion-fin", texte: "Bravo, une **Comète** ! Retournons au **Nébularium**." },
  { id: "deco-mode", don: "cristaux", onglet: "nebularium", cible: ["outils", "dock-nebularium"], pres: true, evenement: "decorer", texte: "Cadeau : des **Cristaux** ! Touche le bouton **Aménager** pour décorer ton Nébularium." },
  { id: "deco-poser", onglet: "nebularium", cible: ["deco-cristaux"], bulle: "haut", evenement: "deco", texte: "Touche les **Cristaux** pour les poser sur l'îlot." },
  { id: "deco-placer", onglet: "nebularium", cible: ["zone-neb"], bulle: "haut", main: ["decorer"], evenement: "decorer-fin", texte: "Fais **glisser les Cristaux** où tu veux sur le sol, puis touche **Terminer**, en bas à droite." },
  { id: "collection", cible: ["dock-collection"], pres: true, quand: (c) => c.vue === "collection", texte: "Ta **Collection** garde toutes tes découvertes. Jette un œil !" },
  { id: "gestion", onglet: "nebularium", cible: ["barre-gestion"], bulle: "haut", suivant: "Compris !", texte: "En bas, **Mon Nébularium** : ton niveau, ce que rapportent le **Cœur** et tes **créatures**, et tout ce que tu peux **améliorer**." },
  { id: "missions", cible: ["hud-missions"], pres: true, evenement: "missions", texte: "Tes **Missions** : la **Principale** (l'Histoire) te guide pas à pas, et les **Quotidiennes** offrent un **cadeau sur Discord**." },
  { id: "fin", don: "fin", bulle: "haut", suivant: "À moi de jouer !", texte: "Tu sais tout ! **+100 Poussière** pour bien commencer. Tu as **3 lancers par jour**, et des **Tickets de pêche** à la boutique pour pêcher plus. Bonne pêche !" },
];

// Reprise après un rechargement : certaines étapes n'ont de sens qu'au moment où elles arrivent
function reprise(id: string, etat: Etat): string {
  if (id === "intro" || id === "") return "intro";
  if (id === "peche-ferrer" || id === "peche-carte") return etat.stats.prises >= 1 ? "neb-choisir" : "peche-lancer";
  if (id === "neb-calins-info") return "neb-nourrir";
  if (id === "neb-recolter") return "cadeau-cometes";
  if (id === "deco-don") return "deco-mode";
  if (id === "deco-fin") return "deco-placer";
  if (id === "collection-info") return "missions";
  if (id === "missions-info") return "fin";
  if (id === "fusion-faire" || id === "fusion-fin") return etat.stats.fusions >= 1 ? "deco-don" : etat.autel ? "fusion-aller" : "boutique-aller";
  return ETAPES.some((e) => e.id === id) ? id : "peche-lancer";
}

// Pour « revoir le tutoriel » : les mêmes étapes, sans cadeaux ni actions à faire
function texteRevoir(e: Etape, c: Ctx): string {
  const t = typeof e.texte === "function" ? e.texte(c) : e.texte;
  if (e.id === "fin") return "Et voilà, tu sais tout ! Tu as **3 lancers par jour**, et des **Tickets de pêche** à la boutique pour pêcher plus. Bonne pêche !";
  if (e.id === "cadeau-cometes") return "Avec **3 créatures identiques**, tu peux les **fusionner** pour qu'elles évoluent.";
  return t.replace(/^Cadeau : [^!]*! /, "").replace(/^Ton premier \*\*Cométin\*\* ! /, "").replace(/Tes \*\*3 Cométins\*\*/g, "Tes **3 créatures identiques**").replace(/ton \*\*Cométin\*\*/gi, "ta **créature**").replace(/il monte de niveau/, "elle monte de niveau");
}

/**
 * revoir = la visite guidée à revoir depuis les réglages : la cinématique, puis chaque étape expliquée,
 * avec un bouton « Suivant ». Rien n'est enregistré ni donné, et la partie n'est pas touchée.
 */
export default function Tutoriel({ etat, majEtat, vue, aller, onFin, revoir = false }: { etat: Etat; majEtat: (e: Etat) => void; vue: string; aller: (o: string) => void; onFin: () => void; revoir?: boolean }) {
  const [id, setId] = useState(() => (revoir ? "intro" : reprise(etat.tuto.etape, etat)));
  const [cinema, setCinema] = useState(id === "intro");
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [place, setPlace] = useState<{ v: "haut" | "bas"; h: "centre" | "gauche" | "droite" } | React.CSSProperties>({ v: "haut", h: "centre" });
  const calins = useRef(0);
  const [nbCalins, setNbCalins] = useState(0);
  const coeurs = useRef(0);
  const [nbCoeurs, setNbCoeurs] = useState(0);
  const bulle = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const ctx = useRef<Ctx>({ etat, vue });
  ctx.current = { etat, vue };
  const i = ETAPES.findIndex((e) => e.id === id);
  const etape = i >= 0 ? ETAPES[i] : null;

  const enregistrer = useCallback(async (e: Etape) => {
    if (revoir) return;
    try { majEtat(await appel("tuto", { etape: e.id, ...(e.don ? { don: e.don } : {}) })); } catch { /* on continue quand même */ }
  }, [majEtat]);

  const aller_a = useCallback((nid: string) => {
    let k = ETAPES.findIndex((e) => e.id === nid);
    while (!revoir && k >= 0 && k < ETAPES.length - 1 && ETAPES[k].sauter?.(ctx.current)) k++;
    const e = ETAPES[k];
    if (!e) return;
    setId(e.id);
    enregistrer(e);
  }, [enregistrer, revoir]);

  const avancer = useCallback(() => {
    const k = ETAPES.findIndex((e) => e.id === id);
    if (k < 0) return;
    if (k >= ETAPES.length - 1) { setId("termine"); return; }
    aller_a(ETAPES[k + 1].id);
  }, [id, aller_a]);

  // Au démarrage (ou à la reprise) : le bon onglet, et l'étape enregistrée
  useEffect(() => {
    if (etape?.onglet && etape.onglet !== vue) aller(etape.onglet);
    if (etape && etat.tuto.etape !== etape.id && !revoir) enregistrer(etape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Conditions remplies (prise faite, onglet ouvert, autel acheté…)
  useEffect(() => {
    if (revoir || cinema || !etape?.quand) return;
    if (etape.quand({ etat, vue })) avancer();
  }, [etat, vue, etape, cinema, avancer]);

  // Raté pendant le tutoriel : on revient à « lancer la ligne »
  useEffect(() => {
    if (revoir) return;
    const ecoute = (ev: Event) => {
      const d = (ev as CustomEvent).detail as { type: string; phase?: string; action?: string };
      const e = ETAPES.find((x) => x.id === id);
      if (!e) return;
      if (d.type === "peche") {
        if (id === "peche-lancer" && (d.phase === "lance" || d.phase === "attente")) avancer();
        if (id === "peche-ferrer" && d.phase === "carte" && ctx.current.etat.stats.prises < 1) setId("peche-lancer");
        return;
      }
      if (d.type === "coeur") {
        coeurs.current++;
        setNbCoeurs(coeurs.current);
        if (id === "neb-coeur" && coeurs.current >= 8) avancer();
        return;
      }
      if (d.type === "calin") {
        calins.current++;
        setNbCalins(calins.current);
        if (id === "neb-calins" && calins.current >= 5) avancer();
        return;
      }
      if (d.type === "soin") {
        if (id === "neb-nourrir" && d.action === "nourrir") avancer();
        if (id === "neb-ameliorer" && (d.action === "ameliorer" || d.action === "elixir")) avancer();
        return;
      }
      if (e.evenement && e.evenement === d.type) avancer();
    };
    window.addEventListener("pe-evenement", ecoute);
    return () => window.removeEventListener("pe-evenement", ecoute);
  }, [id, avancer, revoir]);

  // Visite guidée : on montre chaque endroit (le bon onglet, la fiche d'une créature, l'atelier Aménager…)
  useEffect(() => {
    if (!revoir || cinema || !etape) return;
    if (etape.onglet && etape.onglet !== ctx.current.vue) aller(etape.onglet);
    const premiere = ctx.current.etat.creatures[0];
    if ((etape.id === "neb-nourrir" || etape.id === "neb-ameliorer") && premiere) setTimeout(() => signaler("voir-creature", { id: premiere.id }), 80);
    if (etape.id === "deco-poser") setTimeout(() => signaler("amenager", { quoi: "decorer" }), 80);
    if (etape.id === "collection" || etape.id === "cadeau-cometes" || etape.id === "neb-coeur") setTimeout(() => signaler("amenager", { quoi: "fin" }), 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, cinema]);

  // Pendant le tutoriel, la page ne bouge plus (sur tablette, le moindre glissé la faisait défiler)
  useEffect(() => {
    const h = document.documentElement, b = document.body;
    const avant = [h.style.overflow, b.style.overflow, h.style.overscrollBehavior, b.style.overscrollBehavior];
    h.style.overflow = "hidden"; b.style.overflow = "hidden"; h.style.overscrollBehavior = "none"; b.style.overscrollBehavior = "none";
    return () => { [h.style.overflow, b.style.overflow, h.style.overscrollBehavior, b.style.overscrollBehavior] = avant; };
  }, []);

  // Suivi de l'élément mis en lumière et de la main (sans jamais faire défiler la page)
  useEffect(() => {
    if (cinema || !etape) return;
    let raf = 0;
    let placee = "";
    const trouver = (liste: string[]) => {
      for (const c of liste) {
        const el = [...document.querySelectorAll<HTMLElement>(`[data-tuto="${c}"]`)].find((x) => x.offsetParent !== null);
        if (el) return el;
      }
      return null;
    };
    const suivre = () => {
      raf = requestAnimationFrame(suivre);
      const el = trouver(etape.cible || []);
      const b = el?.getBoundingClientRect() || null;
      setRect((r) => (!b ? null : r && Math.abs(r.x - b.x) < 1 && Math.abs(r.y - b.y) < 1 && Math.abs(r.width - b.width) < 1 && Math.abs(r.height - b.height) < 1 ? r : b));
      // la main tapote l'endroit à toucher
      const cibles = etape.suivant || revoir ? [] : typeof etape.main === "function" ? etape.main(ctx.current) : etape.main || etape.cible || [];
      const m = cibles.length ? trouver(cibles) : null;
      const mb = m?.getBoundingClientRect();
      if (main.current) {
        if (mb && mb.width > 0) {
          main.current.style.opacity = "1";
          main.current.style.transform = `translate(${mb.x + mb.width / 2 - 21}px, ${mb.y + mb.height / 2 - 3}px)`;
        } else main.current.style.opacity = "0";
      }
      // la bulle choisit une fois pour toutes, en haut ou en bas, le côté où elle ne cache pas la main
      // (recalculée seulement si l'élément à toucher change, ex. le menu Aménager qui s'ouvre)
      const quoi = m?.dataset.tuto || (cibles.length ? "" : "aucun");
      if (quoi && placee !== quoi && (mb || !cibles.length)) {
        placee = quoi;
        const cadre = document.querySelector(".pe-cadre")?.getBoundingClientRect();
        const pref = etape.bulle || "haut";
        if (cadre && mb && etape.pres) {
          // juste sous l'élément (ou au-dessus s'il n'y a pas la place), du même côté que lui
          const hB = bulle.current?.offsetHeight || 120;
          const v: React.CSSProperties = mb.bottom + 12 + hB < cadre.bottom - 84 ? { top: mb.bottom + 12 } : { top: Math.max(cadre.top + 8, mb.top - 12 - hB) };
          const droite = mb.left + mb.width / 2 > cadre.left + cadre.width / 2;
          const lB = Math.min(window.innerWidth * 0.94, 432);
          const x = droite ? Math.min(cadre.right - 8, mb.right + 8) - lB : Math.max(cadre.left + 8, mb.left - 8);
          setPlace({ ...v, left: Math.max(8, Math.min(window.innerWidth - lB - 8, x)) });
        } else if (cadre && mb) {
          // essaie : le côté préféré au centre, puis sur les bords, puis l'autre côté ; garde la première place qui ne cache pas la main
          const hB = bulle.current?.offsetHeight || 120, lB = Math.min(window.innerWidth * 0.94, 432);
          const ys = { haut: [cadre.top + 58, cadre.top + 58 + hB], bas: [cadre.bottom - 84 - hB, cadre.bottom - 84] };
          const xs = { centre: [cadre.left + cadre.width / 2 - lB / 2, cadre.left + cadre.width / 2 + lB / 2], gauche: [cadre.left + 12, cadre.left + 12 + lB], droite: [cadre.right - 12 - lB, cadre.right - 12] };
          const libre = (v: "haut" | "bas", h: "centre" | "gauche" | "droite") => ys[v][1] < mb.top - 16 || ys[v][0] > mb.bottom + 16 || xs[h][1] < mb.left - 16 || xs[h][0] > mb.right + 16;
          const autre = pref === "haut" ? "bas" : "haut";
          const essais = [[pref, "centre"], [pref, "gauche"], [pref, "droite"], [autre, "centre"], [autre, "gauche"], [autre, "droite"]] as const;
          const ok = essais.find(([v, h]) => libre(v, h)) || essais[0];
          setPlace({ v: ok[0], h: ok[1] });
        } else setPlace({ v: pref, h: "centre" });
      }
    };
    raf = requestAnimationFrame(suivre);
    return () => cancelAnimationFrame(raf);
  }, [etape, cinema, revoir]);

  const passer = async () => {
    setId("termine");
    if (revoir) return;
    try { majEtat(await appel("tuto", { passer: true })); } catch { /* rien */ }
  };

  useEffect(() => { if (id === "termine") { if (revoir) { signaler("amenager", { quoi: "fin" }); aller("nebularium"); } onFin(); } }, [id, onFin, revoir, aller]);

  if (cinema) return <Cinematique fin={() => { setCinema(false); aller("peche"); aller_a("peche-lancer"); }} />;
  if (!etape || (etat.tuto.fini && id !== "fin" && !revoir)) return null;

  let texte = revoir ? texteRevoir(etape, { etat, vue }) : typeof etape.texte === "function" ? etape.texte({ etat, vue }) : etape.texte;
  if (!revoir && etape.id === "neb-calins" && nbCalins > 0) texte += ` (${Math.min(5, nbCalins)}/5)`;
  if (!revoir && etape.id === "neb-coeur") texte += ` (${Math.min(8, nbCoeurs)}/8)`;
  const explication = revoir || !!etape.suivant;
  const m = 8;
  const trou = rect ? { x: rect.x - m, y: rect.y - m, w: rect.width + m * 2, h: rect.height + m * 2 } : null;
  const cadre = typeof document !== "undefined" ? document.querySelector(".pe-cadre")?.getBoundingClientRect() : null;
  const style: React.CSSProperties = !("v" in place) ? place : {
    ...(place.v === "haut" ? { top: cadre ? cadre.top + 58 : 12 } : { bottom: cadre ? window.innerHeight - cadre.bottom + 84 : 12 }),
    ...(place.h === "centre" || !cadre ? { left: "50%", transform: "translateX(-50%)" } : place.h === "gauche" ? { left: cadre.left + 12 } : { right: window.innerWidth - cadre.right + 12 }),
  };
  const bloque = "pointer-events-auto absolute touch-none bg-transparent";

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] touch-none" aria-live="polite">
      {/* voile et zone mise en lumière : seul l'élément à toucher répond */}
      {trou && explication && <div className="pointer-events-auto absolute inset-0 touch-none" />}
      {trou ? (
        <>
          <div className="pe-trou absolute rounded-2xl" style={{ left: trou.x, top: trou.y, width: trou.w, height: trou.h }} />
          <div className={bloque} style={{ left: 0, top: 0, right: 0, height: Math.max(0, trou.y) }} />
          <div className={bloque} style={{ left: 0, top: trou.y + trou.h, right: 0, bottom: 0 }} />
          <div className={bloque} style={{ left: 0, top: trou.y, width: Math.max(0, trou.x), height: trou.h }} />
          <div className={bloque} style={{ left: trou.x + trou.w, top: trou.y, right: 0, height: trou.h }} />
        </>
      ) : explication ? (
        <div className="pointer-events-auto absolute inset-0 touch-none bg-[#080414]/55" />
      ) : null}

      {/* la main */}
      <div ref={main} className="absolute left-0 top-0 opacity-0 transition-opacity duration-300" style={{ willChange: "transform" }}>
        <Doigt className="left-0 top-0" />
      </div>

      {/* Scintilla */}
      <div ref={bulle} className="pe-guide pointer-events-auto absolute w-[min(94vw,27rem)]" style={style} key={etape.id}>
        <div className="relative rounded-[22px] border border-[#ffe7a3]/35 bg-gradient-to-br from-[#33196b]/95 via-[#22114a]/95 to-[#170c35]/95 p-3 pl-[4.6rem] shadow-2xl" style={{ boxShadow: "0 12px 40px rgba(0,0,0,.55), 0 0 30px rgba(255,211,107,.12)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/creatures/scintil-2.webp" alt="" className="absolute -left-2 -top-5 h-[4.6rem] w-[4.6rem] object-contain drop-shadow-[0_0_14px_rgba(255,220,120,.6)]" />
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffe7a3]">Scintilla</p>
            <div className="ml-auto flex gap-[3px]" aria-label={`Étape ${i + 1} sur ${ETAPES.length}`}>
              {ETAPES.map((_, k) => <span key={k} className={`h-1 rounded-full ${k < i ? "w-1.5 bg-[#ffe7a3]/70" : k === i ? "w-3 bg-[#ffe7a3]" : "w-1.5 bg-white/15"}`} />)}
            </div>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-ink/90 sm:text-sm">{riche(texte)}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button type="button" onClick={passer} className="text-[11px] text-ink-soft/55 underline hover:text-ink-soft">{revoir ? "Quitter" : "Passer le tutoriel"}</button>
            {revoir ? (
              <span className="flex items-center gap-1.5">
                {i > 0 && <button type="button" onClick={() => setId(ETAPES[i - 1].id)} className="rounded-full bg-white/10 px-3 py-1.5 text-sm text-ink hover:bg-white/20">Précédent</button>}
                <button type="button" onClick={() => { if (i >= ETAPES.length - 1) setId("termine"); else setId(ETAPES[i + 1].id); }} className="pe-bouton pe-or rounded-full px-4 py-1.5 text-sm font-bold">{i >= ETAPES.length - 1 ? "Terminer" : "Suivant"}</button>
              </span>
            ) : etape.suivant ? (
              <button type="button" onClick={() => { if (etape.id === "fin") setId("termine"); else avancer(); }} className="pe-bouton pe-or rounded-full px-4 py-1.5 text-sm font-bold">
                {etape.suivant}
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-[#ffe7a3]/80">À toi !</span>
            )}
          </div>
        </div>
      </div>
      <style>{`
        .pe-trou{box-shadow:0 0 0 200vmax rgba(8,4,20,.58),0 0 0 2px #ffe7a3,0 0 22px 4px rgba(255,211,107,.4)}
        .pe-guide{animation:pe-guide .3s ease-out both}
        @keyframes pe-guide{from{opacity:0}to{opacity:1}}
      `}</style>
    </div>
  );
}

// ── Cinématique d'ouverture ─────────────────────────────────

type Plan = { fond?: string; texteEnBas?: boolean; barque?: boolean; ombres?: boolean; texte: string; duree: number; zoom: string };
const PLANS: Plan[] = [
  { texte: "Au-delà de la dernière étoile du ciel…", duree: 4200, zoom: "pe-kb-1" },
  { fond: "/peche/fonds/peche.webp", texte: "…s'étend la Mer de nébuleuses, un océan de nuages où naissent des créatures faites de lumière.", duree: 6200, zoom: "pe-kb-2" },
  { fond: "/peche/fonds/peche.webp", ombres: true, texte: "Méduses scintillantes, comètes vivantes, dragons de constellations… Elles rôdent sous la surface, en attendant qu'on vienne les chercher.", duree: 6800, zoom: "pe-kb-3" },
  { fond: "/peche/themes/nebuleuse.webp", texte: "Au-dessus des nuages flotte le Nébularium, une bulle de verre où elles aiment vivre. Mais depuis bien longtemps, elle est vide…", duree: 6800, zoom: "pe-kb-4" },
  { fond: "/peche/fonds/peche.webp", barque: true, texteEnBas: true, texte: "Ce soir, la barque-croissant t'attend. Une canne, une lanterne… et tout un ciel à explorer.", duree: 6200, zoom: "pe-kb-5" },
];

export function Cinematique({ fin }: { fin: () => void }) {
  const [n, setN] = useState(0);
  // sa propre musique, plus ample ; celle du jeu revient en fondu à la fin
  useEffect(() => { musique.jouer("cinema"); return () => musique.jouer("jeu"); }, []);
  const titre = n >= PLANS.length;
  useEffect(() => {
    if (titre) return;
    const t = setTimeout(() => setN((x) => x + 1), PLANS[n].duree);
    return () => clearTimeout(t);
  }, [n, titre]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") fin(); };
    window.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; };
  }, [fin]);
  const p = PLANS[Math.min(n, PLANS.length - 1)];
  return (
    <div className="pe-cine fixed inset-0 z-[100] touch-none overflow-hidden overscroll-none bg-black text-ink" style={{ fontFamily: "var(--font-peche), Georgia, serif" }} onPointerDown={() => musique.demarrer()} onClick={() => !titre && setN((x) => x + 1)}>
      {!titre && (
        <div key={n} className="pe-plan absolute inset-0">
          {p.fond && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.fond} alt="" className={`absolute inset-0 h-full w-full object-cover ${p.zoom}`} style={{ animationDuration: `${p.duree + 1200}ms` }} />
          )}
          {p.ombres && ["meduzaline-2", "comete-3", "draconis-3"].map((c, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c} src={`/peche/creatures/${c}.webp`} alt="" className="pe-ombre absolute w-[18vw] max-w-[260px]" style={{ top: `${58 + k * 11}%`, animationDelay: `${k * 900}ms`, animationDirection: k % 2 ? "reverse" : "normal" }} />
          ))}
          {p.barque && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/peche/scene/barque.webp" alt="" className="pe-barque absolute left-1/2 top-[52%] w-[38vw] max-w-[520px]" />
          )}
          <CielEtoile densite={p.fond ? 0.6 : 1.4} />
          <div className={`absolute inset-0 ${p.texteEnBas ? "bg-gradient-to-t from-black/75 via-transparent to-transparent" : "bg-[radial-gradient(ellipse_70%_45%_at_50%_50%,rgba(0,0,0,.55),transparent_75%)]"}`} />
          <p className={`pe-texte absolute inset-x-0 mx-auto max-w-3xl px-8 text-center text-2xl italic leading-snug text-[#f8efff] sm:text-3xl md:text-4xl ${p.texteEnBas ? "bottom-[13vh]" : "top-1/2 -translate-y-1/2"}`} style={{ textShadow: "0 2px 24px rgba(0,0,0,.85)" }}>
            {p.texte.split(" ").map((m, k) => (
              <span key={k}><span className="pe-mot" style={{ animationDelay: `${600 + k * 70}ms` }}>{m}</span> </span>
            ))}
          </p>
        </div>
      )}
      {titre && (
        <div className="pe-titre absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/fonds/peche.webp" alt="" className="pe-kb-titre absolute inset-0 h-full w-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,#000_75%)]" />
          <CielEtoile densite={1.2} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/scene/hamecon.webp" alt="" className="pe-flotte relative mb-4 h-16 w-16 drop-shadow-[0_0_24px_rgba(255,220,120,.8)]" />
          <p className="pe-sous relative text-sm uppercase tracking-[0.5em] text-[#e9d5ff]/80" style={{ fontFamily: "system-ui, sans-serif" }}>Cycy présente</p>
          <div className="relative mt-3">
            <span className="pe-grand-lueur" aria-hidden />
            <h1 className="pe-grand relative text-5xl font-semibold sm:text-7xl md:text-8xl">La Pêche aux étoiles</h1>
          </div>
          <button type="button" onClick={fin} className="pe-commencer pe-bouton relative mt-10 rounded-full border border-[#ffe7a3]/60 bg-[#ffe7a3]/10 px-8 py-3 text-lg tracking-wide text-[#ffe7a3] backdrop-blur hover:bg-[#ffe7a3]/20" style={{ fontFamily: "system-ui, sans-serif" }}>
            Commencer l&apos;aventure
          </button>
        </div>
      )}
      {/* bandes de cinéma */}
      <div className="pe-bande absolute inset-x-0 top-0 h-[9vh] bg-black" />
      <div className="pe-bande absolute inset-x-0 bottom-0 h-[9vh] bg-black" />
      <div className="absolute left-4 top-[calc(9vh+0.75rem)] z-10" onClick={(e) => e.stopPropagation()} style={{ fontFamily: "system-ui, sans-serif" }}>
        <BoutonSon />
      </div>
      {!titre && (
        <button type="button" onClick={(e) => { e.stopPropagation(); fin(); }} className="absolute right-4 top-[calc(9vh+0.75rem)] rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/80 backdrop-blur hover:bg-white/20" style={{ fontFamily: "system-ui, sans-serif" }}>
          Passer l&apos;introduction
        </button>
      )}
      <style>{`
        .pe-cine{animation:pe-fondu-in 1.2s ease both}
        @keyframes pe-fondu-in{from{opacity:0}to{opacity:1}}
        .pe-etoiles{background-image:radial-gradient(1.5px 1.5px at 12% 22%,#fff,transparent),radial-gradient(1px 1px at 32% 68%,#fde7ff,transparent),radial-gradient(1.5px 1.5px at 58% 18%,#fff6d8,transparent),radial-gradient(1px 1px at 77% 44%,#fff,transparent),radial-gradient(1.5px 1.5px at 88% 82%,#e9d5ff,transparent),radial-gradient(1px 1px at 22% 88%,#fff,transparent),radial-gradient(1px 1px at 45% 40%,#fff,transparent),radial-gradient(1.5px 1.5px at 66% 76%,#fff,transparent),radial-gradient(1px 1px at 92% 12%,#fff,transparent),radial-gradient(1px 1px at 5% 50%,#fff,transparent);background-size:420px 420px;animation:pe-scintille 4s ease-in-out infinite alternate}
        @keyframes pe-scintille{from{opacity:.5}to{opacity:1}}
        .pe-plan{animation:pe-plan 1.4s ease both}
        @keyframes pe-plan{from{opacity:0}to{opacity:1}}
        .pe-kb-1,.pe-kb-2,.pe-kb-3,.pe-kb-4,.pe-kb-5,.pe-kb-titre{animation-timing-function:linear;animation-fill-mode:both}
        .pe-kb-2{animation-name:pe-kb-2}@keyframes pe-kb-2{from{transform:scale(1.25) translateY(-6%)}to{transform:scale(1.08) translateY(0)}}
        .pe-kb-3{animation-name:pe-kb-3}@keyframes pe-kb-3{from{transform:scale(1.35) translate(4%,-10%)}to{transform:scale(1.5) translate(-3%,-14%)}}
        .pe-kb-4{animation-name:pe-kb-4}@keyframes pe-kb-4{from{transform:scale(1.02)}to{transform:scale(1.16)}}
        .pe-kb-5{animation-name:pe-kb-5}@keyframes pe-kb-5{from{transform:scale(1.15) translateX(3%)}to{transform:scale(1.05) translateX(-2%)}}
        .pe-kb-titre{animation:pe-kb-4 20s linear both}
        .pe-ombre{left:-25vw;filter:brightness(.08) saturate(0);opacity:.4;animation:pe-ombre 7s ease-in-out both;will-change:transform}
        @keyframes pe-ombre{from{transform:translateX(0) translateY(0)}50%{transform:translateX(70vw) translateY(-12px)}to{transform:translateX(140vw) translateY(6px)}}
        .pe-barque{transform:translate(-50%,-50%);animation:pe-barque 4s ease-in-out infinite;filter:drop-shadow(0 0 30px rgba(255,220,160,.35))}
        @keyframes pe-barque{0%,100%{transform:translate(-50%,-50%) rotate(-2deg)}50%{transform:translate(-50%,-54%) rotate(2deg)}}
        .pe-mot{display:inline-block;opacity:0;filter:blur(6px);transform:translateY(8px);animation:pe-mot .9s ease forwards}
        @keyframes pe-mot{to{opacity:1;filter:blur(0);transform:none}}
        .pe-bande{animation:pe-bande 1.6s cubic-bezier(.6,0,.2,1) both}
        @keyframes pe-bande{from{height:50vh}to{height:9vh}}
        .pe-grand{background:linear-gradient(100deg,#ffe7a3 0%,#fff 22%,#f6c4ff 45%,#ffd36b 60%,#fff 78%,#ffe7a3 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;will-change:transform,opacity;animation:pe-grand-in 1.8s cubic-bezier(.2,.8,.2,1) both,pe-brille 6s linear 1.8s infinite}
        .pe-grand-lueur{position:absolute;inset:-20% -10%;background:radial-gradient(ellipse at center,rgba(255,211,107,.22),transparent 65%);animation:pe-plan 2s ease .4s both;pointer-events:none}
        @keyframes pe-grand-in{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
        @keyframes pe-brille{from{background-position:0% 0}to{background-position:250% 0}}
        .pe-sous{animation:pe-plan 1.6s ease .3s both}
        .pe-commencer{animation:pe-plan 1.2s ease 2.2s both}
      `}</style>
    </div>
  );
}

/** **mot** → gras doré : les mots importants ressortent dans les bulles de Scintilla. */
function riche(t: string) {
  return t.split(/(\*\*[^*]+\*\*)/).map((m, k) =>
    m.startsWith("**") ? <strong key={k} className="font-bold text-[#ffe7a3]">{m.slice(2, -2)}</strong> : <span key={k}>{m}</span>,
  );
}

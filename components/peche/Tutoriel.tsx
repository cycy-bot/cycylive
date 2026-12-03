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
import { appel, type Etat } from "./api";

type Ctx = { etat: Etat; onglet: string };
type Etape = {
  id: string;
  texte: string | ((c: Ctx) => string);
  cible?: string[];
  onglet?: string; // onglet à afficher si on reprend le tutoriel à cette étape
  suivant?: string; // bouton pour continuer (étape d'explication)
  don?: string; // cadeau donné par CycyBot en arrivant sur l'étape
  evenement?: string;
  quand?: (c: Ctx) => boolean;
  sauter?: (c: Ctx) => boolean;
};

const ETAPES: Etape[] = [
  { id: "peche-lancer", onglet: "peche", cible: ["lancer"], texte: "Bienvenue à bord ! Je suis Scintilla, je vais te montrer comment tout fonctionne. Pour commencer, touche « Lancer la ligne »." },
  { id: "peche-ferrer", onglet: "peche", cible: ["ferrer"], quand: (c) => c.etat.stats.prises >= 1, texte: "Une silhouette rôde sous les nuages… Quand ça mord, appuie sur « Ferrer ! » au moment où le curseur passe dans la zone dorée. Au centre, c'est un ferrage parfait !" },
  { id: "peche-carte", onglet: "peche", cible: ["voir-nebularium"], quand: (c) => c.onglet === "nebularium", texte: "Bravo, ton tout premier Cométin ! Chaque nouvelle espèce rejoint ta collection. Allons l'installer dans le Nébularium." },
  { id: "neb-choisir", onglet: "nebularium", cible: ["vignettes"], evenement: "choisie", texte: "Voici le Nébularium, la bulle où vivent tes créatures. Touche ton Cométin, dans la bulle ou juste ici, pour t'en occuper." },
  { id: "neb-soins", onglet: "nebularium", cible: ["soins", "vignettes"], evenement: "soins-faits", texte: "Chaque créature a 3 jauges : Satiété, Joie et Éclat. Donne-lui un biscuit, joue avec elle et brosse-la : elle gagne de l'XP et monte de niveau." },
  { id: "neb-elixir", onglet: "nebularium", cible: ["elixir", "vignettes"], evenement: "elixir", sauter: (c) => !(c.etat.objets.elixir > 0), texte: "Je t'ai glissé un Élixir de nébuleuse dans ton sac : il donne beaucoup d'XP d'un coup. Essaie-le !" },
  { id: "neb-recolter", onglet: "nebularium", cible: ["recolter"], evenement: "recolte", sauter: (c) => c.etat.creatures.reduce((t, x) => t + x.res, 0) < 1, texte: "Tu vois l'étoile dorée au-dessus d'elle ? Les créatures heureuses produisent de la Poussière d'étoile, la monnaie du jeu. Récolte-la !" },
  { id: "cadeau-cometes", onglet: "nebularium", don: "cometes", suivant: "Merci Scintilla !", texte: "Tiens, un cadeau : deux autres Cométins ! Tu en as maintenant trois identiques… Et trois créatures identiques peuvent fusionner pour évoluer." },
  { id: "boutique-aller", cible: ["onglet-boutique"], quand: (c) => c.onglet === "boutique", texte: "Pour fusionner, il faut l'Autel de fusion. Direction la boutique !" },
  { id: "boutique-autel", onglet: "boutique", cible: ["autel"], quand: (c) => c.etat.autel, texte: "Achète l'Autel de fusion avec ta Poussière d'étoile. Ici, tu trouveras aussi de la nourriture, des appâts, des cannes, des décorations et des thèmes." },
  { id: "fusion-aller", cible: ["onglet-fusion"], quand: (c) => c.onglet === "fusion", texte: "L'autel est à toi ! Allons l'essayer." },
  { id: "fusion-faire", onglet: "fusion", cible: ["fusionner", "fusion-groupe"], evenement: "fusion", texte: "Choisis tes trois Cométins, puis touche « Fusionner »." },
  { id: "fusion-fin", onglet: "fusion", cible: ["fusion-continuer"], evenement: "fusion-fin", texte: "Magnifique ! Ton Cométin a évolué en Comète. Plus une créature évolue, plus elle est belle… et plus elle produit de Poussière !" },
  { id: "deco-don", don: "cristaux", cible: ["onglet-nebularium"], quand: (c) => c.onglet === "nebularium", texte: "Dernière chose : je t'offre des Cristaux pour décorer ton Nébularium. Retournons-y !" },
  { id: "deco-mode", onglet: "nebularium", cible: ["decorer"], evenement: "decorer", texte: "Touche « Décorer »." },
  { id: "deco-poser", onglet: "nebularium", cible: ["deco-cristaux"], evenement: "deco", texte: "Touche les Cristaux pour les poser, puis fais-les glisser où tu veux sur l'îlot. Certaines décorations donnent même des bonus !" },
  { id: "deco-fin", onglet: "nebularium", cible: ["decorer"], evenement: "decorer-fin", texte: "Joli ! Tu peux encore les déplacer. Touche « Terminer » quand c'est parfait." },
  { id: "collection", cible: ["onglet-collection"], quand: (c) => c.onglet === "collection", texte: "Ta Collection garde toutes tes découvertes. Jetons-y un œil !" },
  { id: "collection-info", onglet: "collection", suivant: "Compris", texte: "12 espèces, 3 évolutions chacune : communes, rares, épiques et légendaires. Celles que tu n'as pas encore trouvées restent dans l'ombre…" },
  { id: "missions", cible: ["onglet-missions"], quand: (c) => c.onglet === "missions", texte: "Et voici les missions du jour." },
  { id: "missions-info", onglet: "missions", suivant: "Super !", texte: "Chaque jour, de nouvelles missions te rapportent de la Poussière. Termine-les toutes et tu reçois un cadeau directement sur ton compte Discord !" },
  { id: "fin", don: "fin", suivant: "À moi de jouer !", texte: "Tu sais tout ! Voici 100 Poussière d'étoile pour bien commencer. Tu as 3 lancers par jour : bonne pêche, gardien·ne du Nébularium ✨" },
];

// Reprise après un rechargement : certaines étapes n'ont de sens qu'au moment où elles arrivent
function reprise(id: string, etat: Etat): string {
  if (id === "intro" || id === "") return "intro";
  if (id === "peche-ferrer" || id === "peche-carte") return etat.stats.prises >= 1 ? "neb-choisir" : "peche-lancer";
  if (id === "fusion-faire" || id === "fusion-fin") return etat.stats.fusions >= 1 ? "deco-don" : etat.autel ? "fusion-aller" : "boutique-aller";
  return ETAPES.some((e) => e.id === id) ? id : "peche-lancer";
}

export default function Tutoriel({ etat, majEtat, onglet, aller, onFin }: { etat: Etat; majEtat: (e: Etat) => void; onglet: string; aller: (o: string) => void; onFin: () => void }) {
  const [id, setId] = useState(() => reprise(etat.tuto.etape, etat));
  const [cinema, setCinema] = useState(id === "intro");
  const [rect, setRect] = useState<DOMRect | null>(null);
  const soins = useRef(new Set<string>());
  const ctx = useRef<Ctx>({ etat, onglet });
  ctx.current = { etat, onglet };
  const i = ETAPES.findIndex((e) => e.id === id);
  const etape = i >= 0 ? ETAPES[i] : null;

  const enregistrer = useCallback(async (e: Etape) => {
    try { majEtat(await appel("tuto", { etape: e.id, ...(e.don ? { don: e.don } : {}) })); } catch { /* on continue quand même */ }
  }, [majEtat]);

  const aller_a = useCallback((nid: string) => {
    let k = ETAPES.findIndex((e) => e.id === nid);
    while (k >= 0 && k < ETAPES.length - 1 && ETAPES[k].sauter?.(ctx.current)) k++;
    const e = ETAPES[k];
    if (!e) return;
    setId(e.id);
    enregistrer(e);
  }, [enregistrer]);

  const avancer = useCallback(() => {
    const k = ETAPES.findIndex((e) => e.id === id);
    if (k < 0) return;
    if (k >= ETAPES.length - 1) { setId("termine"); return; }
    aller_a(ETAPES[k + 1].id);
  }, [id, aller_a]);

  // Au démarrage (ou à la reprise) : le bon onglet, et l'étape enregistrée
  useEffect(() => {
    if (etape?.onglet && etape.onglet !== onglet) aller(etape.onglet);
    if (etape && etat.tuto.etape !== etape.id) enregistrer(etape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Conditions remplies (prise faite, onglet ouvert, autel acheté…)
  useEffect(() => {
    if (cinema || !etape?.quand) return;
    if (etape.quand({ etat, onglet })) avancer();
  }, [etat, onglet, etape, cinema, avancer]);

  // Raté pendant le tutoriel : on revient à « lancer la ligne »
  useEffect(() => {
    const ecoute = (ev: Event) => {
      const d = (ev as CustomEvent).detail as { type: string; phase?: string; action?: string };
      const e = ETAPES.find((x) => x.id === id);
      if (!e) return;
      if (d.type === "peche") {
        if (id === "peche-lancer" && (d.phase === "lance" || d.phase === "attente")) avancer();
        if (id === "peche-ferrer" && d.phase === "carte" && ctx.current.etat.stats.prises < 1) setId("peche-lancer");
        return;
      }
      if (d.type === "soin") {
        if (d.action) soins.current.add(d.action);
        if (id === "neb-soins" && ["nourrir", "jouer", "brosser"].every((a) => soins.current.has(a))) avancer();
        if (id === "neb-elixir" && d.action === "elixir") avancer();
        return;
      }
      if (e.evenement && e.evenement === d.type) avancer();
    };
    window.addEventListener("pe-evenement", ecoute);
    return () => window.removeEventListener("pe-evenement", ecoute);
  }, [id, avancer]);

  // Suivi de l'élément mis en lumière
  useEffect(() => {
    if (cinema || !etape) return;
    let raf = 0;
    let defile = false;
    const suivre = () => {
      raf = requestAnimationFrame(suivre);
      let el: HTMLElement | null = null;
      for (const c of etape.cible || []) {
        const trouve = [...document.querySelectorAll<HTMLElement>(`[data-tuto="${c}"]`)].find((x) => x.offsetParent !== null);
        if (trouve) { el = trouve; break; }
      }
      if (!el) { setRect((r) => (r ? null : r)); return; }
      if (!defile) {
        defile = true;
        const b = el.getBoundingClientRect();
        if (b.top < 70 || b.bottom > window.innerHeight - 200) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const b = el.getBoundingClientRect();
      setRect((r) => (r && Math.abs(r.x - b.x) < 0.5 && Math.abs(r.y - b.y) < 0.5 && Math.abs(r.width - b.width) < 0.5 && Math.abs(r.height - b.height) < 0.5 ? r : b));
    };
    raf = requestAnimationFrame(suivre);
    return () => cancelAnimationFrame(raf);
  }, [etape, cinema]);

  const passer = async () => {
    setId("termine");
    try { majEtat(await appel("tuto", { passer: true })); } catch { /* rien */ }
  };

  useEffect(() => { if (id === "termine") onFin(); }, [id, onFin]);

  if (cinema) return <Cinematique fin={() => { setCinema(false); aller("peche"); aller_a("peche-lancer"); }} />;
  if (!etape || etat.tuto.fini && id !== "fin") return null;

  const texte = typeof etape.texte === "function" ? etape.texte({ etat, onglet }) : etape.texte;
  const explication = !!etape.suivant;
  const m = 8;
  const trou = rect && !explication ? { x: rect.x - m, y: rect.y - m, w: rect.width + m * 2, h: rect.height + m * 2 } : null;
  const enBas = !trou || trou.y + trou.h / 2 < window.innerHeight * 0.55;
  const bloque = "pointer-events-auto absolute bg-transparent";

  return (
    <div className="pointer-events-none fixed inset-0 z-[90]" aria-live="polite">
      {/* voile et zone mise en lumière */}
      {trou ? (
        <>
          <div className="pe-trou absolute rounded-2xl transition-all duration-300" style={{ left: trou.x, top: trou.y, width: trou.w, height: trou.h }} />
          <div className={bloque} style={{ left: 0, top: 0, right: 0, height: Math.max(0, trou.y) }} />
          <div className={bloque} style={{ left: 0, top: trou.y + trou.h, right: 0, bottom: 0 }} />
          <div className={bloque} style={{ left: 0, top: trou.y, width: Math.max(0, trou.x), height: trou.h }} />
          <div className={bloque} style={{ left: trou.x + trou.w, top: trou.y, right: 0, height: trou.h }} />
        </>
      ) : explication ? (
        <div className="pointer-events-auto absolute inset-0 bg-[#080414]/55 backdrop-blur-[1px]" />
      ) : null}

      {/* Scintilla */}
      <div className={`pe-guide pointer-events-auto absolute left-1/2 w-[min(94vw,30rem)] -translate-x-1/2 ${enBas ? "bottom-3 sm:bottom-5" : "top-3 sm:top-5"}`} key={etape.id}>
        <div className="relative flex gap-3 rounded-3xl border border-[#ffe7a3]/30 bg-gradient-to-b from-[#2a1659]/95 to-[#160c33]/95 p-4 pl-3 shadow-2xl backdrop-blur" style={{ boxShadow: "0 10px 50px rgba(0,0,0,.5), 0 0 40px rgba(255,211,107,.15)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/creatures/scintil-2.webp" alt="" className="pe-flotte h-16 w-16 shrink-0 object-contain drop-shadow-[0_0_14px_rgba(255,220,120,.6)]" />
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[#ffe7a3]">Scintilla</p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{texte}</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button type="button" onClick={passer} className="text-[11px] text-ink-soft/60 underline hover:text-ink-soft">Passer le tutoriel</button>
              <span className="text-[11px] text-ink-soft/50">{i + 1} / {ETAPES.length}</span>
              {etape.suivant && (
                <button type="button" onClick={() => { if (etape.id === "fin") setId("termine"); else avancer(); }} className="pe-bouton rounded-full bg-gradient-to-b from-[#ffe08a] to-[#f4a93b] px-4 py-1.5 text-sm font-bold text-[#3b1a6e]">
                  {etape.suivant}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .pe-trou{box-shadow:0 0 0 200vmax rgba(8,4,20,.6),0 0 0 3px #ffe7a3,0 0 30px 6px rgba(255,211,107,.55);animation:pe-trou 1.6s ease-in-out infinite}
        @keyframes pe-trou{0%,100%{box-shadow:0 0 0 200vmax rgba(8,4,20,.6),0 0 0 3px #ffe7a3,0 0 24px 4px rgba(255,211,107,.45)}50%{box-shadow:0 0 0 200vmax rgba(8,4,20,.6),0 0 0 4px #fff3c4,0 0 40px 10px rgba(255,211,107,.7)}}
        .pe-guide{animation:pe-guide .45s cubic-bezier(.3,1.4,.5,1) both}
        @keyframes pe-guide{from{opacity:0;transform:translate(-50%,16px) scale(.96)}to{opacity:1;transform:translate(-50%,0)}}
      `}</style>
    </div>
  );
}

// ── Cinématique d'ouverture ─────────────────────────────────

type Plan = { fond?: string; reflet?: boolean; barque?: boolean; ombres?: boolean; texte: string; duree: number; zoom: string };
const PLANS: Plan[] = [
  { texte: "Au-delà de la dernière étoile du ciel…", duree: 4200, zoom: "pe-kb-1" },
  { fond: "/peche/fonds/peche.webp", texte: "…s'étend la Mer de nébuleuses, un océan de nuages où naissent des créatures faites de lumière.", duree: 6200, zoom: "pe-kb-2" },
  { fond: "/peche/fonds/peche.webp", ombres: true, texte: "Méduses scintillantes, comètes vivantes, dragons de constellations… Elles rôdent sous la surface, en attendant qu'on vienne les chercher.", duree: 6800, zoom: "pe-kb-3" },
  { fond: "/peche/themes/nebuleuse.webp", reflet: true, texte: "Au-dessus des nuages flotte le Nébularium, une bulle de verre où elles aiment vivre. Mais depuis bien longtemps, elle est vide…", duree: 6800, zoom: "pe-kb-4" },
  { fond: "/peche/fonds/peche.webp", barque: true, texte: "Ce soir, la barque-croissant t'attend. Une canne, une lanterne… et tout un ciel à explorer.", duree: 6200, zoom: "pe-kb-5" },
];

export function Cinematique({ fin }: { fin: () => void }) {
  const [n, setN] = useState(0);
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
    <div className="pe-cine fixed inset-0 z-[100] overflow-hidden bg-black text-ink" style={{ fontFamily: "var(--font-peche), Georgia, serif" }} onClick={() => !titre && setN((x) => x + 1)}>
      {/* ciel étoilé */}
      <div className="pe-etoiles absolute inset-0" />
      {!titre && (
        <div key={n} className="pe-plan absolute inset-0">
          {p.fond && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.fond} alt="" className={`absolute inset-0 h-full w-full object-cover ${p.zoom}`} style={{ animationDuration: `${p.duree + 1200}ms` }} />
          )}
          {p.reflet && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/peche/fonds/reflet.webp" alt="" className={`absolute inset-0 h-full w-full object-cover opacity-80 ${p.zoom}`} style={{ animationDuration: `${p.duree + 1200}ms` }} />
          )}
          {p.ombres && ["meduzaline-2", "comete-3", "draconis-3"].map((c, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c} src={`/peche/creatures/${c}.webp`} alt="" className="pe-ombre absolute w-[18vw] max-w-[260px]" style={{ top: `${58 + k * 11}%`, animationDelay: `${k * 900}ms`, animationDirection: k % 2 ? "reverse" : "normal" }} />
          ))}
          {p.barque && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/peche/scene/barque.webp" alt="" className="pe-barque absolute left-1/2 top-[52%] w-[38vw] max-w-[520px]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/40" />
          <p className="pe-texte absolute inset-x-0 bottom-[16%] mx-auto max-w-3xl px-8 text-center text-2xl italic leading-snug text-[#f8efff] sm:text-3xl md:text-4xl" style={{ textShadow: "0 2px 24px rgba(0,0,0,.8)" }}>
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/scene/hamecon.webp" alt="" className="pe-flotte relative mb-4 h-16 w-16 drop-shadow-[0_0_24px_rgba(255,220,120,.8)]" />
          <p className="pe-sous relative text-sm uppercase tracking-[0.5em] text-[#e9d5ff]/80" style={{ fontFamily: "system-ui, sans-serif" }}>Cycylive présente</p>
          <h1 className="pe-grand relative mt-3 text-5xl font-semibold sm:text-7xl md:text-8xl">La Pêche aux étoiles</h1>
          <button type="button" onClick={fin} className="pe-commencer pe-bouton relative mt-10 rounded-full border border-[#ffe7a3]/60 bg-[#ffe7a3]/10 px-8 py-3 text-lg tracking-wide text-[#ffe7a3] backdrop-blur hover:bg-[#ffe7a3]/20" style={{ fontFamily: "system-ui, sans-serif" }}>
            Commencer l&apos;aventure
          </button>
        </div>
      )}
      {/* bandes de cinéma */}
      <div className="pe-bande absolute inset-x-0 top-0 h-[9vh] bg-black" />
      <div className="pe-bande absolute inset-x-0 bottom-0 h-[9vh] bg-black" />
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
        .pe-ombre{left:-25vw;filter:brightness(0) blur(3px);opacity:.45;animation:pe-ombre 7s ease-in-out both}
        @keyframes pe-ombre{from{transform:translateX(0) translateY(0)}50%{transform:translateX(70vw) translateY(-12px)}to{transform:translateX(140vw) translateY(6px)}}
        .pe-barque{transform:translate(-50%,-50%);animation:pe-barque 4s ease-in-out infinite;filter:drop-shadow(0 0 30px rgba(255,220,160,.35))}
        @keyframes pe-barque{0%,100%{transform:translate(-50%,-50%) rotate(-2deg)}50%{transform:translate(-50%,-54%) rotate(2deg)}}
        .pe-mot{display:inline-block;opacity:0;filter:blur(6px);transform:translateY(8px);animation:pe-mot .9s ease forwards}
        @keyframes pe-mot{to{opacity:1;filter:blur(0);transform:none}}
        .pe-bande{animation:pe-bande 1.6s cubic-bezier(.6,0,.2,1) both}
        @keyframes pe-bande{from{height:50vh}to{height:9vh}}
        .pe-grand{background:linear-gradient(100deg,#ffe7a3 0%,#fff 22%,#f6c4ff 45%,#ffd36b 60%,#fff 78%,#ffe7a3 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 28px rgba(255,211,107,.35));animation:pe-grand-in 2.2s cubic-bezier(.2,.8,.2,1) both,pe-brille 5s linear 2.2s infinite}
        @keyframes pe-grand-in{from{opacity:0;letter-spacing:.35em;filter:blur(12px)}to{opacity:1;letter-spacing:0;filter:drop-shadow(0 0 28px rgba(255,211,107,.35))}}
        @keyframes pe-brille{from{background-position:0% 0}to{background-position:250% 0}}
        .pe-sous{animation:pe-plan 1.6s ease .3s both}
        .pe-commencer{animation:pe-plan 1.2s ease 2.2s both}
      `}</style>
    </div>
  );
}

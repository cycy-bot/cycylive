"use client";

// ============================================================
// LA PÊCHE AUX ÉTOILES — le jeu (cycylive.fr/jeux/peche)
// ============================================================
// Pêche, Nébularium, Fusion, Boutique, Missions, Collection.
// La partie est gardée par CycyBot sur le compte Discord du joueur :
// on la retrouve sur n'importe quel appareil.

import { useCallback, useEffect, useRef, useState } from "react";
import { BandeauDiscord, BotInjoignable, BoutonDiscord, useCompteDiscord } from "@/components/arcade/compteDiscord";
import { appel, ConnexionRequise, POUSSIERE, type Catalogue, type Etat } from "./api";
import ScenePeche from "./ScenePeche";
import Nebularium from "./Nebularium";
import Fusion from "./Fusion";
import { Boutique, Collection, Missions } from "./Onglets";
import { precharger } from "./moteur";
import Tutoriel, { Cinematique } from "./Tutoriel";

const ONGLETS = [
  { cle: "peche", nom: "Pêche" },
  { cle: "nebularium", nom: "Nébularium" },
  { cle: "fusion", nom: "Fusion" },
  { cle: "boutique", nom: "Boutique" },
  { cle: "missions", nom: "Missions" },
  { cle: "collection", nom: "Collection" },
] as const;
type Onglet = (typeof ONGLETS)[number]["cle"];
type Toast = { id: number; texte: string; type: "erreur" | "ok" };

export default function PecheEtoiles() {
  const compte = useCompteDiscord();
  const [etat, setEtat] = useState<Etat | null>(null);
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("peche");
  const [erreur, setErreur] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tuto, setTuto] = useState<{ actif: boolean; n: number }>({ actif: false, n: 0 });
  const [intro, setIntro] = useState(false);
  const n = useRef(0);

  const toast = useCallback((texte: string, type: "erreur" | "ok" = "ok") => {
    const id = ++n.current;
    setToasts((t) => [...t.slice(-3), { id, texte, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === "erreur" ? 4500 : 3800);
  }, []);

  const majEtat = useCallback((e: Etat) => {
    if (e.catalogue) setCat(e.catalogue);
    setEtat(e);
    for (const m of e.missionsFinies || []) toast(`Mission accomplie : ${m.texte} (+${m.gain} Poussière)`, "ok");
  }, [toast]);

  const charger = useCallback(async () => {
    setErreur("");
    try {
      const e = await appel("etat");
      majEtat(e);
      if (!e.tuto.fini) setTuto((t) => ({ actif: true, n: t.n + 1 }));
      else if (e.nouveau) setOnglet("peche");
      else if (!e.prise) setOnglet("nebularium");
    } catch (e) {
      if (e instanceof ConnexionRequise) compte.oublier();
      else setErreur((e as Error).message);
    }
  }, [majEtat, compte]);

  useEffect(() => {
    if (compte.joueur) charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compte.joueur?.uid]);

  useEffect(() => {
    precharger(["/peche/fonds/peche.webp", "/peche/scene/barque.webp", "/peche/fonds/reflet.webp", "/peche/themes/nebuleuse.webp"]);
  }, []);

  const aller = useCallback((o: string) => {
    setOnglet(o as Onglet);
    requestAnimationFrame(() => document.getElementById("pe-jeu")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  const p = etat && cat ? { etat, cat, majEtat, toast, aller } : null;
  const finTuto = useCallback(() => setTuto((t) => ({ ...t, actif: false })), []);
  const recommencer = async () => {
    try {
      const e = await appel("recommencer");
      majEtat(e);
      setOnglet("peche");
      setTuto((t) => ({ actif: true, n: t.n + 1 }));
    } catch (err) { toast((err as Error).message, "erreur"); }
  };
  const missionsFaites = etat ? etat.missions.filter((m) => m.faite).length : 0;

  return (
    <section className="pe-jeu relative" id="pe-jeu">
      <header className="mb-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-lilac/80">Jeux Cycylive</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-ink md:text-5xl">La Pêche aux étoiles</h1>
        <p className="mx-auto mt-2 max-w-xl text-ink-soft">Pêche des créatures célestes depuis ta barque-croissant, prends-en soin dans ton Nébularium et fais-les évoluer.</p>
      </header>

      {!compte.pret ? (
        <div className="h-40" aria-hidden />
      ) : compte.injoignable ? (
        <BotInjoignable reessayer={compte.reessayer} />
      ) : !compte.joueur ? (
        <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-card/70 p-6">
          <BoutonDiscord texte="Ta partie (créatures, décorations, Poussière d'étoile) est gardée sur ton compte Discord : tu la retrouves sur tous tes appareils." erreur={compte.erreur} />
        </div>
      ) : erreur ? (
        <div className="text-center">
          <p className="mb-3 text-ink-soft">{erreur}</p>
          <button type="button" onClick={charger} className="rounded-full bg-violet px-6 py-2.5 font-semibold text-ink hover:bg-violet-light">Réessayer</button>
        </div>
      ) : !p ? (
        <div className="flex h-60 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/scene/hamecon.webp" alt="Chargement…" className="pe-flotte h-16 w-16" />
        </div>
      ) : (
        <>
          {/* barre du joueur */}
          <div className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ffe7a3]/25 bg-[#140b2c]/80 px-4 py-1.5 text-lg font-bold text-[#ffe7a3] shadow-glow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={POUSSIERE} alt="" className="h-6 w-6" />
              <span key={p.etat.poussiere} className="pe-compte">{p.etat.poussiere}</span>
              <span className="sr-only">Poussière d&apos;étoile</span>
            </span>
            <BandeauDiscord compte={compte} />
          </div>
          {/* onglets */}
          <nav className="mx-auto mb-5 grid max-w-4xl grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Pêche aux étoiles">
            {ONGLETS.map((o) => {
              const badge = o.cle === "missions" ? (missionsFaites < p.etat.missions.length ? `${missionsFaites}/${p.etat.missions.length}` : !p.etat.discord.pris ? "🎁" : "") : o.cle === "peche" ? (p.etat.lancers.max - p.etat.lancers.faits > 0 ? String(p.etat.lancers.max - p.etat.lancers.faits) : "") : "";
              return (
                <button key={o.cle} type="button" data-tuto={`onglet-${o.cle}`} onClick={() => setOnglet(o.cle)} className={`pe-onglet relative flex flex-col items-center gap-1 rounded-2xl border px-2 py-2 text-xs font-semibold transition ${onglet === o.cle ? "border-[#ffe7a3]/50 bg-white/10 text-ink" : "border-white/10 bg-card/60 text-ink-soft hover:bg-white/5"}`} aria-current={onglet === o.cle ? "page" : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/peche/icones/${o.cle}.webp`} alt="" className="h-9 w-9 object-contain" />
                  {o.nom}
                  {badge && <span className="absolute -right-1 -top-1 rounded-full bg-[#ff8fd0] px-1.5 text-[10px] font-bold text-white">{badge}</span>}
                </button>
              );
            })}
          </nav>

          {onglet === "peche" && <ScenePeche {...p} />}
          {onglet === "nebularium" && <Nebularium {...p} />}
          {onglet === "fusion" && <Fusion {...p} />}
          {onglet === "boutique" && <Boutique {...p} />}
          {onglet === "missions" && <Missions {...p} />}
          {onglet === "collection" && <Collection {...p} />}

          <div className="mt-10 flex flex-wrap justify-center gap-4 text-xs text-ink-soft/60">
            <button type="button" onClick={() => setIntro(true)} className="underline hover:text-ink-soft">Revoir l&apos;introduction</button>
            {p.etat.testeur && <button type="button" onClick={recommencer} className="underline hover:text-ink-soft">Recommencer ma partie depuis le début (test)</button>}
          </div>
          {tuto.actif && <Tutoriel key={tuto.n} etat={p.etat} majEtat={majEtat} onglet={onglet} aller={aller} onFin={finTuto} />}
          {intro && <Cinematique fin={() => setIntro(false)} />}
        </>
      )}

      {/* notifications */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`pe-toast max-w-md rounded-2xl px-4 py-2.5 text-center text-sm font-semibold shadow-xl backdrop-blur ${t.type === "erreur" ? "bg-[#4a1430]/90 text-[#ffd0dc]" : "bg-[#2a1659]/90 text-[#ffe7a3]"}`}>{t.texte}</p>
        ))}
      </div>

      <style>{`
        .pe-bouton{transition:transform .15s ease, filter .15s ease}
        .pe-bouton:not(:disabled):hover{filter:brightness(1.08);transform:translateY(-1px)}
        .pe-bouton:not(:disabled):active{transform:scale(.96)}
        .pe-choix{display:flex;align-items:center;gap:.5rem;border-radius:1rem;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);padding:.4rem .8rem .4rem .45rem;color:#F5F1FF;transition:background .15s}
        .pe-choix:hover:not(:disabled){background:rgba(255,255,255,.1)}
        .pe-choix:disabled{opacity:.4}
        .pe-choix-on{border-color:rgba(255,231,163,.6);background:rgba(255,231,163,.1);box-shadow:0 0 18px rgba(255,211,107,.18)}
        .pe-soin:not(:disabled):hover{transform:translateY(-2px)}
        .pe-soin:not(:disabled):active{transform:scale(.95)}
        .pe-onglet img{transition:transform .2s}
        .pe-onglet:hover img{transform:translateY(-2px) rotate(-4deg)}
        .pe-pop{animation:pe-pop .35s cubic-bezier(.3,1.5,.5,1) both}
        @keyframes pe-pop{from{opacity:0;transform:scale(.92) translateY(6px)}to{opacity:1;transform:none}}
        .pe-pop.absolute.left-1\\/2{animation-name:pe-pop-c}
        @keyframes pe-pop-c{from{opacity:0;transform:translateX(-50%) scale(.92)}to{opacity:1;transform:translateX(-50%)}}
        .pe-toast{animation:pe-toast .4s cubic-bezier(.3,1.4,.5,1) both}
        @keyframes pe-toast{from{opacity:0;transform:translateY(14px) scale(.95)}to{opacity:1;transform:none}}
        .pe-compte{display:inline-block;animation:pe-compte .45s ease-out}
        @keyframes pe-compte{0%{transform:scale(1.3);color:#fff}100%{transform:none}}
        .pe-flotte{animation:pe-flotte 3s ease-in-out infinite}
        @keyframes pe-flotte{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
        .pe-halo{animation:pe-halo 2.4s ease-in-out infinite}
        @keyframes pe-halo{0%,100%{opacity:.6;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
        .pe-carte{animation:pe-carte .55s cubic-bezier(.3,1.5,.5,1) both}
        @keyframes pe-carte{from{opacity:0;transform:scale(.8) translateY(20px)}to{opacity:1;transform:none}}
        .pe-autel{transition:filter .6s}
        .pe-autel-on{filter:drop-shadow(0 0 30px #ffd36b) brightness(1.15)}
        .pe-aspire{margin-left:-8%;margin-top:-8%;animation:pe-aspire 1.9s cubic-bezier(.5,0,.8,.4) both}
        @keyframes pe-aspire{0%{transform:rotate(var(--a)) translateY(-150%) rotate(calc(-1 * var(--a))) scale(1);opacity:1}100%{transform:rotate(calc(var(--a) + 720deg)) translateY(0) rotate(calc(-1 * var(--a) - 720deg)) scale(.1);opacity:.2;filter:brightness(3)}}
        .pe-vortex{margin-left:-20%;margin-top:-20%;border-radius:50%;background:conic-gradient(from 0deg,transparent,#c79bff88,transparent,#ffb3e688,transparent,#ffe7a388,transparent);filter:blur(6px);animation:pe-vortex 1.9s linear both}
        @keyframes pe-vortex{0%{transform:rotate(0) scale(.3);opacity:0}30%{opacity:1}100%{transform:rotate(900deg) scale(1.1);opacity:.9}}
        .pe-flash{animation:pe-flash .7s ease-out both;mix-blend-mode:screen}
        @keyframes pe-flash{0%{opacity:.95}100%{opacity:0}}
        .pe-oeuf{margin-left:-13%;margin-top:-13%;filter:drop-shadow(0 0 24px #ffd9f2);animation:pe-oeuf 1.7s ease-in-out both}
        @keyframes pe-oeuf{0%{transform:scale(.2);opacity:0}18%{transform:scale(1.05);opacity:1}30%,50%,70%{transform:rotate(-7deg) scale(1)}40%,60%,80%{transform:rotate(7deg) scale(1.04)}90%{transform:scale(1.1);opacity:1;filter:brightness(1.6) drop-shadow(0 0 30px #fff)}100%{transform:scale(1.35);opacity:0;filter:brightness(3)}}
        .pe-rayons{margin-left:-75%;margin-top:-75%;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,231,163,.22) 0 8deg,transparent 8deg 22deg);mask-image:radial-gradient(circle,#000 20%,transparent 65%);-webkit-mask-image:radial-gradient(circle,#000 20%,transparent 65%);animation:pe-tourne 14s linear infinite}
        @keyframes pe-tourne{to{transform:rotate(360deg)}}
        @media (prefers-reduced-motion: reduce){.pe-flotte,.pe-halo,.pe-rayons{animation:none}}
      `}</style>
    </section>
  );
}

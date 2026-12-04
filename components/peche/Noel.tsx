"use client";

// Événement de Noël : bandeau, quêtes enchaînées, forge de l'Appât de givre, et le mini-jeu « Pluie de flocons ».

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { appel, ICONE_OBJET, nombre, POUSSIERE, type Catalogue, type Etat, type Noel } from "./api";
import { srcCreature, srcDeco } from "./moteur";
import { placerSous } from "./Ornements";
import { musique } from "./musique";

type P = { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void };

const ECLAT = "/peche/noel/eclat-givre.webp";
const GLACE = "#bfe6ff";
const NOMS_OBJ: Record<string, string> = { festin: "Festin", biscuit: "Biscuits", elixir: "Élixir" };

/** Décos d'hiver et niveau de Givrou qui les débloque. */
/** Une quête est accomplie (même pas encore réclamée) ? */
export const queteFaite = (N: Noel, i: number) => N.quetes[i].etat === "recue" || (N.quetes[i].forge ? N.forge : N.quetes[i].fait >= N.quetes[i].but);
/** Avancement des quêtes en pourcentage (quêtes accomplies, réclamées ou non). */
export const avancement = (N: Noel) => Math.round((N.quetes.filter((_, i) => queteFaite(N, i)).length / N.quetes.length) * 100);
export const reclamable = (N: Noel) => { const q = N.quetes[N.q]; return !!N.ouvert && !!q && (q.forge && !N.forge ? N.eclats >= N.forgeCout : q.fait >= q.but); };

export const DECOS_HIVER: [string, number][] = [["sapin-etoile", 5], ["bonhomme-neige", 10], ["traineau-nuage", 20], ["boule-neige", 25], ["lanterne-glace", 35], ["chateau-glace", 50]];

function compteRebours(fin: number, maintenant: number) {
  const s = Math.max(0, Math.floor((fin - maintenant) / 1000));
  const j = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (j > 0) return `${j} j ${h} h ${String(m).padStart(2, "0")} min`;
  return `${h} h ${String(m).padStart(2, "0")} min ${String(sec).padStart(2, "0")} s`;
}

function Eclats({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${className}`} style={{ color: GLACE }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ECLAT} alt="" className="h-4 w-auto" />
      {nombre(n)}
    </span>
  );
}

export function EvenementNoel({ etat, majEtat, toast, aller }: P) {
  const N = etat.noel as Noel;
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [occupe, setOccupe] = useState(false);
  const [jeu, setJeu] = useState(false);
  useEffect(() => { const i = setInterval(() => setMaintenant(Date.now()), 1000); return () => clearInterval(i); }, []);

  const agir = async (action: string, ok: (n: Etat) => string) => {
    if (occupe) return;
    setOccupe(true);
    try { const n = await appel(action); majEtat(n); musique.tinte(); toast(ok(n), "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };

  const givrou = etat.creatures.filter((c) => c.e === "givrou").sort((a, b) => b.n - a.n)[0];
  const bouton = "pe-bouton rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] px-4 py-1.5 text-sm font-bold text-[#0f2a4a] disabled:opacity-40";

  return (
    <div className="space-y-4">
      {/* bandeau : le cadre enneigé entoure le titre, le compte à rebours et les éclats juste dessous */}
      <div className="rounded-3xl border border-[#bfe6ff]/25 bg-[radial-gradient(ellipse_at_top,#1d3a6b_0%,#0c1430_75%)] p-2 pb-3 text-center shadow-[0_0_40px_rgba(140,200,255,.15)]">
        <div className="relative mx-auto aspect-[1200/260] w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/noel/cadre.webp" alt="" className="pointer-events-none absolute inset-0 h-full w-full" />
          <p className="absolute inset-0 flex items-center justify-center font-display text-[clamp(1rem,4.6vw,1.75rem)] font-bold text-white drop-shadow-[0_2px_10px_rgba(120,190,255,.7)]">Noël au Nébularium</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          <p className="text-sm" style={{ color: GLACE }}>{N.actif ? <>Fin dans <strong className="tabular-nums">{compteRebours(N.fin, maintenant)}</strong></> : "L’événement est terminé : merci d’avoir joué !"}</p>
          <span className="inline-flex items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-sm text-ink">Éclats de givre <Eclats n={N.eclats} className="text-base" /></span>
        </div>
      </div>

      {N.actif && !N.ouvert && <Verrou N={N} />}

      {/* mini-jeu */}
      {N.actif && N.ouvert && (
        <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-card/75 p-3 sm:gap-4 sm:p-4">
          <div className="relative h-14 w-14 shrink-0 sm:h-20 sm:w-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/noel/flocon.webp" alt="" className="pe-flotte absolute left-0 top-0 h-10 w-auto sm:left-1 sm:top-1 sm:h-14" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/noel/flocon-dore.webp" alt="" className="absolute bottom-0 right-0 h-7 w-auto sm:h-10" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-ink">Pluie de flocons</p>
            <p className="hidden text-xs leading-snug text-ink-soft/85 sm:block">30 secondes pour attraper les flocons. Les dorés valent plus, et gare aux braises !</p>
            <p className="mt-1 text-xs font-semibold" style={{ color: GLACE }}>{N.restantes > 0 ? `${N.restantes} / ${N.parJour} parties aujourd’hui` : "Plus de parties aujourd’hui : reviens demain !"}</p>
          </div>
          <button type="button" className={bouton} disabled={N.restantes <= 0} onClick={() => setJeu(true)}>Jouer</button>
        </div>
      )}

      {/* quêtes */}
      <div className="rounded-3xl border border-white/10 bg-card/75 p-4">
        <ListeQuetes N={N} occupe={occupe} agir={agir} aller={aller} />
      </div>

      {/* Appât de givre prêt */}
      {(etat.objets.appat_givre || 0) > 0 && (
        <div className="flex items-center gap-4 rounded-3xl border border-[#bfe6ff]/50 bg-[#bfe6ff]/10 p-4 shadow-[0_0_30px_rgba(140,200,255,.25)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ICONE_OBJET.appat_givre} alt="" className="pe-flotte h-16 w-16 object-contain" />
          <div className="flex-1">
            <p className="font-display text-lg font-bold text-ink">Appât de givre</p>
            <p className="text-xs text-ink-soft/85">Choisis-le dans ta barque : la créature de glace mordra à coup sûr.</p>
          </div>
          <button type="button" className={bouton} onClick={() => aller("peche")}>Pêcher</button>
        </div>
      )}

      {/* Givrou et ses décorations */}
      <div className="rounded-3xl border border-white/10 bg-card/75 p-4">
        <div className="flex items-center gap-4">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[radial-gradient(circle,#24406e_0%,transparent_70%)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={srcCreature("givrou", givrou?.s || 1)} alt="" className={`max-h-20 max-w-20 object-contain ${givrou ? "pe-flotte" : "brightness-0 opacity-60"}`} />
          </div>
          <div className="min-w-0 flex-1">
            {givrou ? (
              <>
                <p className="font-display text-lg font-bold text-ink">{givrou.nom} <span className="text-sm font-normal text-ink-soft">· niveau {givrou.n} / {givrou.nmax || 50}</span></p>
                <p className="text-xs text-ink-soft/85">Elle grandit avec l’amour : câlins et repas remplissent sa jauge. Jeune au niveau 25, adulte au niveau 50.</p>
                {givrou.amour && givrou.amour.besoin > 0 && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffb3e6] to-[#bfe6ff]" style={{ width: `${(givrou.amour.pts / givrou.amour.besoin) * 100}%` }} /></div>
                    <span className="text-[11px] tabular-nums text-ink-soft">{givrou.amour.pts} / {givrou.amour.besoin}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="font-display text-lg font-bold text-ink">Une créature de glace…</p>
                <p className="text-xs text-ink-soft/85">Termine les quêtes et forge l’Appât de givre pour la pêcher. Elle t’offrira le thème « Lune de glace ».</p>
              </>
            )}
          </div>
        </div>
        <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-ink-soft/70">Décorations d’hiver</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {DECOS_HIVER.map(([k, niv]) => {
            const ouvert = (givrou?.n || 0) >= niv;
            return (
              <button key={k} type="button" onClick={() => aller("boutique:decos")} className={`flex flex-col items-center rounded-2xl border p-2 ${ouvert ? "border-[#bfe6ff]/40 bg-[#bfe6ff]/5" : "border-white/5 bg-white/[.03]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcDeco(k)} alt="" className={`h-12 w-12 object-contain ${ouvert ? "" : "brightness-0 opacity-40"}`} />
                <span className="mt-1 text-[10px] font-semibold" style={{ color: ouvert ? GLACE : undefined }}>{ouvert ? "Débloquée" : `Niveau ${niv}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      {jeu && <PluieFlocons restantes={N.restantes} fermer={() => setJeu(false)} majEtat={majEtat} toast={toast} />}
    </div>
  );
}

/** Avant l'ouverture : ce qu'il reste à faire pour débloquer l'événement. */
function Verrou({ N }: { N: Noel }) {
  const ch = N.chapitres || 3, fait = N.chapitre || 0;
  return (
    <div className="rounded-3xl border border-[#bfe6ff]/30 bg-[#bfe6ff]/5 p-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/peche/icones/cadenas.webp" alt="" className="mx-auto h-10 w-10 object-contain" />
      <p className="mt-1 font-display text-base font-bold text-ink">L&apos;événement s&apos;ouvre bientôt pour toi</p>
      <ul className="mx-auto mt-2 max-w-xs space-y-1 text-left text-sm">
        <li className={N.tutoFini ? "text-[#8ff0b5]" : "text-ink-soft"}>{N.tutoFini ? "✓" : "○"} Terminer le tutoriel</li>
        <li className={fait >= ch ? "text-[#8ff0b5]" : "text-ink-soft"}>{fait >= ch ? "✓" : "○"} Finir les Premiers pas des missions principales ({Math.min(fait, ch)}/{ch})</li>
      </ul>
      <p className="mt-2 text-[11px] text-ink-soft/70">Les quêtes commenceront à compter à ce moment-là.</p>
    </div>
  );
}

function Gains({ g }: { g: { eclats?: number; poussiere?: number; objets?: Record<string, number> } }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-[11px] text-ink-soft/80">
      {!!g.eclats && <Eclats n={g.eclats} />}
      {!!g.poussiere && <span className="inline-flex items-center gap-1 font-bold text-[#ffe7a3]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={POUSSIERE} alt="" className="h-3.5 w-3.5" />{nombre(g.poussiere)}</span>}
      {Object.entries(g.objets || {}).map(([o, n]) => <span key={o} className="font-semibold text-ink">{n} {NOMS_OBJ[o] || o}</span>)}
    </span>
  );
}

/** Les quêtes : chacune compte dès l'ouverture de l'événement, même avant d'être la quête du moment. */
function ListeQuetes({ N, occupe, agir, aller, petit = false }: { N: Noel; occupe: boolean; agir: (a: string, ok: (n: Etat) => string) => void; aller: (o: string) => void; petit?: boolean }) {
  const pct = avancement(N);
  const bouton = `pe-bouton shrink-0 rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] font-bold text-[#0f2a4a] disabled:opacity-40 ${petit ? "px-2.5 py-1 text-[11px]" : "px-4 py-1.5 text-sm"}`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className={`font-display font-bold text-ink ${petit ? "text-sm" : "text-lg"}`}>Quêtes de Noël</p>
        <p className="text-xs tabular-nums text-ink-soft">{Math.min(N.q, N.quetes.length)} / {N.quetes.length} · <strong style={{ color: GLACE }}>{pct} %</strong></p>
      </div>
      <div className="mb-3 mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#9fd8ff] to-white transition-[width] duration-700" style={{ width: `${pct}%` }} /></div>
      <ol className={petit ? "space-y-1.5" : "space-y-2"}>
        {N.quetes.map((x, i) => {
          const faite = queteFaite(N, i);
          const courante = x.etat === "courante";
          const montrer = x.etat !== "recue" && x.but > 1;
          return (
            <li key={i} className={`flex items-center gap-2.5 rounded-2xl border ${petit ? "px-2 py-1.5" : "px-3 py-2.5"} ${x.etat === "recue" ? "border-[#8ff0b5]/20 bg-[#8ff0b5]/5" : courante ? "border-[#bfe6ff]/40 bg-[#bfe6ff]/5" : "border-white/5 bg-white/[.02]"}`}>
              <span className={`flex shrink-0 items-center justify-center rounded-full font-bold ${petit ? "h-5 w-5 text-[10px]" : "h-7 w-7 text-xs"} ${x.etat === "recue" ? "bg-[#8ff0b5]/20 text-[#8ff0b5]" : faite ? "bg-[#bfe6ff]/25 text-[#bfe6ff]" : "bg-white/10 text-ink"}`}>{x.etat === "recue" ? "✓" : i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className={`font-semibold leading-snug ${petit ? "text-[12px]" : "text-sm"} ${x.etat === "recue" ? "text-[#8ff0b5]" : courante ? "text-ink" : "text-ink/75"}`}>{x.texte}</p>
                {montrer && (
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${faite ? "bg-[#8ff0b5]" : "bg-gradient-to-r from-[#9fd8ff] to-white"}`} style={{ width: `${(x.fait / x.but) * 100}%` }} /></div>
                    <span className="text-[11px] tabular-nums text-ink-soft">{x.fait} / {x.but}</span>
                  </div>
                )}
                {x.etat !== "recue" && !petit && <div className="mt-1"><Gains g={x.gain} /></div>}
                {x.etat === "avenir" && faite && <p className="mt-0.5 text-[10px] text-[#bfe6ff]/80">Déjà accomplie : à réclamer quand ce sera son tour</p>}
              </div>
              {courante && N.ouvert && (
                x.forge && !N.forge ? (
                  <button type="button" className={bouton} disabled={occupe || N.eclats < N.forgeCout} onClick={() => agir("noel-forger", () => "Appât de givre forgé ! Il t’attend dans ta barque.")}>Forger · {N.forgeCout}</button>
                ) : x.fait >= x.but ? (
                  <button type="button" className={bouton} disabled={occupe} onClick={() => agir("noel-quete", () => "Quête terminée !")}>Réclamer</button>
                ) : x.texte.startsWith("Pêcher") ? (
                  <button type="button" onClick={() => aller("peche")} className="shrink-0 text-xs underline" style={{ color: GLACE }}>Y aller</button>
                ) : null
              )}
            </li>
          );
        })}
      </ol>
      {N.q >= N.quetes.length && <p className="mt-3 text-center text-sm text-[#8ff0b5]">Toutes les quêtes sont terminées. Joyeux Noël !</p>}
      {N.quetes[N.q]?.forge && !N.forge && N.eclats < N.forgeCout && <p className="mt-2 text-center text-xs text-ink-soft">Encore {N.forgeCout - N.eclats} Éclats de givre pour forger l’appât.</p>}
    </div>
  );
}

/**
 * Icône de l'événement dans le haut de l'écran :
 *  • touchée, elle déroule juste dessous un petit panneau (quêtes, mini-jeu), qui se replie si l'on touche ailleurs ;
 *  • quand une quête vient d'être accomplie, un petit bandeau glisse depuis l'icône (« Mission accomplie » + avancement).
 */
export function BoutonNoel({ etat, majEtat, toast, aller }: P) {
  const N = etat.noel as Noel;
  const [ouvert, setOuvert] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [jeu, setJeu] = useState(false);
  const [annonce, setAnnonce] = useState<{ texte: string; pct: number; k: number } | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<ReturnType<typeof placerSous>>(null);
  useEffect(() => {
    const maj = () => setPlace(placerSous(bouton.current, 352));
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, [ouvert, annonce]);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => { if (!ouvert) return; setMaintenant(Date.now()); const i = setInterval(() => setMaintenant(Date.now()), 30000); return () => clearInterval(i); }, [ouvert]);

  // se replie quand on touche ailleurs
  useEffect(() => {
    if (!ouvert) return;
    const ailleurs = (e: PointerEvent) => { if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false); };
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") setOuvert(false); };
    document.addEventListener("pointerdown", ailleurs, true);
    document.addEventListener("keydown", echap);
    return () => { document.removeEventListener("pointerdown", ailleurs, true); document.removeEventListener("keydown", echap); };
  }, [ouvert]);

  // quête qui vient d'être accomplie : petit bandeau
  const avant = useRef<boolean[] | null>(null);
  useEffect(() => {
    if (!N?.ouvert) { avant.current = null; return; }
    const maint = N.quetes.map((_, i) => queteFaite(N, i));
    if (avant.current) {
      const i = maint.findIndex((f, k) => f && !avant.current![k] && N.quetes[k].etat !== "recue");
      if (i >= 0) { setAnnonce({ texte: N.quetes[i].texte, pct: avancement(N), k: Date.now() }); musique.tinte(); }
    }
    avant.current = maint;
  }, [N]);
  useEffect(() => { if (!annonce) return; const t = setTimeout(() => setAnnonce(null), 4500); return () => clearTimeout(t); }, [annonce]);

  const agir = async (action: string, ok: (n: Etat) => string) => {
    if (occupe) return;
    setOccupe(true);
    try { const n = await appel(action); majEtat(n); musique.tinte(); toast(ok(n), "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };

  if (!N) return null;
  const pastille = !N.ouvert ? "" : reclamable(N) ? "!" : N.restantes > 0 ? String(N.restantes) : "";
  return (
    <div ref={boite} className="relative">
      <button ref={bouton} type="button" data-tuto="hud-noel" onClick={() => { setAnnonce(null); setOuvert((o) => !o); }} className={`pe-rond relative ${ouvert ? "pe-rond-on" : ""}`} aria-label="Événement de Noël" aria-expanded={ouvert}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ECLAT} alt="" className={`h-7 w-auto object-contain drop-shadow-[0_0_6px_rgba(160,215,255,.8)] ${N.ouvert ? "" : "opacity-60 grayscale-[.5]"}`} />
        {!N.ouvert && <img src="/peche/icones/cadenas.webp" alt="" className="absolute -bottom-0.5 -right-0.5 h-4 w-4 object-contain" />}
        {pastille && <span className={`absolute -right-1 -top-1 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${pastille === "!" ? "bg-[#f4a93b]" : "bg-[#3d8fd6]"}`}>{pastille}</span>}
      </button>

      {/* « Mission accomplie » : glisse depuis l'icône */}
      {annonce && !ouvert && (
        <button type="button" key={annonce.k} onClick={() => { setAnnonce(null); setOuvert(true); }} style={place ? { ...place.panneau, width: 256, left: Math.max(8, (place.panneau.left as number) + (place.panneau.width as number) - 256) } : undefined} className="pe-annonce-noel z-[80] overflow-hidden rounded-2xl border border-[#bfe6ff]/45 bg-[#0e1a36]/95 p-2.5 text-left shadow-[0_10px_30px_rgba(0,0,0,.5),0_0_24px_rgba(140,200,255,.25)] backdrop-blur">
          <span className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#bfe6ff]/45 bg-[#0e1a36]" style={{ left: place ? place.pointe + (place.panneau.left as number) - Math.max(8, (place.panneau.left as number) + (place.panneau.width as number) - 256) : 200 }} />
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ECLAT} alt="" className="h-7 w-auto" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider" style={{ color: GLACE }}>Mission accomplie !</span>
              <span className="block truncate text-xs text-ink">{annonce.texte}</span>
            </span>
          </span>
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="pe-annonce-barre block h-full rounded-full bg-gradient-to-r from-[#9fd8ff] to-white" style={{ width: `${annonce.pct}%` }} /></span>
            <span className="text-[11px] font-bold tabular-nums" style={{ color: GLACE }}>{annonce.pct} %</span>
          </span>
        </button>
      )}

      {/* petit panneau sous l'icône */}
      {ouvert && (
        <div style={place?.panneau} className="pe-pop z-[80] rounded-2xl border border-[#bfe6ff]/30 bg-[#0e1a36]/[.97] p-3 text-left shadow-2xl backdrop-blur">
          <span className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#bfe6ff]/30 bg-[#0e1a36]" style={{ left: place?.pointe ?? 0 }} />
          <div className="mb-2 flex items-center gap-2">
            <p className="flex-1 font-display text-base font-bold text-white">Noël au Nébularium</p>
            <Eclats n={N.eclats} />
          </div>
          <p className="-mt-1 mb-2 text-[11px]" style={{ color: GLACE }}>{N.actif ? `Fin dans ${compteRebours(N.fin, maintenant).replace(/ \d+ s$/, "")}` : "Événement terminé"}</p>
          {!N.ouvert ? <Verrou N={N} /> : (
            <div className="max-h-[min(60vh,26rem)] overflow-y-auto pr-0.5">
              {N.actif && (
                <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/peche/noel/flocon.webp" alt="" className="h-7 w-auto" />
                  <span className="flex-1 text-xs text-ink"><strong>Pluie de flocons</strong><br /><span className="text-ink-soft">{N.restantes} / {N.parJour} parties aujourd&apos;hui</span></span>
                  <button type="button" disabled={N.restantes <= 0} onClick={() => setJeu(true)} className="pe-bouton rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] px-3 py-1 text-xs font-bold text-[#0f2a4a] disabled:opacity-40">Jouer</button>
                </div>
              )}
              <ListeQuetes N={N} occupe={occupe} agir={agir} aller={(o) => { setOuvert(false); aller(o); }} petit />
            </div>
          )}
          <button type="button" onClick={() => { setOuvert(false); aller("missions:noel"); }} className="mt-2.5 w-full rounded-full bg-white/5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-white/10 hover:text-ink">Tout voir (Givrou, décorations d&apos;hiver…)</button>
        </div>
      )}
      {jeu && <PluieFlocons restantes={N.restantes} fermer={() => setJeu(false)} majEtat={majEtat} toast={toast} />}
      <style>{`
        .pe-annonce-noel{transform-origin:top right;animation:pe-annonce-noel .45s cubic-bezier(.2,1.3,.4,1) both}
        @keyframes pe-annonce-noel{from{opacity:0;transform:translateY(-14px) scaleY(.4)}to{opacity:1;transform:none}}
        .pe-annonce-barre{animation:pe-annonce-barre 1s .35s ease-out both}
        @keyframes pe-annonce-barre{from{width:0}}
      `}</style>
    </div>
  );
}

// ── Mini-jeu « Pluie de flocons » ───────────────────────────

type Chute = { k: "flocon" | "dore" | "braise"; x: number; y: number; v: number; r: number; rot: number; vr: number; ph: number; taille: number };
type Eclat = { x: number; y: number; t0: number; txt: string; coul: string; ps: { dx: number; dy: number }[] };
const DUREE = 30;
const SPRITES = { flocon: "/peche/noel/flocon.webp", dore: "/peche/noel/flocon-dore.webp", braise: "/peche/noel/braise.webp" };
const POINTS = { flocon: 3, dore: 10, braise: -8 };

function PluieFlocons({ restantes, fermer, majEtat, toast }: { restantes: number; fermer: () => void; majEtat: (e: Etat) => void; toast: P["toast"] }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"intro" | "jeu" | "envoi" | "fin">("intro");
  const [hud, setHud] = useState({ score: 0, combo: 0, mult: 1, reste: DUREE });
  const [gain, setGain] = useState(0);
  const S = useRef({ chutes: [] as Chute[], eclats: [] as Eclat[], t0: 0, dernier: 0, prochain: 0, score: 0, combo: 0, flash: 0, fini: false, w: 1, h: 1, unite: 1, dpr: 1, hud: "" });
  // chaque sprite est préparé une fois, avec son halo, à la bonne taille : rien de lourd à recalculer à chaque image
  const imgs = useRef<Record<string, HTMLCanvasElement>>({});

  useEffect(() => {
    for (const [k, src] of Object.entries(SPRITES)) {
      const i = new Image();
      i.onload = () => {
        const H = 128, pad = 24, w = Math.round(H * (i.naturalWidth / i.naturalHeight));
        const c = document.createElement("canvas");
        c.width = w + pad * 2; c.height = H + pad * 2;
        const x = c.getContext("2d")!;
        if (k === "dore") { x.shadowColor = "rgba(255,215,120,.95)"; x.shadowBlur = 20; }
        if (k === "braise") { x.shadowColor = "rgba(255,120,60,.85)"; x.shadowBlur = 16; }
        x.drawImage(i, pad, pad, w, H);
        imgs.current[k] = c;
      };
      i.src = src;
    }
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // petite musique de Noël pendant le mini-jeu, puis retour à la musique du jeu
    musique.jouer("noel");
    return () => { document.body.style.overflow = avant; musique.jouer("jeu"); };
  }, []);

  const mult = (c: number) => Math.min(4, 1 + Math.floor(c / 6));

  const terminer = useCallback(async () => {
    const s = S.current;
    if (s.fini) return;
    s.fini = true;
    setPhase("envoi");
    // le serveur vérifie la durée : on attend la toute fin des 30 s
    try {
      const n = await appel("noel-fin", { score: Math.round(s.score) });
      majEtat(n);
      setGain(Number(n.resultat?.eclats || 0));
      musique.tinte();
    } catch (e) { toast((e as Error).message, "erreur"); }
    setPhase("fin");
  }, [majEtat, toast]);

  const commencer = async () => {
    musique.demarrer();
    try { await appel("noel-debut"); } catch (e) { toast((e as Error).message, "erreur"); fermer(); return; }
    const s = S.current;
    Object.assign(s, { chutes: [], eclats: [], t0: performance.now(), dernier: performance.now(), prochain: 0, score: 0, combo: 0, flash: 0, fini: false });
    setHud({ score: 0, combo: 0, mult: 1, reste: DUREE });
    setPhase("jeu");
  };

  // boucle de jeu
  useEffect(() => {
    if (phase !== "jeu") return;
    const c = cv.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    const taille = () => {
      const r = c.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
      c.width = r.width * dpr; c.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      Object.assign(S.current, { dpr, w: r.width, h: r.height, unite: Math.min(r.width, r.height * 0.75) / 420 });
    };
    taille();
    window.addEventListener("resize", taille);
    const boucle = (now: number) => {
      const s = S.current;
      // pas de temps réel (jusqu'à 1/10 s) : même si l'écran a un raté, les flocons gardent leur vitesse
      const dt = Math.min(0.1, (now - s.dernier) / 1000); s.dernier = now;
      const t = (now - s.t0) / 1000;
      const reste = Math.max(0, DUREE - t);
      // apparition : de plus en plus serrée au fil de la partie
      s.prochain -= dt;
      if (s.prochain <= 0 && reste > 0.6) {
        const p = t / DUREE;
        s.prochain = 0.55 - 0.3 * p + Math.random() * 0.2;
        const tirage = Math.random();
        const k: Chute["k"] = tirage < 0.12 ? "dore" : tirage < 0.12 + 0.16 + 0.12 * p ? "braise" : "flocon";
        const taille = (k === "dore" ? 46 : k === "braise" ? 42 : 52 + Math.random() * 14) * s.unite;
        s.chutes.push({ k, x: taille + Math.random() * (s.w - 2 * taille), y: -taille, v: (k === "dore" ? 170 : 110 + Math.random() * 55) * s.unite * (1 + 0.7 * p), r: taille / 2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 1.6, ph: Math.random() * 6, taille });
      }
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.w, s.h);
      for (const f of s.chutes) {
        f.y += f.v * dt; f.rot += f.vr * dt; f.x += Math.sin(t * 1.6 + f.ph) * 22 * s.unite * dt;
        const im = imgs.current[f.k];
        if (!im) continue;
        const k = f.taille / 128, lg = im.width * k, hgt = im.height * k; // le sprite garde sa marge (halo)
        const a = f.k !== "braise" ? f.rot : Math.sin(t * 6 + f.ph) * 0.12;
        const co = Math.cos(a), si = Math.sin(a);
        ctx.setTransform(co * s.dpr, si * s.dpr, -si * s.dpr, co * s.dpr, f.x * s.dpr, f.y * s.dpr);
        ctx.drawImage(im, -lg / 2, -hgt / 2, lg, hgt);
      }
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      // un flocon manqué (qui fond en bas) casse la série ; les braises qui tombent, c'est très bien
      if (s.chutes.some((f) => f.k !== "braise" && f.y - f.r >= s.h)) s.combo = 0;
      s.chutes = s.chutes.filter((f) => f.y - f.r < s.h);
      // petites gerbes et points qui s'envolent
      s.eclats = s.eclats.filter((e) => now - e.t0 < 700);
      for (const e of s.eclats) {
        const k = (now - e.t0) / 700;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = e.coul;
        for (const p of e.ps) { ctx.beginPath(); ctx.arc(e.x + p.dx * k * 60 * s.unite, e.y + p.dy * k * 60 * s.unite, 3 * s.unite * (1 - k) + 1, 0, 7); ctx.fill(); }
        ctx.font = `700 ${Math.round(22 * s.unite)}px system-ui, sans-serif`; ctx.textAlign = "center";
        ctx.fillText(e.txt, e.x, e.y - k * 40 * s.unite);
        ctx.globalAlpha = 1;
      }
      if (s.flash > 0) { ctx.fillStyle = `rgba(255,90,60,${s.flash * 0.25})`; ctx.fillRect(0, 0, s.w, s.h); s.flash = Math.max(0, s.flash - dt * 3); }
      // l'affichage (score, chrono) ne se met à jour que s'il change : pas de rendu React à chaque image
      const cleHud = `${Math.round(s.score)}|${s.combo}|${Math.ceil(reste)}`;
      if (cleHud !== s.hud) { s.hud = cleHud; setHud({ score: Math.round(s.score), combo: s.combo, mult: mult(s.combo), reste: Math.ceil(reste) }); }
      if (reste <= 0) { terminer(); return; }
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", taille); };
  }, [phase, terminer]);

  const toucher = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const s = S.current;
    if (phase !== "jeu" || s.fini) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const x = ev.clientX - r.left, y = ev.clientY - r.top;
    // le plus proche sous le doigt, avec une marge généreuse pour les petits écrans
    let best = -1, d = Infinity;
    s.chutes.forEach((f, i) => { const dd = Math.hypot(f.x - x, f.y - y); if (dd < f.r * 1.35 + 10 && dd < d) { d = dd; best = i; } });
    if (best < 0) return;
    const f = s.chutes[best];
    s.chutes.splice(best, 1);
    let txt: string, coul: string;
    if (f.k === "braise") {
      s.score = Math.max(0, s.score + POINTS.braise); s.combo = 0; s.flash = 1;
      txt = String(POINTS.braise); coul = "#ff8a5c";
      musique.plouf();
    } else {
      s.combo++;
      const pts = POINTS[f.k] * mult(s.combo);
      s.score += pts;
      txt = `+${pts}`; coul = f.k === "dore" ? "#ffe7a3" : "#e6f6ff";
      if (f.k === "dore") musique.scintillement(); else musique.bloup();
    }
    s.eclats.push({ x: f.x, y: f.y, t0: performance.now(), txt, coul, ps: Array.from({ length: 8 }, (_, i) => ({ dx: Math.cos((i / 8) * 6.28), dy: Math.sin((i / 8) * 6.28) })) });
  };

  const contenu = (
    <div className="fixed inset-0 z-[200] flex flex-col bg-[#0a1028]" role="dialog" aria-label="Pluie de flocons">
      {/* fond givré (assombri et adouci pour bien voir les flocons), avec un voile plus sombre sur les bords */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <picture className="pointer-events-none absolute inset-0">
        <source media="(min-aspect-ratio: 1/1)" srcSet="/peche/noel/fond-jeu-large.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/noel/fond-jeu.webp" alt="" className="h-full w-full object-cover" />
      </picture>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,12,34,0)_0%,rgba(6,8,24,.5)_100%)]" />
      {/* flocons d'ambiance */}
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(2px_2px_at_20%_30%,#fff,transparent),radial-gradient(1.5px_1.5px_at_70%_20%,#fff,transparent),radial-gradient(2px_2px_at_40%_70%,#fff,transparent),radial-gradient(1.5px_1.5px_at_85%_60%,#fff,transparent),radial-gradient(1px_1px_at_10%_85%,#fff,transparent)]" />
      <div className="relative z-10 mx-auto flex w-full max-w-[640px] items-center justify-between gap-2 px-4 pb-2 pt-[max(.75rem,env(safe-area-inset-top))]">
        <div className="rounded-2xl bg-black/30 px-3 py-1.5 text-center">
          <p className="text-[10px] uppercase tracking-wider text-ink-soft/70">Score</p>
          <p className="font-display text-xl font-bold tabular-nums text-white">{hud.score}</p>
        </div>
        <div className="text-center">
          <p className={`font-display text-3xl font-bold tabular-nums ${hud.reste <= 5 && phase === "jeu" ? "text-[#ff9a7a]" : "text-white"}`}>{hud.reste}</p>
          <div className="mx-auto mt-1 h-1 w-28 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#bfe6ff] transition-[width] duration-300" style={{ width: `${(hud.reste / DUREE) * 100}%` }} /></div>
        </div>
        <div className="rounded-2xl bg-black/30 px-3 py-1.5 text-center">
          <p className="text-[10px] uppercase tracking-wider text-ink-soft/70">Combo</p>
          <p className={`font-display text-xl font-bold tabular-nums ${hud.mult > 1 ? "text-[#ffe7a3]" : "text-white"}`}>×{hud.mult}</p>
        </div>
      </div>
      <canvas ref={cv} onPointerDown={toucher} className="relative z-10 mx-auto min-h-0 w-full max-w-[640px] flex-1 touch-none select-none sm:rounded-t-[32px] sm:border-x sm:border-t sm:border-[#bfe6ff]/10" />

      {phase !== "jeu" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-5 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-[#bfe6ff]/30 bg-[#0e1a36]/95 p-5 text-center shadow-[0_0_50px_rgba(140,200,255,.25)]">
            {phase === "intro" && (
              <>
                <p className="font-display text-2xl font-bold text-white">Pluie de flocons</p>
                <p className="mt-1 text-sm text-ink-soft">Touche les flocons avant qu&apos;ils ne fondent !</p>
                <ul className="mt-4 space-y-2 text-left text-sm text-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <li className="flex items-center gap-3"><img src={SPRITES.flocon} alt="" className="h-8 w-8 object-contain" />Flocon : <strong>+3</strong></li>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <li className="flex items-center gap-3"><img src={SPRITES.dore} alt="" className="h-8 w-8 object-contain" />Flocon doré : <strong className="text-[#ffe7a3]">+10</strong></li>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <li className="flex items-center gap-3"><img src={SPRITES.braise} alt="" className="h-8 w-8 object-contain" />Braise : <strong className="text-[#ff9a7a]">−8</strong> et la série s&apos;arrête</li>
                </ul>
                <p className="mt-3 text-xs text-ink-soft/80">Enchaîne les flocons pour multiplier tes points (jusqu&apos;à ×4).</p>
                <div className="mt-5 flex justify-center gap-2">
                  <button type="button" onClick={fermer} className="rounded-full bg-white/10 px-4 py-2 text-sm text-ink hover:bg-white/20">Plus tard</button>
                  <button type="button" onClick={commencer} className="pe-bouton rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] px-6 py-2 text-sm font-bold text-[#0f2a4a]">C&apos;est parti !</button>
                </div>
                <p className="mt-3 text-[11px] text-ink-soft/60">{restantes} partie{restantes > 1 ? "s" : ""} restante{restantes > 1 ? "s" : ""} aujourd&apos;hui</p>
              </>
            )}
            {phase === "envoi" && <p className="py-6 text-ink">Le givre se dépose…</p>}
            {phase === "fin" && (
              <>
                <p className="font-display text-2xl font-bold text-white">Bravo !</p>
                <p className="mt-1 text-sm text-ink-soft">Score : <strong className="text-white">{hud.score}</strong></p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ECLAT} alt="" className="pe-flotte h-14 w-auto" />
                  <span className="font-display text-3xl font-bold" style={{ color: GLACE }}>+{gain}</span>
                </div>
                <p className="text-xs text-ink-soft">Éclats de givre</p>
                <button type="button" onClick={fermer} className="pe-bouton mt-5 rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] px-6 py-2 text-sm font-bold text-[#0f2a4a]">Continuer</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(contenu, document.body);
}

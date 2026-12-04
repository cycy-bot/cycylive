"use client";

// « Mon Nébularium » : tout ce qui fait grandir la bulle, au même endroit et en un coup d'œil.
// Niveau et XP, ce que rapportent le Cœur et chaque créature, et les boutons pour améliorer
// (créatures, machines, couveuse) ou activer les pouvoirs des décorations.

import { useEffect, useRef, useState } from "react";
import { appel, COULEUR_RARETE, nombre, petit, POUSSIERE, type Catalogue, type Etat } from "./api";
import { srcCreature, srcDeco } from "./moteur";
import { musique } from "./musique";
import { Elements, NomCreature } from "./NomCreature";

type P = { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void; renommer: () => void; section?: string; choisir?: (k: string) => void };

const SECTIONS = [["neb", "Nébularium", "/peche/objets/coeur-nebularium.webp"], ["creatures", "Créatures", "/peche/icones/collection.webp"], ["machines", "Machines", "/peche/objets/pulsar.webp"], ["pouvoirs", "Pouvoirs", "/peche/decos/boite-musique.webp"]] as const;
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;

function Prix({ n, ok }: { n: number; ok: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${ok ? "" : "opacity-70"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={POUSSIERE} alt="" className="h-3.5 w-3.5" />{nombre(n)}
    </span>
  );
}
/** Valeur actuelle → valeur suivante, bien lisible. */
function Gain({ avant, apres, unite }: { avant: string; apres?: string | null; unite: string }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1 text-[12px] tabular-nums">
      <strong className="text-[#ffe7a3]">{avant}</strong>
      {apres && <><span className="text-ink-soft/60">→</span><strong className="text-[#8ff0b5]">{apres}</strong></>}
      <span className="text-ink-soft/70">{unite}</span>
    </span>
  );
}

export default function Gestion({ etat, cat, majEtat, toast, aller, renommer, section: debut, choisir }: P) {
  type Cle = (typeof SECTIONS)[number][0];
  const valide = (k?: string): k is Cle => SECTIONS.some(([c]) => c === k);
  const [section, setSectionLocale] = useState<Cle>(valide(debut) ? debut : "neb");
  // le bandeau du bas peut changer de catégorie pendant que la fenêtre est ouverte
  useEffect(() => { if (valide(debut)) setSectionLocale(debut); }, [debut]);
  const setSection = (k: Cle) => { setSectionLocale(k); choisir?.(k); };
  const [occupe, setOccupe] = useState(false);
  const recu = useRef(Date.now());
  useEffect(() => { recu.current = Date.now(); }, [etat]);
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const ecoule = () => (Date.now() - recu.current) / 1000;

  const faire = async (action: string, corps: Record<string, unknown>, ok: string) => {
    if (occupe) return;
    setOccupe(true);
    try { majEtat(await appel(action, corps)); musique.tinte(); toast(ok, "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };

  const N = etat.niveau;
  const pct = Math.min(100, (N.xp / N.besoin) * 100);
  const carte = "rounded-3xl border border-white/10 bg-card/80 p-3 sm:p-4";
  const bouton = "pe-bouton pe-or shrink-0 rounded-full px-3 py-1.5 text-xs font-bold disabled:opacity-45";
  const evoluables = new Set(etat.creatures.filter((c) => c.s < 3 && c.n >= (etat.fusionNiv ?? 1) && etat.creatures.filter((x) => x.e === c.e && x.s === c.s && x.n >= (etat.fusionNiv ?? 1)).length >= 3).map((c) => c.id));
  const creatures = [...etat.creatures].sort((a, b) => b.parCalin - a.parCalin);
  const meilleur = creatures[0]?.parCalin || 0;
  const pouvoirs = Object.entries(etat.boosts || {});

  return (
    <div className="mx-auto max-w-4xl">
      {/* en-tête : niveau, XP, chiffres clés */}
      <div className={`${carte} mb-4 flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4`}>
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full sm:h-24 sm:w-24" style={{ background: `conic-gradient(#ffd36b ${pct * 3.6}deg, rgba(255,255,255,.1) 0)` }}>
          <div className="flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full bg-[#1a0f38] sm:h-[84px] sm:w-[84px]">
            <span className="text-[8px] uppercase tracking-wider text-ink-soft/70 sm:text-[10px]">Niveau</span>
            <span className="font-display text-2xl font-bold leading-none text-[#ffe7a3] sm:text-3xl">{N.n}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={renommer} className="inline-flex max-w-full items-center gap-1.5 text-lg font-semibold text-ink hover:text-[#ffe7a3]" style={{ fontFamily: "var(--font-peche), Georgia, serif", fontStyle: "italic" }}>
            <span className="truncate">{etat.nom}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/peche/icones/crayon2.webp" alt="Renommer" className="h-4 w-4" />
          </button>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffd36b] to-[#ff9fd2]" style={{ width: `${pct}%` }} /></div>
          <p className="mt-1 text-[11px] text-ink-soft sm:text-xs"><strong className="text-ink">{nombre(N.xp)}</strong> / {nombre(N.besoin)} XP avant le niveau {N.n + 1}</p>
        </div>
        <div className="grid w-full grid-cols-3 gap-2 text-center sm:w-auto">
          {[
            ["Par toucher du Cœur", `+${petit(etat.coeur.parTap)}`],
            ["Meilleur câlin", `+${petit(meilleur)}`],
            ["Automatique", etat.auto?.parSec ? `+${petit(etat.auto.parSec)}/s` : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-white/5 px-2 py-2">
              <p className="text-base font-bold tabular-nums text-[#ffe7a3]">{v}</p>
              <p className="text-[10px] leading-tight text-ink-soft/70">{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* onglets */}
      {/* 4 catégories, bien visibles : icône + nom */}
      <div className="sticky -top-3 z-10 mb-3 grid grid-cols-4 gap-1.5 rounded-3xl bg-[#140b2e]/95 p-1.5 sm:-top-5">
        {SECTIONS.map(([k, nom, ic]) => (
          <button key={k} type="button" onClick={() => setSection(k)} className={`flex flex-col items-center gap-0.5 rounded-2xl border px-1 py-1.5 text-[11px] font-semibold transition sm:flex-row sm:justify-center sm:gap-2 sm:py-2 sm:text-sm ${section === k ? "border-[#ffe7a3]/60 bg-[#ffe7a3]/15 text-ink shadow-[0_0_18px_rgba(255,211,107,.18)]" : "border-white/10 bg-white/5 text-ink-soft hover:bg-white/10"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ic} alt="" className="h-7 w-7 object-contain" />{nom}
          </button>
        ))}
      </div>

      {section === "neb" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={carte}>
            <p className="font-semibold text-ink">Cœur du Nébularium</p>
            <p className="mt-1 text-xs text-ink-soft/80">Chaque toucher donne de la Poussière et 1 XP.</p>
            <p className="mt-2"><Gain avant={`+${petit(etat.coeur.parTap)}`} apres={etat.coeur.parTapSuivant ? `+${petit(etat.coeur.parTapSuivant)}` : null} unite="par toucher (au niveau suivant)" /></p>
          </div>
          <div className={carte}>
            <p className="font-semibold text-ink">Multiplicateur de gains</p>
            <p className="mt-1 text-xs text-ink-soft/80">S&apos;applique au Cœur, aux câlins et aux machines.</p>
            <p className="mt-2"><Gain avant={`×${petit(etat.coeur.mult)}`} apres={etat.coeur.multSuivant ? `×${petit(etat.coeur.multSuivant)}` : null} unite="" /></p>
          </div>
          <div className={carte}>
            <p className="font-semibold text-ink">Place pour les créatures</p>
            <p className="mt-1 text-xs text-ink-soft/80">+2 places à chaque niveau.</p>
            <p className="mt-2"><Gain avant={`${etat.creatures.length} / ${etat.maxCreatures}`} apres={etat.coeur.capaciteSuivante && etat.coeur.capaciteSuivante > etat.maxCreatures ? `${etat.coeur.capaciteSuivante}` : null} unite="créatures" /></p>
          </div>
          <div className={carte}>
            <p className="font-semibold text-ink">Gagner de l&apos;XP</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft/80">Touche le Cœur, pêche, fais évoluer tes créatures, termine les missions et les chapitres de l&apos;Histoire, ouvre les coffres.</p>
          </div>
        </div>
      )}

      {section === "creatures" && (
        creatures.length === 0 ? <p className={`${carte} text-center text-sm text-ink-soft`}>Pas encore de créature : va pêcher !</p> : (
          <div className="space-y-2">
            {creatures.map((c) => (
              <div key={c.id} className={`${carte} flex flex-wrap items-center gap-3 !py-2.5`}>
                <div className="relative h-12 w-12 shrink-0">
                  <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${COULEUR_RARETE[c.rarete]}55, transparent 70%)` }} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={srcCreature(c.e, c.s)} alt="" className="relative h-full w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-ink"><NomCreature id={c.id} nom={c.nom} majEtat={majEtat} toast={toast} /><span className="shrink-0 text-xs font-semibold text-[#ffe7a3]">Niv. {c.n}/{cat.niveauMax}</span></p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <Elements e={c.e} cat={cat} />
                    <Gain avant={`+${petit(c.parCalin)}`} apres={c.parCalinSuivant ? `+${petit(c.parCalinSuivant)}` : null} unite="par câlin" />
                  </div>
                  {c.parCalinEvol && (
                    <p className="mt-0.5 text-[11px] text-ink-soft/80">Une fois évoluée : <strong className="text-[#c79bff]">+{petit(c.parCalinEvol)}</strong> par câlin</p>
                  )}
                </div>
                <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
                  {evoluables.has(c.id) && (
                    <button type="button" onClick={() => aller("fusion")} className="pe-bouton pe-violet rounded-full px-3 py-1.5 text-xs font-bold">Faire évoluer</button>
                  )}
                  {c.n < cat.niveauMax ? (
                    <button type="button" disabled={occupe || etat.poussiere < c.cout} onClick={() => faire("ameliorer", { id: c.id }, `${c.nom} passe au niveau ${c.n + 1} !`)} className={`${bouton} ml-auto flex flex-col items-center leading-tight`}>
                      Améliorer<Prix n={c.cout} ok={etat.poussiere >= c.cout} />
                    </button>
                  ) : <span className="text-xs font-semibold text-[#8ff0b5]">Niveau max ✓</span>}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {section === "machines" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(cat.machines || {}).map(([k, m]) => {
            const e = etat.auto?.machines[k];
            const n = e?.n || 0;
            const effet = (x: number) => (k === "pulsar" ? `${x} battement${x > 1 ? "s" : ""}/s` : `${(0.2 * x).toFixed(1).replace(".", ",")} câlin/s par créature`);
            return (
              <div key={k} className={`${carte} flex flex-wrap items-center gap-3 sm:flex-nowrap`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/peche/objets/${k}.webp`} alt="" className="h-16 w-16 shrink-0 object-contain" style={e?.bloque ? { filter: "brightness(0) opacity(.35)" } : undefined} />
                <div className="min-w-[11rem] flex-1">
                  <p className="font-semibold text-ink">{e?.bloque ? "???" : m.nom} <span className="text-xs font-normal text-ink-soft">{e?.bloque ? "" : `· Niv. ${n}/${m.max}`}</span></p>
                  {e?.bloque ? <p className="text-xs text-ink-soft/80">Se débloque au niveau {e.niv} du Nébularium.</p> : (
                    <>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffd36b]" style={{ width: `${(n / m.max) * 100}%` }} /></div>
                      <p className="mt-1"><Gain avant={n ? effet(n) : "Pas installée"} apres={n < m.max ? effet(n + 1) : null} unite="" /></p>
                    </>
                  )}
                </div>
                {!e?.bloque && n < m.max && (
                  <button type="button" disabled={occupe || etat.poussiere < (e?.prix || 0)} onClick={() => faire("machine", { cle: k }, n ? `${m.nom} améliorée !` : `${m.nom} installée !`)} className={`${bouton} ml-auto flex flex-col items-center leading-tight`}>
                    {n ? "Améliorer" : "Installer"}<Prix n={e?.prix || 0} ok={etat.poussiere >= (e?.prix || 0)} />
                  </button>
                )}
              </div>
            );
          })}
          {etat.couveuse && (
            <div className={`${carte} flex flex-wrap items-center gap-3 sm:flex-nowrap`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcDeco("couveuse-etoile")} alt="" className="h-16 w-16 shrink-0 object-contain" />
              <div className="min-w-[11rem] flex-1">
                <p className="font-semibold text-ink">Couveuse <span className="text-xs font-normal text-ink-soft">· {etat.couveuse.places}/{etat.couveuse.max} places</span></p>
                <p className="mt-1"><Gain avant={`${etat.couveuse.places} œuf${etat.couveuse.places > 1 ? "s" : ""}`} apres={etat.couveuse.places < etat.couveuse.max ? `${etat.couveuse.places + 1}` : null} unite="à la fois" /></p>
                {etat.couveuse.places < etat.couveuse.max && etat.niveau.n < etat.couveuse.niv && <p className="text-[11px] text-ink-soft/70">Place suivante au niveau {etat.couveuse.niv}</p>}
              </div>
              {etat.couveuse.places < etat.couveuse.max && etat.niveau.n >= etat.couveuse.niv && (
                <button type="button" disabled={occupe || etat.poussiere < etat.couveuse.prix} onClick={() => faire("couveuse", {}, "Ta couveuse a une place de plus !")} className={`${bouton} ml-auto flex flex-col items-center leading-tight`}>
                  +1 place<Prix n={etat.couveuse.prix} ok={etat.poussiere >= etat.couveuse.prix} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {section === "pouvoirs" && (
        pouvoirs.length === 0 ? (
          <div className={`${carte} text-center text-sm text-ink-soft`}>
            Aucune décoration à pouvoir posée. Elles s&apos;achètent à la boutique (boîte à musique, fontaine, horloge…).
            <div className="mt-3"><button type="button" onClick={() => aller("boutique:decos")} className="pe-bouton pe-violet rounded-full px-4 py-1.5 text-xs font-bold">Voir les décorations</button></div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {pouvoirs.map(([k, bo]) => {
              const fin = bo.fin - ecoule(), rech = bo.pret - ecoule();
              return (
                <div key={k} className={`${carte} flex flex-wrap items-center gap-3 sm:flex-nowrap ${fin > 0 ? "border-[#ffe7a3]/40" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={srcDeco(k)} alt="" className="h-14 w-14 shrink-0 object-contain" />
                  <div className="min-w-[11rem] flex-1">
                    <p className="font-semibold text-ink">{cat.decos[k]?.nom}</p>
                    <p className="text-[11px] leading-snug text-ink-soft/80">{cat.boosts?.[k]?.texte}</p>
                  </div>
                  {fin > 0 ? <span className="shrink-0 rounded-full bg-[#ffe7a3]/15 px-3 py-1 text-xs font-bold tabular-nums text-[#ffe7a3]">Actif · {mmss(fin)}</span>
                    : rech > 0 ? <span className="shrink-0 text-xs tabular-nums text-ink-soft">Prêt dans {Math.ceil(rech / 60)} min</span>
                    : <button type="button" disabled={occupe} onClick={() => faire("activer", { cle: k }, `${cat.decos[k]?.nom} : ${cat.boosts?.[k]?.texte}`)} className={bouton}>Activer</button>}
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

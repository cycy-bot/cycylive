"use client";

// « Mon Nébularium » : tout ce qui fait grandir la bulle, au même endroit et en un coup d'œil.
// Niveau et XP, ce que rapportent le Cœur et chaque créature, et les boutons pour améliorer
// (créatures, machines, couveuse) ou activer les pouvoirs des décorations.

import { useEffect, useRef, useState } from "react";
import { appel, signaler, COULEUR_RARETE, NOMS_RARETE, nombre, numero, numeroTxt, petit, POUSSIERE, type Catalogue, type Creature, type Etat } from "./api";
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
  const meilleur = Math.max(0, ...etat.creatures.map((c) => c.parCalin));
  // tri et filtres de la liste des créatures ; l'ordre est figé tant qu'on ne change pas de tri,
  // pour qu'une créature améliorée reste à sa place (on peut l'améliorer plusieurs fois de suite)
  const [tri, setTri] = useState<"espece" | "gain" | "niveau" | "rarete" | "stade" | "nom">("espece");
  const [filtre, setFiltre] = useState<"toutes" | "ameliorables" | "commune" | "rare" | "epique" | "legendaire">("toutes");
  const ordre = useRef<{ cle: string; ids: number[] }>({ cle: "", ids: [] });
  const idsTxt = etat.creatures.map((c) => c.id).sort((a, b) => a - b).join(",");
  if (ordre.current.cle !== tri + "|" + idsTxt) {
    const R: Record<string, number> = { commune: 0, rare: 1, epique: 2, legendaire: 3 };
    const num = (e: string) => numero(cat, e);
    const cmp: Record<string, (a: Creature, b: Creature) => number> = {
      // par espèce (N°1, N°2…), puis bébé → jeune → adulte, puis niveau croissant
      espece: (a, b) => num(a.e) - num(b.e) || a.s - b.s || a.n - b.n || a.id - b.id,
      gain: (a, b) => b.parCalin - a.parCalin,
      niveau: (a, b) => b.n - a.n || b.parCalin - a.parCalin,
      rarete: (a, b) => R[b.rarete] - R[a.rarete] || b.n - a.n,
      stade: (a, b) => b.s - a.s || b.n - a.n,
      nom: (a, b) => a.nom.localeCompare(b.nom, "fr"),
    };
    ordre.current = { cle: tri + "|" + idsTxt, ids: [...etat.creatures].sort(cmp[tri]).map((c) => c.id) };
  }
  const parId = new Map(etat.creatures.map((c) => [c.id, c]));
  const creatures = ordre.current.ids.map((id) => parId.get(id)!).filter(Boolean).filter((c) =>
    filtre === "toutes" ? true : filtre === "ameliorables" ? !c.amour && c.n < cat.niveauMax && c.cout <= etat.poussiere : c.rarete === filtre);
  const [flash, setFlash] = useState<number | null>(null);
  const ameliorer = async (id: number) => {
    try {
      majEtat(await appel("ameliorer", { id }));
      musique.tinte();
      setFlash(id); setTimeout(() => setFlash((f) => (f === id ? null : f)), 700);
    } catch (e) { toast((e as Error).message, "erreur"); }
  };
  // relâcher : un premier toucher demande confirmation (3 s), le second relâche
  const [aRelacher, setARelacher] = useState<number | null>(null);
  useEffect(() => { if (aRelacher == null) return; const t = setTimeout(() => setARelacher(null), 3000); return () => clearTimeout(t); }, [aRelacher]);
  const relacher = async (c: Creature) => {
    if (aRelacher !== c.id) { setARelacher(c.id); return; }
    setARelacher(null);
    try { const n = await appel("relacher", { id: c.id }); majEtat(n); toast(`${c.nom} est retournée dans la mer de nébuleuses (+${nombre(Number(n.resultat?.gain) || 0)} ✦)`, "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
  };
  // voir dans le Nébularium : la fenêtre se ferme, la créature est choisie et sa fiche s'ouvre
  const voir = (id: number) => { aller("nebularium"); setTimeout(() => signaler("voir-creature", { id }), 80); };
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
        <>
          {/* trier / filtrer */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-ink-soft">
              Trier par
              <select value={tri} onChange={(e) => setTri(e.target.value as typeof tri)} className="rounded-full border border-white/15 bg-[#1a0f38] px-2.5 py-1 text-xs font-semibold text-ink">
                <option value="espece">Espèce</option>
                <option value="gain">Gain par câlin</option>
                <option value="niveau">Niveau</option>
                <option value="rarete">Rareté</option>
                <option value="stade">Stade d&apos;évolution</option>
                <option value="nom">Nom</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-1">
              {([["toutes", "Toutes"], ["ameliorables", "Améliorables"], ["commune", NOMS_RARETE.commune], ["rare", NOMS_RARETE.rare], ["epique", NOMS_RARETE.epique], ["legendaire", NOMS_RARETE.legendaire]] as const).map(([k, nom]) => (
                <button key={k} type="button" onClick={() => setFiltre(k)} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${filtre === k ? "bg-[#ffe7a3] text-[#3b1a6e]" : "bg-white/5 text-ink-soft hover:bg-white/10"}`} style={filtre !== k && COULEUR_RARETE[k] ? { color: COULEUR_RARETE[k] } : undefined}>{nom}</button>
              ))}
            </div>
          </div>
          {creatures.length === 0 ? <p className={`${carte} text-center text-sm text-ink-soft`}>{etat.creatures.length ? "Aucune créature ne correspond à ce filtre." : "Pas encore de créature : va pêcher !"}</p> : (
          <div className="space-y-2">
            {creatures.map((c, i) => {
              const nmax = c.nmax || cat.niveauMax;
              // en tri par espèce : un petit titre avant chaque espèce
              const titre = tri === "espece" && (i === 0 || creatures[i - 1].e !== c.e);
              const nbEsp = titre ? creatures.filter((x) => x.e === c.e).length : 0;
              const max = c.n >= nmax;
              const assez = etat.poussiere >= c.cout;
              return (
              <div key={c.id}>
              {titre && (
                <p className="mb-1.5 mt-3 flex items-center gap-2 px-1 text-xs font-semibold text-ink-soft first:mt-0">
                  <span className="rounded-full bg-[#ffe7a3]/15 px-2 py-0.5 font-bold tabular-nums text-[#ffe7a3]">{numeroTxt(numero(cat, c.e))}</span>
                  <span className="text-ink">{cat.especes[c.e]?.noms[0]}</span>
                  <span className="text-ink-soft/60">· {nbEsp}</span>
                  <span className="h-px flex-1 bg-white/10" />
                </p>
              )}
              <div className={`${carte} flex flex-wrap items-center gap-3 !py-2.5 transition ${flash === c.id ? "border-[#ffe7a3]/70 shadow-[0_0_20px_rgba(255,211,107,.3)]" : ""}`}>
                <div className="relative h-12 w-12 shrink-0">
                  <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${COULEUR_RARETE[c.rarete]}55, transparent 70%)` }} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={srcCreature(c.e, c.s)} alt="" className="relative h-full w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex min-w-0 items-center text-sm font-bold text-ink"><NomCreature id={c.id} nom={c.nom} majEtat={majEtat} toast={toast} /></p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <Elements e={c.e} cat={cat} />
                    <span className="text-[10px]" style={{ color: COULEUR_RARETE[c.rarete] }}>{NOMS_RARETE[c.rarete]} · {["Bébé", "Jeune", "Adulte"][c.s - 1]}</span>
                  </div>
                  <p className="mt-0.5"><Gain avant={`+${petit(c.parCalin)}`} apres={c.parCalinSuivant && petit(c.parCalinSuivant) !== petit(c.parCalin) ? `+${petit(c.parCalinSuivant)}` : null} unite="par câlin" /></p>
                  {c.parCalinEvol && <p className="text-[11px] text-ink-soft/80">Une fois évoluée : <strong className="text-[#c79bff]">+{petit(c.parCalinEvol)}</strong> par câlin</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => voir(c.id)} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-white/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/peche/icones/nebularium.webp" alt="" className="h-3.5 w-3.5 object-contain" />Voir dans le Nébularium
                    </button>
                    {!c.amour && (
                      <button type="button" onClick={() => relacher(c)} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${aRelacher === c.id ? "bg-[#ff7a9a]/20 text-[#ffb3c0] ring-1 ring-[#ff7a9a]/50" : "text-ink-soft/70 hover:bg-white/5 hover:text-[#ffb3c0]"}`}>
                        {aRelacher === c.id ? "Confirmer : la relâcher ?" : "Relâcher"}
                      </button>
                    )}
                  </div>
                </div>
                {/* niveau bien visible, au-dessus du bouton */}
                <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                  {evoluables.has(c.id) && (
                    <button type="button" onClick={() => aller("fusion")} className="pe-bouton pe-violet rounded-full px-3 py-2 text-xs font-bold">Faire évoluer</button>
                  )}
                  <div className="flex w-[8.5rem] flex-col items-stretch gap-1">
                    <div className="flex items-baseline justify-between px-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-ink-soft/70">Niveau</span>
                      <span className="text-sm font-bold tabular-nums text-[#ffe7a3]">{c.n}<span className="text-[11px] font-semibold text-ink-soft/60"> / {nmax}</span></span>
                    </div>
                    {c.amour ? (
                      // Givrou : pas de Poussière, une jauge d'amour qui se remplit avec les câlins et les repas
                      <>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffb3e6] to-[#bfe6ff]" style={{ width: `${max ? 100 : (c.amour.pts / Math.max(1, c.amour.besoin)) * 100}%` }} /></div>
                        <span className="rounded-full bg-[#bfe6ff]/10 py-1.5 text-center text-[11px] font-bold text-[#bfe6ff]">{max ? "Amour au maximum ✓" : `Amour ${c.amour.pts} / ${c.amour.besoin}`}</span>
                      </>
                    ) : (<>
                    <div className="flex gap-0.5">
                      {Array.from({ length: cat.niveauMax }, (_, k) => (
                        <span key={k} className={`h-1.5 flex-1 rounded-full ${k < c.n ? "bg-gradient-to-r from-[#ffd36b] to-[#ff9fd2]" : "bg-white/10"}`} />
                      ))}
                    </div>
                    {max ? <span className="rounded-full bg-[#8ff0b5]/10 py-1.5 text-center text-xs font-bold text-[#8ff0b5]">Niveau max ✓</span> : (
                      <button type="button" disabled={!assez} onClick={() => ameliorer(c.id)} className="pe-bouton pe-or flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold disabled:opacity-45">
                        +1 niveau <Prix n={c.cout} ok={assez} />
                      </button>
                    )}
                    </>)}
                  </div>
                </div>
              </div>
              </div>
              );
            })}
          </div>
          )}
        </>
      )}

      {section === "machines" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(cat.machines || {}).map(([k, m]) => {
            const e = etat.auto?.machines[k];
            const n = e?.n || 0;
            const effet = (x: number) => (k === "pulsar" ? `${String(0.5 * x).replace(".", ",")} battement${x > 1 ? "s" : ""}/s` : `${(0.1 * x).toFixed(1).replace(".", ",")} câlin/s par créature`);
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

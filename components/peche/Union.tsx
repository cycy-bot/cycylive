"use client";

// Union à l'Autel : deux créatures adultes d'éléments différents s'unissent 5 minutes,
// un œuf apparaît et rejoint la couveuse ; il éclot (5 min à 1 h selon sa rareté) en une créature hybride.

import { useEffect, useRef, useState } from "react";
import { appel, COULEUR_RARETE, NOMS_RARETE, nombre, type Catalogue, type Creature, type Etat } from "./api";
import { srcCreature } from "./moteur";
import { musique } from "./musique";
import { Element } from "./NomCreature";

type P = { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void };

const OEUF: Record<string, string> = { commune: "commun", rare: "rare", epique: "epique", legendaire: "legendaire" };
const ADJ: Record<string, string> = { commune: "commun", rare: "rare", epique: "épique", legendaire: "légendaire" };
export const srcOeuf = (rarete: string) => `/peche/oeufs/${OEUF[rarete] || "commun"}.webp`;
const mmss = (n: number) => (n >= 3600 ? `${Math.floor(n / 3600)} h ${String(Math.floor((n % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`);

/** Hybride obtenu en unissant deux espèces (null si elles ne sont pas compatibles). */
export function hybrideDe(cat: Catalogue, ea: string, eb: string): string | null {
  const el = (e: string) => cat.especes[e]?.elements || (cat.especes[e]?.element ? [cat.especes[e].element!] : []);
  const A = el(ea), B = el(eb);
  for (const [k, sp] of Object.entries(cat.especes)) {
    if (!sp.hybride || !sp.elements) continue;
    const [x, y] = sp.elements;
    if ((A.includes(x) && B.includes(y)) || (A.includes(y) && B.includes(x))) return k;
  }
  return null;
}

/** Compte à rebours local, recalé à chaque nouvel état. */
function useSecondes(etat: Etat) {
  const recu = useRef(Date.now());
  useEffect(() => { recu.current = Date.now(); }, [etat]);
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  return (dans: number) => Math.max(0, dans - (Date.now() - recu.current) / 1000);
}

export default function Union({ etat, cat, majEtat, toast, aller }: P) {
  const [choix, setChoix] = useState<number[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [ne, setNe] = useState<{ e: string; nom: string } | null>(null);
  const reste = useSecondes(etat);
  const adultes = etat.creatures.filter((c) => c.s === 3 && !cat.especes[c.e]?.special);
  const union = etat.union;
  const parent = (id: number) => etat.creatures.find((c) => c.id === id);
  const [a, b] = choix.map((id) => etat.creatures.find((c) => c.id === id)).filter(Boolean) as Creature[];
  const resultat = a && b ? hybrideDe(cat, a.e, b.e) : null;

  const basculer = (id: number) => setChoix((ch) => (ch.includes(id) ? ch.filter((x) => x !== id) : ch.length < 2 ? [...ch, id] : [ch[1], id]));

  const unir = async () => {
    if (occupe || !a || !b) return;
    setOccupe(true);
    try {
      majEtat(await appel("unir", { ids: [a.id, b.id] }));
      musique.coeur();
      toast(`${a.nom} et ${b.nom} s'unissent à l'Autel…`, "ok");
      setChoix([]);
    } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const eclore = async (id: number) => {
    if (occupe) return;
    setOccupe(true);
    try {
      const n = await appel("eclore", { id });
      majEtat(n);
      musique.eclosion();
      setNe({ e: String(n.resultat?.e), nom: String(n.resultat?.nom) });
    } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const ameliorer = async () => {
    if (occupe) return;
    setOccupe(true);
    try { majEtat(await appel("couveuse")); musique.tinte(); toast("Ta couveuse peut accueillir un œuf de plus !", "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };

  const carte = "rounded-3xl border border-white/10 bg-card/80 p-4";
  const hybrides = Object.entries(cat.especes).filter(([, sp]) => sp.hybride);
  const couvee = etat.couvee || [];
  const cv = etat.couveuse;

  if (!etat.autel) {
    return (
      <div className={`${carte} mx-auto max-w-lg text-center`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/decos/autel-fusion.webp" alt="" className="mx-auto h-28 w-28 object-contain" />
        <p className="mt-2 text-sm text-ink-soft">Il te faut d&apos;abord l&apos;<strong className="text-ink">Autel de l&apos;Union</strong> : il s&apos;achète à la boutique.</p>
        <button type="button" onClick={() => aller("boutique")} className="pe-bouton pe-violet mt-3 rounded-full px-5 py-2 text-sm font-bold">Aller à la boutique</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {ne && (
        <div className={`${carte} pe-pop relative overflow-hidden text-center`}>
          <span className="pe-rayons absolute left-1/2 top-[30%] aspect-square w-[120%] max-w-xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={srcCreature(ne.e, 1)} alt="" className="pe-flotte relative mx-auto h-32 w-32 object-contain" />
          <p className="relative mt-1 text-sm text-ink-soft">L&apos;œuf a éclos !</p>
          <h3 className="relative font-display text-2xl font-bold text-ink">{ne.nom}</h3>
          <div className="relative mt-3 flex justify-center gap-2">
            <button type="button" onClick={() => { setNe(null); aller("nebularium"); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-white/20">Voir au Nébularium</button>
            <button type="button" onClick={() => setNe(null)} className="pe-bouton pe-violet rounded-full px-5 py-2 text-sm font-bold">Continuer</button>
          </div>
        </div>
      )}

      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/decos/autel-fusion.webp" alt="" className="h-20 w-20 object-contain" />
        <p className="text-sm text-ink-soft">
          Réunis <strong className="text-ink">2 créatures adultes au niveau {cat.niveauMax}, d&apos;éléments différents</strong> : elles s&apos;unissent 5 minutes à l&apos;Autel, puis un <strong className="text-ink">œuf</strong> apparaît. Il rejoint la couveuse et éclot en une <strong className="text-ink">créature hybride</strong> aux deux éléments. Une union à la fois.
        </p>
      </div>

      {/* union en cours, ou choix du couple */}
      {union ? (
        <div className={`${carte} text-center`}>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb3dd]">Union en cours</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            {[union.a, union.b].map((id) => { const c = parent(id); return c ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={id} src={srcCreature(c.e, c.s)} alt={c.nom} className="pe-flotte h-20 w-20 object-contain sm:h-24 sm:w-24" />
            ) : null; })}
          </div>
          <p className="pe-battement mx-auto -mt-14 mb-8 text-3xl text-[#ff8fc8] drop-shadow-[0_0_10px_#ff8fc8]">♥</p>
          <p className="font-display text-3xl font-bold tabular-nums text-ink">{mmss(reste(union.dans))}</p>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-ink-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={srcOeuf(cat.especes[union.e]?.rarete || "commune")} alt="" className="h-7 w-7 object-contain" />
            Un œuf <span style={{ color: COULEUR_RARETE[cat.especes[union.e]?.rarete || "commune"] }}>{ADJ[cat.especes[union.e]?.rarete || "commune"]}</span> se prépare…
          </p>
        </div>
      ) : (
        <div className={carte}>
          <p className="mb-3 text-center text-sm text-ink-soft">{adultes.length < 2 ? "Il te faut au moins 2 créatures adultes (fais évoluer tes créatures)." : `Choisis 2 créatures adultes au niveau ${cat.niveauMax} :`}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {adultes.map((c) => (
              <button key={c.id} type="button" disabled={c.n < cat.niveauMax} onClick={() => basculer(c.id)} title={c.n < cat.niveauMax ? `Niveau ${cat.niveauMax} requis pour s'unir` : undefined} className={`relative flex w-24 flex-col items-center rounded-2xl border-2 p-2 text-[11px] disabled:opacity-45 ${choix.includes(c.id) ? "border-[#ff9fd2] bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                <span className={`absolute right-1 top-1 rounded-full px-1.5 text-[9px] font-bold ${c.n >= cat.niveauMax ? "bg-[#8ff0b5]/20 text-[#8ff0b5]" : "bg-white/10 text-ink-soft"}`}>Niv. {c.n}/{cat.niveauMax}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(c.e, c.s)} alt="" className="h-14 w-14 object-contain" />
                <span className="mt-1 max-w-full truncate font-semibold text-ink">{c.nom}</span>
                <span className="mt-0.5 flex gap-0.5">
                  {(cat.especes[c.e]?.elements || [cat.especes[c.e]?.element]).filter(Boolean).map((k) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={k} src={`/peche/elements/${k}.webp`} alt={cat.elements?.[k!] || ""} title={cat.elements?.[k!]} className="h-4 w-4" />
                  ))}
                </span>
              </button>
            ))}
          </div>
          {a && b && (
            <div className="pe-pop mt-4 flex flex-col items-center gap-2 text-center">
              {resultat ? (
                <>
                  <p className="flex items-center gap-2 text-sm text-ink-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={srcOeuf(cat.especes[resultat].rarete)} alt="" className="h-10 w-10 object-contain" />
                    <span>Un œuf <strong style={{ color: COULEUR_RARETE[cat.especes[resultat].rarete] }}>{ADJ[cat.especes[resultat].rarete]}</strong> · union 5 min, puis {cat.couveeMin?.[cat.especes[resultat].rarete] || 5} min en couveuse</span>
                  </p>
                  <button type="button" disabled={occupe} onClick={unir} className="pe-bouton rounded-full bg-gradient-to-b from-[#ffb3dd] to-[#d94fa0] px-6 py-2 text-sm font-bold text-white">Unir</button>
                </>
              ) : (
                <p className="text-sm text-ink-soft">Ces deux-là ne sont pas encore compatibles… Regarde les recettes plus bas !</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* couveuse */}
      <div className={carte}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-bold text-ink">Couveuse <span className="text-sm font-normal text-ink-soft">· {couvee.length} / {cv?.places || 1} place{(cv?.places || 1) > 1 ? "s" : ""}{etat.oeufsAttente ? ` · ${etat.oeufsAttente} œuf${etat.oeufsAttente > 1 ? "s" : ""} en attente` : ""}</span></p>
          {cv && cv.places < cv.max && (
            etat.niveau.n < cv.niv
              ? <span className="text-xs text-ink-soft/70">Place supplémentaire au niveau {cv.niv}</span>
              : <button type="button" disabled={occupe || etat.poussiere < cv.prix} onClick={ameliorer} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-white/20">+1 place · {nombre(cv.prix)} ✦</button>
          )}
        </div>
        {couvee.length === 0 ? <p className="text-center text-sm text-ink-soft/70">Aucun œuf pour l&apos;instant.</p> : (
          <div className="flex flex-wrap justify-center gap-3">
            {couvee.map((o) => {
              const s = reste(o.dans);
              const pret = s <= 0;
              return (
                <div key={o.id} className="flex w-28 flex-col items-center rounded-2xl bg-white/5 p-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={srcOeuf(o.rarete)} alt="" className={`h-20 w-20 object-contain ${pret ? "pe-oeuf-pret" : ""}`} />
                  <p className="mt-1 text-[11px]" style={{ color: COULEUR_RARETE[o.rarete] }}>Œuf {ADJ[o.rarete]}</p>
                  {pret
                    ? <button type="button" disabled={occupe} onClick={() => eclore(o.id)} className="pe-bouton pe-or mt-1 rounded-full px-3 py-1 text-xs font-bold">Faire éclore</button>
                    : <p className="mt-1 font-semibold tabular-nums text-ink">{mmss(s)}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* recettes */}
      <div className={carte}>
        <p className="mb-3 font-display text-lg font-bold text-ink">Recettes d&apos;hybrides</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
          {hybrides.map(([k, sp]) => {
            const vu = (etat.vus[k] || 0) > 0;
            return (
              <div key={k} className="flex flex-col items-center rounded-2xl bg-white/5 p-2 text-center">
                <div className="flex items-center gap-1">
                  {sp.elements?.map((el, i) => (
                    <span key={el} className="flex items-center gap-1">{i > 0 && <span className="text-ink-soft">+</span>}<Element cle={el} nom={cat.elements?.[el]} /></span>
                  ))}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(k, 1)} alt="" className="mt-2 h-16 w-16 object-contain" style={vu ? undefined : { filter: "brightness(0) opacity(.35)" }} />
                <p className="mt-1 text-xs font-semibold text-ink">{vu ? sp.noms[0] : "???"}</p>
                <p className="text-[10px]" style={{ color: COULEUR_RARETE[sp.rarete] }}>{NOMS_RARETE[sp.rarete]}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

// La fusion : 3 créatures identiques au même stade sont aspirées dans le tourbillon de l'autel,
// se mélangent dans un éclat de lumière, une silhouette lumineuse grandit par à-coups… et la créature évoluée se révèle.

import { useEffect, useMemo, useState } from "react";
import { appel, COULEUR_RARETE, nombre, NOMS_RARETE, POUSSIERE, signaler, type Catalogue, type Creature, type Etat } from "./api";
import { srcCreature } from "./moteur";

const STADES = ["Bébé", "Jeune", "Adulte"];
type Anim = { etape: "tourbillon" | "mue" | "fin"; avant: Creature[]; apres?: { e: string; s: number; nom: string; gain: number; nouvelleEtape: boolean } };

export default function Fusion({ etat, cat, majEtat, toast, aller }: { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void }) {
  const [groupe, setGroupe] = useState<string | null>(null);
  const [choix, setChoix] = useState<number[]>([]);
  const [anim, setAnim] = useState<Anim | null>(null);

  const groupes = useMemo(() => {
    const g = new Map<string, Creature[]>();
    for (const c of etat.creatures) if (c.s < 3 && !c.amour) { const k = `${c.e}:${c.s}`; g.set(k, [...(g.get(k) || []), c]); }
    return [...g.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [etat.creatures]);
  // niveau minimum pour fusionner (1 pendant le tutoriel)
  const niv = etat.fusionNiv ?? 1;
  const prete = (c: Creature) => c.n >= niv;
  const membres = groupe ? groupes.find(([k]) => k === groupe)?.[1] || [] : [];
  // un groupe prêt à fusionner est choisi d'office : le bouton « Fusionner » est tout de suite là
  useEffect(() => {
    if (groupe && membres.filter(prete).length >= 3) return;
    const pret = groupes.find(([, l]) => l.filter(prete).length >= 3);
    if (pret) choisir(pret[0], pret[1]); else { setGroupe(null); setChoix([]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupes]);

  const choisir = (k: string, liste: Creature[]) => {
    setGroupe(k);
    // les 3 de plus haut niveau, par défaut
    setChoix([...liste].filter(prete).sort((a, b) => b.n - a.n).slice(0, 3).map((c) => c.id));
  };
  const basculer = (id: number) => { const c = etat.creatures.find((x) => x.id === id); if (c && !prete(c)) return; setChoix((ch) => (ch.includes(id) ? ch.filter((x) => x !== id) : ch.length < 3 ? [...ch, id] : [...ch.slice(1), id])); };

  const fusionner = async () => {
    const avant = etat.creatures.filter((c) => choix.includes(c.id));
    if (avant.length !== 3) return;
    setAnim({ etape: "tourbillon", avant });
    const debut = Date.now();
    try {
      const n = await appel("fusionner", { ids: choix });
      const r = n.resultat as unknown as Anim["apres"];
      await attendre(Math.max(0, 1900 - (Date.now() - debut)));
      setAnim({ etape: "mue", avant, apres: r });
      await attendre(2300);
      setAnim({ etape: "fin", avant, apres: r });
      majEtat(n);
      signaler("fusion");
      setGroupe(null); setChoix([]);
    } catch (e) {
      setAnim(null);
      toast((e as Error).message, "erreur");
    }
  };

  if (anim) {
    const a = anim.apres;
    return (
      <div className="relative mx-auto flex h-[min(27rem,68vh)] w-full max-w-4xl items-center justify-center overflow-hidden rounded-[28px] sm:aspect-[3/2] sm:h-auto border border-white/10 bg-[radial-gradient(ellipse_at_center,#3a1d78,#120a28_70%)] shadow-glow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/decos/autel-fusion.webp" alt="" className={`pe-autel absolute bottom-[20%] left-1/2 w-[50%] -translate-x-1/2 sm:bottom-[22%] sm:w-[28%] ${anim.etape === "tourbillon" ? "pe-autel-on" : ""} ${anim.etape === "fin" ? "opacity-25" : ""}`} />
        {anim.etape === "tourbillon" && anim.avant.map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c.id} src={srcCreature(c.e, c.s)} alt="" className="pe-aspire absolute left-1/2 top-[56%] w-[16%]" style={{ ["--a" as string]: `${i * 120}deg` }} />
        ))}
        {anim.etape === "tourbillon" && <span className="pe-vortex absolute left-1/2 top-[56%] aspect-square w-[40%]" />}
        {anim.etape === "mue" && a && (
          // la créature grandit : sa silhouette de lumière s'agrandit par poussées, entourée d'anneaux, puis ses couleurs apparaissent
          <>
            <span className="pe-flash absolute inset-0 bg-white" />
            <span className="pe-anneau absolute left-1/2 top-[45%] aspect-square w-[30%]" />
            <span className="pe-anneau absolute left-1/2 top-[45%] aspect-square w-[30%] [animation-delay:.7s]" />
            <span className="pe-anneau absolute left-1/2 top-[45%] aspect-square w-[30%] [animation-delay:1.4s]" />
            <span className="pe-mue absolute left-1/2 top-[45%] w-[34%] sm:w-[26%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcCreature(a.e, a.s)} alt="" className="w-full object-contain" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcCreature(a.e, a.s)} alt="" className="pe-mue-lumiere absolute inset-0 w-full object-contain" />
            </span>
          </>
        )}
        {anim.etape === "fin" && a && (
          <div className="pe-pop relative z-10 flex flex-col items-center pt-24 text-center sm:pt-16">
            <span className="pe-rayons absolute left-1/2 top-[28%] aspect-square w-[150%]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={srcCreature(a.e, a.s)} alt={a.nom} className="pe-flotte relative h-36 w-36 object-contain sm:h-48 sm:w-48" />
            {a.nouvelleEtape && <p className="relative mt-1 rounded-full bg-[#ffd36b] px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#3b1a6e]">Nouvelle évolution découverte !</p>}
            <p className="relative mt-2 text-sm text-ink-soft">Évolution réussie</p>
            <h3 className="relative font-display text-3xl font-bold text-ink">{a.nom}</h3>
            <p className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-[#ffe7a3]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={POUSSIERE} alt="" className="h-5 w-5" /> +{nombre(a.gain)}
            </p>
            <div className="relative mt-4 flex gap-2">
              <button type="button" data-tuto="fusion-voir" onClick={() => { setAnim(null); aller("nebularium"); signaler("fusion-fin"); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-white/20">Voir au Nébularium</button>
              <button type="button" data-tuto="fusion-continuer" onClick={() => { setAnim(null); signaler("fusion-fin"); }} className="pe-bouton rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-5 py-2 text-sm font-bold text-white">Continuer</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/decos/autel-fusion.webp" alt="" className="h-24 w-24 object-contain" />
        <p className="text-sm text-ink-soft">
          Réunis <strong className="text-ink">3 créatures identiques au même stade</strong> : elles fusionnent en une seule, qui passe au stade suivant et change d&apos;apparence.
          {niv > 1 && <> Chacune doit avoir atteint le <strong className="text-ink">niveau {niv}</strong> (améliore-les depuis le Nébularium). La créature évoluée garde une partie de leurs niveaux.</>}
        </p>
      </div>

      {etat.autel && groupe && membres.filter(prete).length >= 3 && (
        <div className="mb-5 rounded-3xl border border-white/10 bg-card/80 p-4 text-center">
          <p className="mb-3 text-sm text-ink-soft">Les 3 créatures qui vont fusionner :</p>
          <div className="flex flex-wrap justify-center gap-2">
            {membres.map((c) => (
              <button key={c.id} type="button" disabled={!prete(c)} onClick={() => basculer(c.id)} className={`flex w-24 flex-col items-center rounded-2xl border-2 p-2 text-xs disabled:opacity-45 ${choix.includes(c.id) ? "border-[#ffe7a3] bg-white/10" : "border-white/10 bg-white/5"}`} title={prete(c) ? c.nom : `Niveau ${niv} requis`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(c.e, c.s)} alt="" className="h-14 w-14 object-contain" />
                <span className="mt-1 max-w-full truncate text-ink">{c.nom}</span>
                <span className={prete(c) ? "text-ink-soft" : "text-[#ffb3c7]"}>Niv. {c.n}{prete(c) ? "" : ` / ${niv}`}</span>
              </button>
            ))}
          </div>
          <button type="button" data-tuto="fusionner" onClick={fusionner} disabled={choix.length !== 3} className="pe-bouton mt-4 rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-8 py-3 font-bold text-white shadow-glow disabled:opacity-50">
            Fusionner
          </button>
        </div>
      )}
      {!etat.autel ? (
        <div className="rounded-3xl border border-white/10 bg-card/70 p-6 text-center">
          <p className="text-ink-soft">Pour faire évoluer tes créatures, il te faut l&apos;<strong className="text-ink">Autel de l&apos;Union</strong>. Il s&apos;achète une seule fois à la boutique.</p>
          <button type="button" onClick={() => aller("boutique")} className="pe-bouton mt-3 rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-5 py-2 text-sm font-bold text-white">Aller à la boutique</button>
        </div>
      ) : groupes.length === 0 ? (
        <p className="rounded-3xl border border-white/10 bg-card/70 p-6 text-center text-ink-soft">
          Aucune créature à fusionner pour l&apos;instant.{" "}
          <button type="button" onClick={() => aller("peche")} className="font-semibold text-lilac underline">Va pêcher</button> pour en réunir trois pareilles !
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
          {groupes.map(([k, liste]) => {
            const c = liste[0];
            const nbPretes = liste.filter(prete).length;
            const pret = nbPretes >= 3;
            const suivant = cat.especes[c.e]?.noms[c.s];
            return (
              <button key={k} type="button" data-tuto={pret ? "fusion-groupe" : undefined} disabled={!pret} onClick={() => choisir(k, liste)} className={`flex items-center gap-3 rounded-3xl border p-3 text-left transition ${groupe === k ? "border-[#ffe7a3] bg-white/10" : "border-white/10 bg-card/70 hover:bg-white/5"} disabled:cursor-default disabled:opacity-60`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(c.e, c.s)} alt="" className="h-16 w-16 object-contain" />
                <span className="flex-1">
                  <span className="block font-semibold text-ink">{cat.especes[c.e]?.noms[c.s - 1] || c.nom}</span>
                  <span className="block text-xs" style={{ color: COULEUR_RARETE[c.rarete] }}>{NOMS_RARETE[c.rarete]} · {STADES[c.s - 1]}</span>
                  <span className="mt-1 block text-xs text-ink-soft">{pret ? `Prête à évoluer en ${suivant}` : liste.length >= 3 ? `${nbPretes} / 3 au niveau ${niv}` : `${liste.length} / 3`}</span>
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${pret ? "bg-[#ffe7a3] text-[#3b1a6e]" : "bg-white/10 text-ink-soft"}`}>{liste.length}</span>
              </button>
            );
          })}
        </div>
      )}

    </div>
  );
}

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

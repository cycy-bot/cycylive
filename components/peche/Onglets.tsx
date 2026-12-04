"use client";

// Boutique, missions du jour et collection de la Pêche aux étoiles.

import { useEffect, useRef, useState } from "react";
import { appel, COULEUR_RARETE, numero, numeroTxt, ordreEspeces, ICONE_CANNE, ICONE_OBJET, nombre, NOMS_RARETE, petit, POUSSIERE, signaler, type Catalogue, type Etat } from "./api";
import { srcCreature, srcDeco } from "./moteur";
import { musique } from "./musique";
import { Elements, NomCreature } from "./NomCreature";
import { placerSous } from "./Ornements";
import Union from "./Union";
import { EvenementNoel } from "./Noel";

type P = { etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void };

function Prix({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-bold text-[#ffe7a3]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={POUSSIERE} alt="" className="h-4 w-4" />
      {nombre(n)}
    </span>
  );
}

/** Pastille « niveau X » d'un objet encore bloqué. */
/** Article pas encore débloqué : juste son ombre, et un cadenas par-dessus. */
function Verrouille({ src, className }: { src: string; className: string }) {
  return (
    <span className={`relative flex items-center justify-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 h-full w-full object-contain" style={{ filter: "brightness(0) opacity(.32)" }} />
      <span className="relative"><img src="/peche/icones/cadenas.webp" alt="Verrouillé" className="h-12 w-12 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,.45)]" /></span>
    </span>
  );
}
function Bloque({ niv, givre }: { niv: number; givre?: number }) {
  return <p className={`mt-3 rounded-full px-3 py-1 text-[11px] font-semibold ${givre ? "bg-[#9fd8ff]/10 text-[#bfe6ff]" : "bg-white/5 text-ink-soft"}`}>{givre ? `Givrou niveau ${givre}` : `Nébularium niveau ${niv}`}</p>;
}

// ── Boutique ────────────────────────────────────────────────

export function Boutique({ etat, cat, majEtat, toast, focus, aller, nouveaux = [] }: P & { focus?: string; nouveaux?: string[] }) {
  const neuf = (cle: string) => nouveaux.includes(cle);
  const surbrillance = (cle: string) => (neuf(cle) ? "!border-[#ffd36b] shadow-[0_0_24px_rgba(255,211,107,.35)]" : "");
  const pastilleNeuf = (cle: string) => (neuf(cle) ? <span className="absolute -right-1.5 -top-2 z-10 rounded-full bg-[#f4a93b] px-2 py-0.5 text-[10px] font-bold text-white shadow-[0_0_10px_#f4a93b]">Nouveau</span> : null);
  const evenement = !!etat.noel?.actif;
  const [rayon, setRayon] = useState<"nouveau" | "tout" | "evenement" | "objets" | "decos" | "themes" | "cannes" | "machines">(focus === "decos" ? "decos" : focus === "themes" ? "themes" : focus === "machines" ? "machines" : focus === "evenement" ? "evenement" : (focus && focus in cat.objets) || !etat.tuto.fini ? "objets" : nouveaux.length ? "nouveau" : "tout");
  const tout = rayon === "tout";
  const voir = (r: string) => rayon === r || tout;
  const titreRayon = (nom: string, sous?: string) => tout ? (
    <div className="mb-3 mt-10 flex items-center gap-3 first:mt-2">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/15" />
      <h3 className="text-center font-display text-xl font-bold text-ink">{nom}{sous && <span className="block text-xs font-normal text-ink-soft/70">{sous}</span>}</h3>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/15" />
    </div>
  ) : null;
  const acheterMachine = async (cle: string) => {
    if (occupe) return;
    setOccupe(true);
    try {
      const n = await appel("machine", { cle });
      majEtat(n);
      toast(n.resultat?.n === 1 ? `${String(n.resultat?.nom)} : elle travaille déjà pour toi !` : `${String(n.resultat?.nom)} améliorée (niveau ${n.resultat?.n}) !`, "ok");
      musique.tinte();
    } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const [occupe, setOccupe] = useState(false);
  const acheter = async (type: string, cle: string, qte = 1) => {
    if (occupe) return;
    setOccupe(true);
    try {
      const n = await appel("acheter", { type, cle, qte });
      majEtat(n);
      signaler("achat", { type, cle });
      toast(`${String(n.resultat?.achat || "Acheté")}${qte > 1 ? ` × ${qte}` : ""} : c'est à toi !`, "ok");
      musique.tinte();
    } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const rayons = [...(nouveaux.length ? [["nouveau", `Nouveau (${nouveaux.length})`]] as const : []), ["tout", "Tout"], ...(evenement ? [["evenement", "Noël"]] as const : []), ["objets", "Objets & appâts"], ["decos", "Décorations"], ["themes", "Thèmes"], ["cannes", "Cannes"], ["machines", "Machines"]] as const;
  const carte = "flex flex-col items-center rounded-3xl border border-white/10 bg-card/75 p-4 text-center";
  const bouton = "pe-bouton mt-3 rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-4 py-1.5 text-sm font-bold text-white disabled:opacity-40";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex flex-wrap justify-center gap-2">
        {rayons.map(([k, nom]) => (
          <button key={k} type="button" onClick={() => setRayon(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${rayon === k ? (k === "evenement" ? "bg-[#bfe6ff] text-[#0f2a4a]" : "bg-[#ffe7a3] text-[#3b1a6e]") : k === "evenement" ? "bg-[#bfe6ff]/10 text-[#bfe6ff] hover:bg-[#bfe6ff]/20" : "bg-white/5 text-ink-soft hover:bg-white/10"}`}>{k === "evenement" && <img src="/peche/noel/flocon.webp" alt="" className="-mt-0.5 mr-1 inline h-4 w-auto" />}{nom}</button>
        ))}
      </div>

      {rayon === "nouveau" && (
        <>
          <p className="mb-4 text-center text-sm text-ink-soft">Débloqué depuis ta dernière visite. Touche un article pour le voir dans son rayon.</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {nouveaux.map((n) => {
              const [type, k] = n.split(":");
              const info = type === "deco" ? { src: srcDeco(k), nom: cat.decos[k]?.nom, rayon: "decos" as const, quoi: "Décoration" }
                : type === "canne" ? { src: ICONE_CANNE[k], nom: `Canne ${cat.cannes[k]?.nom}`, rayon: "cannes" as const, quoi: "Canne" }
                : type === "theme" ? { src: `/peche/themes/${k}-mini.webp`, nom: cat.themes[k]?.nom, rayon: "themes" as const, quoi: "Thème" }
                : { src: `/peche/objets/${k}.webp`, nom: cat.machines?.[k]?.nom, rayon: "machines" as const, quoi: "Machine" };
              return (
                <button key={n} type="button" onClick={() => setRayon(info.rayon)} className={`${carte} relative ${surbrillance(n)} hover:bg-white/5`}>
                  {pastilleNeuf(n)}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={info.src} alt="" className={type === "theme" ? "aspect-[3/2] w-full rounded-xl object-cover" : "h-20 w-20 object-contain"} />
                  <p className="mt-2 text-sm font-semibold text-ink">{info.nom}</p>
                  <p className="text-[11px] text-ink-soft/70">{info.quoi}</p>
                </button>
              );
            })}
          </div>
        </>
      )}

      {evenement && voir("evenement") && (
        <>
          {titreRayon("Noël", "Les objets de l'événement, jusqu'au 31 décembre")}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] gap-3">
            <div className={`${carte} border-[#bfe6ff]/30`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ICONE_OBJET.appat_givre} alt="" className="pe-flotte h-24 w-24 object-contain" />
              <p className="mt-2 font-display text-lg font-bold text-ink">Appât de givre</p>
              <p className="mt-1 flex-1 text-xs text-ink-soft/80">Unique : il attire à coup sûr Givrou, la créature de glace. Il se forge avec {etat.noel?.forgeCout || 200} Éclats de givre, dans les quêtes de Noël.</p>
              <p className="mt-2 text-xs font-semibold text-[#bfe6ff]">{etat.noel?.forge ? ((etat.objets.appat_givre || 0) > 0 ? "Forgé : il t'attend dans ta barque" : "Déjà utilisé ✓") : `Tes éclats : ${etat.noel?.eclats || 0} / ${etat.noel?.forgeCout || 200}`}</p>
              <button type="button" onClick={() => aller((etat.objets.appat_givre || 0) > 0 ? "peche" : "missions:noel")} className="pe-bouton mt-3 rounded-full bg-gradient-to-b from-[#d8f1ff] to-[#6fb8f0] px-4 py-1.5 text-sm font-bold text-[#0f2a4a]">{(etat.objets.appat_givre || 0) > 0 ? "Aller pêcher" : "Voir les quêtes"}</button>
            </div>
            <div className={`${carte} border-[#bfe6ff]/30`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/peche/themes/glace-mini.webp" alt="" className="aspect-[3/2] w-full rounded-2xl object-cover" />
              <p className="mt-2 font-semibold text-ink">{cat.themes.glace?.nom || "Lune de glace"}</p>
              <p className="text-[11px] font-semibold text-[#bfe6ff]">Thème de l&apos;événement</p>
              <p className="mt-1 flex-1 text-xs text-ink-soft/80">Offert quand Givrou rejoint ton Nébularium.</p>
              {etat.themes.includes("glace") ? (etat.theme === "glace" ? <p className="mt-3 text-sm text-[#8ff0b5]">Thème actuel</p> : <button type="button" className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-sm text-ink hover:bg-white/20" onClick={async () => { try { majEtat(await appel("theme", { cle: "glace" })); } catch (e) { toast((e as Error).message, "erreur"); } }}>Utiliser</button>) : <p className="mt-3 text-xs text-ink-soft/70">À gagner</p>}
            </div>
          </div>
          <h4 className="mb-1 mt-6 text-center font-display text-base font-bold text-[#bfe6ff]">Décorations d&apos;hiver</h4>
          <p className="mb-3 text-center text-xs text-ink-soft/80">Elles se débloquent quand Givrou grandit.</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {Object.entries(cat.decos).filter(([, d]) => d.hiver).map(([k, d]) => carteDeco(k, d))}
          </div>
        </>
      )}

      {voir("objets") && titreRayon("Objets & appâts")}
      {voir("objets") && (
        <>
        <div className={`mb-4 flex flex-col items-center gap-4 rounded-3xl border p-4 text-center sm:flex-row sm:text-left ${etat.autel ? "border-white/10 bg-card/60" : "border-[#ffe7a3]/40 bg-[#ffe7a3]/5 shadow-glow"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/decos/autel-fusion.webp" alt="" className="h-24 w-24 object-contain" />
          <div className="flex-1">
            <p className="font-display text-lg font-bold text-ink">{cat.autel.nom}</p>
            <p className="text-sm text-ink-soft">{cat.autel.texte}</p>
          </div>
          {etat.autel ? (
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-sm text-[#8ff0b5]">Débloqué ✓</p>
              <button type="button" data-tuto="aller-autel" onClick={() => aller("fusion")} className="pe-bouton rounded-full bg-gradient-to-b from-[#c79bff] to-[#7b38ff] px-4 py-1.5 text-sm font-bold text-white">Faire évoluer</button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Prix n={etat.prix.autel} />
              <button type="button" data-tuto="autel" className={bouton} disabled={occupe || etat.poussiere < etat.prix.autel} onClick={() => acheter("autel", "autel")}>Acheter</button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
          {Object.entries(cat.objets).map(([k, o]) => (
            <div key={k} ref={focus === k ? (el) => { if (el && !el.dataset.vu) { el.dataset.vu = "1"; defilerVers(el); } } : undefined} className={`${carte} ${focus === k ? "border-[#ffe7a3]/80 bg-[#ffe7a3]/10 shadow-[0_0_28px_rgba(255,211,107,.35)]" : ""}`}>
              {focus === k && <p className="-mt-1 mb-1 rounded-full bg-[#ffe7a3] px-2 py-0.5 text-[10px] font-bold text-[#3b1a6e]">Pour pêcher encore aujourd&apos;hui</p>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ICONE_OBJET[k]} alt="" className="h-16 w-16 object-contain" />
              <p className="mt-2 text-sm font-semibold text-ink">{o.nom}</p>
              <p className="mt-1 flex-1 text-[11px] leading-snug text-ink-soft/80">{o.texte}</p>
              <p className="mt-1 text-[11px] text-ink-soft">Tu en as : {etat.objets[k] || 0}</p>
              {/* lots ×1, ×5, ×10 : le prix de chaque lot, bien lisible */}
              {(() => {
                const tickets = k === "ticket" ? etat.prix.tickets : undefined;
                const unite = etat.prix.objets[k] ?? o.prix;
                return (
                  <div className="mt-2.5 w-full space-y-1.5">
                    {([1, 5, 10] as const).map((q, i) => {
                      const cout = tickets ? tickets.couts[i] : unite * q;
                      const ok = cout != null && etat.poussiere >= cout;
                      return (
                        <button key={q} type="button" disabled={occupe || !ok} onClick={() => acheter("objet", k, q)} className="pe-bouton flex w-full items-center justify-between rounded-full border border-[#c79bff]/30 bg-gradient-to-r from-[#7b38ff]/35 to-[#c79bff]/25 py-1 pl-3 pr-2 text-xs font-bold text-white hover:from-[#7b38ff]/55 disabled:opacity-40">
                          <span>×{q}</span>
                          {cout == null ? <span className="text-[10px] font-semibold text-ink-soft">Indisponible</span> : (
                            <span className={`inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 tabular-nums ${ok ? "text-[#ffe7a3]" : "text-ink-soft"}`}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={POUSSIERE} alt="" className="h-3.5 w-3.5" />{nombre(cout)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {tickets && <p className="pt-0.5 text-[10px] text-ink-soft/70">Encore {tickets.max - tickets.achetes} / {tickets.max} en vente aujourd&apos;hui · un peu plus cher à chaque ticket</p>}
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
        </>
      )}

      {voir("decos") && titreRayon("Décorations")}
      {voir("decos") && (
        <>
          <h3 className="mb-3 text-center font-display text-lg font-bold text-ink">Décorations à bonus</h3>
          <p className="mb-4 text-center text-xs text-ink-soft/80">Leur bonus marche quand elles sont posées dans le Nébularium.</p>
          <div className="mb-8 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {Object.entries(cat.decos).filter(([, d]) => d.bonus && !d.special && !d.hiver).map(([k, d]) => carteDeco(k, d))}
          </div>
          <h3 className="mb-3 text-center font-display text-lg font-bold text-ink">Décorations</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {Object.entries(cat.decos).filter(([, d]) => !d.bonus && !d.special && !d.hiver).map(([k, d]) => carteDeco(k, d))}
          </div>
          {!tout && (etat.noel || etat.creatures.some((c) => c.e === "givrou")) && (
            <>
              <h3 className="mb-1 mt-8 text-center font-display text-lg font-bold text-[#bfe6ff]">Hiver</h3>
              <p className="mb-4 text-center text-xs text-ink-soft/80">Elles se débloquent quand Givrou grandit.</p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
                {Object.entries(cat.decos).filter(([, d]) => d.hiver).map(([k, d]) => carteDeco(k, d))}
              </div>
            </>
          )}
        </>
      )}

      {voir("themes") && titreRayon("Thèmes")}
      {voir("themes") && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] gap-3">
          {Object.entries(cat.themes).map(([k, th]) => {
            const a = etat.themes.includes(k);
            const s = etat.saisons[k];
            return (
              <div key={k} className={`${carte} relative ${surbrillance(`theme:${k}`)}`}>
                {pastilleNeuf(`theme:${k}`)}
                {!a && ((s && !s.dispo) || etat.prix.themes[k]?.bloque) ? (
                  // édition limitée hors saison : on garde la surprise, un cadenas à la place de l'aperçu
                  <div className="flex aspect-[3/2] w-full items-center justify-center rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#2a1856_0%,#0d0720_75%)]">
                    <img src="/peche/icones/cadenas.webp" alt="Verrouillé" className="h-12 w-12 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,.45)]" />
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/peche/themes/${k}-mini.webp`} alt="" className="aspect-[3/2] w-full rounded-2xl object-cover" />
                )}
                <p className="mt-2 font-semibold text-ink">{!a && etat.prix.themes[k]?.bloque && !th.saison ? "???" : th.nom}</p>
                {th.edition && <p className="text-[11px] font-semibold text-[#ffb3e6]">{th.edition}{s?.dispo ? ` · ${s.quand}` : ""}</p>}
                {a ? (
                  etat.theme === k ? <p className="mt-3 text-sm text-[#8ff0b5]">Thème actuel</p> : (
                    <button type="button" className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-sm text-ink hover:bg-white/20" onClick={async () => { try { majEtat(await appel("theme", { cle: k })); } catch (e) { toast((e as Error).message, "erreur"); } }}>Utiliser</button>
                  )
                ) : th.evenement ? (
                  <p className="mt-3 text-xs text-[#bfe6ff]">À gagner pendant l&apos;événement de Noël</p>
                ) : s && !s.dispo ? (
                  <p className="mt-3 text-xs text-ink-soft/70">Revient pendant sa saison</p>
                ) : etat.prix.themes[k]?.bloque ? <Bloque niv={etat.prix.themes[k].niv} /> : (
                  <>
                    <div className="mt-2"><Prix n={etat.prix.themes[k]?.prix ?? th.prix} /></div>
                    <button type="button" className={bouton} disabled={occupe || etat.poussiere < (etat.prix.themes[k]?.prix ?? th.prix)} onClick={() => acheter("theme", k)}>Acheter</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {voir("machines") && titreRayon("Machines")}
      {voir("machines") && (
        <>
          <p className="mx-auto mb-4 max-w-xl text-center text-sm text-ink-soft">Au début, tout se récolte à la main. Les machines prennent le relais petit à petit : elles produisent de la Poussière toutes seules, même quand tu n&apos;es pas là (jusqu&apos;à 4 heures).</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
            {Object.entries(cat.machines || {}).map(([k, m]) => {
              const e = etat.auto?.machines[k];
              const n = e?.n || 0;
              return (
                <div key={k} className={`${carte} relative ${n ? "border-[#ffe7a3]/30" : ""} ${surbrillance(`machine:${k}`)}`}>
                  {pastilleNeuf(`machine:${k}`)}
                  {e?.bloque ? <Verrouille src={`/peche/objets/${k}.webp`} className="h-28 w-28" /> : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/peche/objets/${k}.webp`} alt="" className={`h-28 w-28 object-contain ${n ? "pe-flotte" : ""}`} />
                  )}
                  <p className="mt-2 font-display text-lg font-bold text-ink">{e?.bloque ? "???" : m.nom}</p>
                  <p className="mt-1 flex-1 text-xs text-ink-soft/80">{e?.bloque ? "Une machine mystérieuse…" : m.texte}</p>
                  <p className="mt-2 text-xs font-semibold text-[#ffe7a3]">{n ? `Niveau ${n} / ${m.max}` : "Pas encore installée"}</p>
                  <p className="text-[11px] text-ink-soft/70">{k === "pulsar" ? `${n ? `${String(0.5 * n).replace(".", ",")} battement${n > 1 ? "s" : ""}` : "0,5 battement"} par seconde${n ? "" : " au niveau 1"} · +0,5 par niveau` : `Chaque créature : ${n ? `${(0.1 * n).toFixed(1).replace(".", ",")} câlin/s` : "0,1 câlin/s au niveau 1"} · +0,1 par niveau`}</p>
                  {e?.bloque ? <Bloque niv={e.niv} /> : n >= m.max ? <p className="mt-3 text-sm text-[#8ff0b5]">Niveau maximum ✓</p> : (
                    <>
                      <div className="mt-2"><Prix n={e?.prix ?? m.prix} /></div>
                      <button type="button" className={bouton} disabled={occupe || etat.poussiere < (e?.prix ?? m.prix)} onClick={() => acheterMachine(k)}>{n ? "Améliorer" : "Installer"}</button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {voir("cannes") && titreRayon("Cannes")}
      {voir("cannes") && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
          {Object.entries(cat.cannes).map(([k, cn]) => {
            const a = etat.cannes.includes(k);
            return (
              <div key={k} className={`${carte} relative ${surbrillance(`canne:${k}`)}`}>
                {pastilleNeuf(`canne:${k}`)}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {!a && etat.prix.cannes[k]?.bloque ? <Verrouille src={ICONE_CANNE[k]} className="h-28 w-28" /> : <img src={ICONE_CANNE[k]} alt="" className="h-28 w-28 object-contain" />}
                <p className="mt-2 font-semibold text-ink">{!a && etat.prix.cannes[k]?.bloque ? "Canne ???" : `Canne ${cn.nom}`}</p>
                <p className="mt-1 flex-1 text-xs text-ink-soft/80">{!a && etat.prix.cannes[k]?.bloque ? "Une canne mystérieuse…" : cn.texte}</p>
                {a ? <p className="mt-3 text-sm text-[#8ff0b5]">{etat.canne === k ? "Dans ta barque" : "Achetée"}</p> : etat.prix.cannes[k]?.bloque ? <Bloque niv={etat.prix.cannes[k].niv} /> : (
                  <>
                    <div className="mt-2"><Prix n={etat.prix.cannes[k]?.prix ?? cn.prix} /></div>
                    <button type="button" className={bouton} disabled={occupe || etat.poussiere < (etat.prix.cannes[k]?.prix ?? cn.prix)} onClick={() => acheter("canne", k)}>Acheter</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // simple fonction (pas un composant déclaré ici) : sinon les cartes seraient recréées à chaque rendu et leurs images clignoteraient
  function carteDeco(k: string, d: { nom: string; prix: number; bonus?: string }) {
    const a = etat.decos.possedees.includes(k);
    const px = etat.prix.decos[k];
    return (
      <div key={k} className={`${carte} relative ${d.bonus ? "border-[#ffe7a3]/25" : ""} ${surbrillance(`deco:${k}`)}`}>
        {pastilleNeuf(`deco:${k}`)}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {px?.bloque && !a ? <Verrouille src={srcDeco(k)} className="h-20 w-20" /> : <img src={srcDeco(k)} alt="" className="h-20 w-20 object-contain" />}
        <p className="mt-2 text-sm font-semibold text-ink">{px?.bloque && !a ? "???" : d.nom}</p>
        {d.bonus && <p className="mt-1 flex-1 text-[11px] leading-snug text-[#ffe7a3]/90">{px?.bloque && !a ? "Un pouvoir mystérieux…" : d.bonus}</p>}
        {a ? <p className="mt-3 text-xs text-[#8ff0b5]">Dans ta collection</p> : px?.bloque ? <Bloque niv={px.niv} givre={px.givre && (etat.noel?.niveauGivrou || 0) < px.givre ? px.givre : 0} /> : (
          <>
            <div className="mt-2"><Prix n={px?.prix ?? d.prix} /></div>
            <button type="button" className={bouton} disabled={occupe || etat.poussiere < (px?.prix ?? d.prix)} onClick={() => acheter("deco", k)}>Acheter</button>
          </>
        )}
      </div>
    );
  }
}

// ── Missions ────────────────────────────────────────────────

const NOMS_OBJETS: Record<string, string> = { biscuit: "Biscuit", festin: "Festin", elixir: "Élixir", ticket: "Ticket de pêche", appat_rare: "Bonbon-planète", appat_legendaire: "Éclat de comète", appat_givre: "Appât de givre" };

export function Missions(p: P & { focus?: string }) {
  const { etat } = p;
  const noel = etat.noel;
  const [onglet, setOnglet] = useState<"histoire" | "jour" | "noel">(p.focus === "noel" && noel ? "noel" : etat.histoire.pret || etat.missions.every((m) => m.faite) ? "histoire" : "jour");
  useEffect(() => { if (p.focus === "noel" && noel) setOnglet("noel"); }, [p.focus, noel]);
  const jourRestant = etat.missions.filter((m) => !m.faite).length;
  const qn = noel?.quetes[noel.q];
  const noelBadge = noel?.actif ? (qn && (qn.fait >= qn.but || (qn.forge && !noel.forge && noel.eclats >= noel.forgeCout)) ? "!" : noel.restantes ? String(noel.restantes) : "") : "";
  const onglets = [["histoire", "Principales", etat.histoire.pret || etat.objectifs?.some((o) => o.pret) ? "!" : ""], ["jour", "Du jour", jourRestant ? String(jourRestant) : ""], ...(noel ? [["noel", "Noël", noelBadge]] : [])] as [typeof onglet, string, string][];
  return (
    <div className="mx-auto max-w-2xl">
      <div className={`mb-4 grid gap-1 rounded-full bg-white/5 p-1 ${noel ? "grid-cols-3" : "grid-cols-2"}`}>
        {onglets.map(([k, nom, b]) => (
          <button key={k} type="button" onClick={() => setOnglet(k)} className={`relative whitespace-nowrap rounded-full py-1.5 text-sm font-semibold ${onglet === k ? (k === "noel" ? "bg-[#bfe6ff] text-[#0f2a4a]" : "bg-[#ffe7a3] text-[#3b1a6e]") : "text-ink-soft hover:text-ink"}`}>
            {k === "noel" && <img src="/peche/noel/flocon.webp" alt="" className="-mt-0.5 mr-1 inline h-4 w-auto" />}
            {nom}
            {b && <span className={`ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${k === "histoire" ? "bg-[#f4a93b]" : k === "noel" ? "bg-[#3d8fd6]" : "bg-[#ff7ec0]"}`}>{b}</span>}
          </button>
        ))}
      </div>
      {onglet === "noel" && noel ? <EvenementNoel {...p} /> : onglet === "histoire" ? <Histoire {...p} /> : <MissionsJour {...p} />}
    </div>
  );
}

function Histoire({ etat, majEtat, toast, cat, aller }: P) {
  const h = etat.histoire;
  const [occupe, setOccupe] = useState(false);
  if (h.fini) return <ListeObjectifs etat={etat} majEtat={majEtat} toast={toast} cat={cat} aller={aller} />;
  const reclamer = async () => {
    setOccupe(true);
    try { const n = await appel("histoire"); majEtat(n); musique.tinte(); toast(`Chapitre terminé : ${String(n.resultat?.chapitre || "")}`, "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-xs text-ink-soft">
        <span className="font-semibold text-[#ffe7a3]">Premiers pas</span>
        <div className="flex flex-1 gap-1">{Array.from({ length: h.total }, (_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k < h.i ? "bg-[#ffe7a3]/70" : k === h.i ? "bg-[#ffe7a3]" : "bg-white/10"}`} />)}</div>
        <span>{h.i + 1} / {h.total}</span>
      </div>
      <div className={`relative overflow-hidden rounded-3xl border p-5 ${h.pret ? "border-[#ffe7a3]/50 bg-[#ffe7a3]/[.07]" : "border-white/10 bg-card/75"}`}>
        <div className="flex gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/creatures/scintil-2.webp" alt="" className="h-14 w-14 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="text-xl font-semibold italic text-ink" style={{ fontFamily: "var(--font-peche), Georgia, serif" }}>{h.titre}</p>
            <p className="mt-1 text-sm italic text-ink-soft">« {h.texte} »</p>
          </div>
        </div>
        <div className="mt-4 rounded-2xl bg-white/5 p-3">
          <p className="text-sm font-semibold text-ink">{h.objectif}</p>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffd36b] to-[#ffb3e6]" style={{ width: `${((h.n || 0) / (h.but || 1)) * 100}%` }} /></div>
            <span className="text-xs text-ink-soft">{h.n} / {h.but}</span>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          Récompense :
          {h.gain?.poussiere ? <Prix n={h.gain.poussiere} /> : null}
          {Object.entries(h.gain?.objets || {}).map(([k, n]) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ICONE_OBJET[k]} alt="" className="h-4 w-4 object-contain" />{n} {NOMS_OBJETS[k] || k}
            </span>
          ))}
          <span className="rounded-full bg-white/5 px-2 py-0.5">+ niveau du Nébularium</span>
        </div>
        <button type="button" onClick={reclamer} disabled={!h.pret || occupe} className="pe-bouton pe-or mt-4 w-full rounded-full py-2 font-bold disabled:opacity-40">
          {h.pret ? "Terminer le chapitre" : "En cours…"}
        </button>
      </div>
    </div>
  );
}

function MissionsJour({ etat, majEtat, toast, aller }: P) {
  const [occupe, setOccupe] = useState(false);
  const toutes = etat.missions.every((m) => m.faite);
  const cadeau = async () => {
    setOccupe(true);
    try {
      const n = await appel("cadeau");
      majEtat(n);
      toast(`Cadeau envoyé sur ton compte Discord : ${(n.resultat?.given || []).join(", ").replace(/\*\*/g, "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/\s+/g, " ").trim() || n.discord.label}`, "ok");
      musique.tinte();
    } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const ou: Record<string, string> = { peche: "peche", nebularium: "nebularium", fusion: "fusion", boutique: "nebularium" };
  return (
    <div>
      <p className="mb-4 text-center text-sm text-ink-soft">De nouvelles missions chaque jour à minuit. Chacune rapporte de la Poussière d&apos;étoile, et toutes finies : un cadeau sur Discord.</p>
      <ul className="space-y-2.5">
        {etat.missions.map((m) => (
          <li key={m.cle} className={`flex items-center gap-3 rounded-3xl border p-3 ${m.faite ? "border-[#8ff0b5]/30 bg-[#8ff0b5]/5" : "border-white/10 bg-card/75"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/peche/icones/${m.icone}.webp`} alt="" className="h-11 w-11 object-contain" />
            <div className="flex-1">
              <p className={`font-semibold ${m.faite ? "text-[#8ff0b5]" : "text-ink"}`}>{m.texte}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#c79bff] to-[#ffb3e6]" style={{ width: `${(m.n / m.but) * 100}%` }} /></div>
                <span className="text-xs text-ink-soft">{m.n} / {m.but}</span>
              </div>
            </div>
            <div className="text-right">
              <Prix n={m.gain} />
              {!m.faite && <button type="button" onClick={() => aller(ou[m.icone] || "nebularium")} className="mt-1 block text-xs text-lilac underline">Y aller</button>}
              {m.faite && <p className="text-xs text-[#8ff0b5]">Faite ✓</p>}
            </div>
          </li>
        ))}
      </ul>
      <div className={`mt-5 rounded-3xl border p-5 text-center ${toutes && !etat.discord.pris ? "border-[#ffe7a3]/50 bg-[#ffe7a3]/10 shadow-glow" : "border-white/10 bg-card/75"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/objets/sac-poussiere.webp" alt="" className={`mx-auto h-16 w-16 object-contain ${toutes && !etat.discord.pris ? "pe-flotte" : "opacity-70"}`} />
        <p className="mt-2 font-display text-lg font-bold text-ink">Cadeau du jour sur Discord</p>
        <p className="text-sm text-ink-soft">{etat.discord.label}, ajoutés directement à ton compte.</p>
        {etat.discord.pris ? (
          <p className="mt-3 text-sm font-semibold text-[#8ff0b5]">Reçu aujourd&apos;hui ✓ À demain !</p>
        ) : (
          <button type="button" onClick={cadeau} disabled={!toutes || occupe} className="pe-bouton mt-3 rounded-full bg-gradient-to-b from-[#ffe08a] to-[#f4a93b] px-6 py-2.5 font-bold text-[#3b1a6e] disabled:opacity-40">
            {toutes ? "Récupérer mon cadeau" : "Termine toutes les missions"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Collection ──────────────────────────────────────────────

export function Collection(props: P & { debut?: "fusion" | "union"; nouveau?: Record<string, number> }) {
  const nouveau = props.nouveau || {};
  const { etat, cat, majEtat, toast, aller } = props;
  const [onglet, setOnglet] = useState<"especes" | "miennes" | "union">(props.debut === "union" ? "union" : "especes");
  const [occupe, setOccupe] = useState(false);
  const especes = ordreEspeces(cat).map((k) => [k, cat.especes[k]] as [string, Catalogue["especes"][string]]);
  const total = especes.length * 3;
  const vus = especes.reduce((t, [k]) => t + (etat.vus[k] || 0), 0);
  const recuperer = async (e: string) => {
    if (occupe) return;
    setOccupe(true);
    try {
      const n = await appel("collection", { e });
      majEtat(n); musique.tinte();
      const r = n.resultat || {};
      toast(`Collection ${String(r.nom)} complétée : +${nombre(Number(r.gain) || 0)} Poussière d'étoile${Array.isArray(r.objets) && r.objets.length ? ` et ${(r.objets as string[]).join(", ")}` : ""} !`, "ok");
    } catch (er) { toast((er as Error).message, "erreur"); }
    setOccupe(false);
  };
  const STADES = ["Bébé", "Jeune", "Adulte"];
  const carteEspece = ([k, sp]: [string, Catalogue["especes"][string]]) => {
              const complete = (etat.vus[k] || 0) >= 3;
              const recue = etat.collections?.includes(k);
              const r = etat.recompCollection?.[sp.rarete];
              const neuf = k in nouveau; // découverte depuis la dernière visite de la collection
              const premierNeuf = neuf && Object.keys(nouveau)[0] === k;
              return (
                <div key={k} ref={premierNeuf ? (el) => { if (el && !el.dataset.vu) { el.dataset.vu = "1"; setTimeout(() => defilerVers(el), 120); } } : undefined} className={`relative flex flex-col rounded-3xl border bg-card/75 p-3 ${neuf ? "pe-neuf border-[#ffd36b] shadow-[0_0_28px_rgba(255,211,107,.4)]" : complete && !recue ? "border-[#ffe7a3]/60 shadow-[0_0_24px_rgba(255,211,107,.25)]" : "border-white/10"}`}>
                  {neuf && <span className="absolute -right-1.5 -top-2 z-10 rounded-full bg-[#f4a93b] px-2 py-0.5 text-[10px] font-bold text-white shadow-[0_0_10px_#f4a93b]">Nouveau !</span>}
                  <p className="mb-2 flex items-center justify-between px-1 text-xs">
                    <span className="flex items-center gap-1.5"><span className="rounded-full bg-white/10 px-1.5 py-px text-[10px] font-bold tabular-nums text-ink-soft">{numeroTxt(numero(cat, k))}</span><span className="font-semibold" style={{ color: COULEUR_RARETE[sp.rarete] }}>{NOMS_RARETE[sp.rarete]}</span>{(etat.vus[k] || 0) > 0 && <Elements e={k} cat={cat} />}</span>
                    <span className="text-ink-soft/70">{etat.vus[k] || 0} / 3</span>
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((st) => {
                      const vu = (etat.vus[k] || 0) >= st;
                      const stadeNeuf = neuf && vu && st > (nouveau[k] || 0);
                      return (
                        <div key={st} className="flex flex-col items-center text-center">
                          <div className={`relative flex h-20 w-full items-center justify-center rounded-2xl ${stadeNeuf ? "bg-[#ffd36b]/15 ring-1 ring-[#ffd36b]/60" : "bg-white/5"}`}>
                            {stadeNeuf && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#f4a93b] shadow-[0_0_8px_#f4a93b]" />}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={srcCreature(k, st)} alt={vu ? sp.noms[st - 1] : "Créature inconnue"} className="max-h-16 max-w-[80%] object-contain" style={vu ? undefined : { filter: "brightness(0) opacity(.35)" }} />
                          </div>
                          <p className="mt-1 text-[11px] leading-tight text-ink-soft">{vu ? sp.noms[st - 1] : "???"}</p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 border-t border-white/10 pt-2 text-center text-[11px]">
                    {recue ? <p className="font-semibold text-[#8ff0b5]">Collection complétée ✓</p>
                      : complete ? (
                        <button type="button" disabled={occupe} onClick={() => recuperer(k)} className="pe-bouton pe-or w-full rounded-full px-3 py-1.5 text-xs font-bold">Récupérer la récompense</button>
                      ) : r ? (
                        <p className="flex flex-wrap items-center justify-center gap-1 text-ink-soft/80">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          Forme adulte : <img src={POUSSIERE} alt="" className="h-3.5 w-3.5" />{nombre(r.poussiere)} + {r.objets.join(", ")}
                        </p>
                      ) : null}
                  </div>
                </div>
              );
  };
  // rangées par espèce (N°1, N°2…), puis bébé → jeune → adulte, puis niveau
  const miennes = [...etat.creatures].sort((a, b) => numero(cat, a.e) - numero(cat, b.e) || a.s - b.s || a.n - b.n);
  return (
    <div className="mx-auto max-w-6xl">
      <style>{`.pe-neuf{animation:pe-neuf 1.6s ease-in-out 3}@keyframes pe-neuf{50%{box-shadow:0 0 40px rgba(255,211,107,.7)}}`}</style>
      <div className="mx-auto mb-4 grid max-w-md grid-cols-3 gap-1 rounded-full bg-white/5 p-1">
        {([["especes", "Encyclopédie"], ["miennes", "Mes créatures"], ["union", "Union"]] as const).map(([k, nom]) => (
          <button key={k} type="button" onClick={() => setOnglet(k)} className={`relative rounded-full px-1.5 py-1.5 text-[11px] font-semibold leading-tight whitespace-nowrap sm:px-3 sm:text-sm ${onglet === k ? "bg-[#ffe7a3] text-[#3b1a6e]" : "text-ink-soft hover:bg-white/10"}`}>{nom}{k === "especes" && Object.keys(nouveau).length > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#f4a93b] shadow-[0_0_8px_#f4a93b]" />}</button>
        ))}
      </div>

      {onglet === "union" ? (
        <Union {...props} />
      ) : onglet === "especes" ? (
        <>
          <p className="mb-5 text-center text-sm text-ink-soft">
            <strong className="text-ink">{vus}</strong> / {total} découvertes · {etat.stats.prises} prise{etat.stats.prises > 1 ? "s" : ""} · {etat.stats.fusions} fusion{etat.stats.fusions > 1 ? "s" : ""}
            <span className="block text-xs text-ink-soft/70">Obtiens la forme adulte d&apos;une espèce pour compléter sa collection et gagner une récompense.</span>
          </p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {especes.filter(([, sp]) => !sp.hybride).map(carteEspece)}
          </div>
          <p className="mb-3 mt-6 text-center font-display text-lg font-bold text-ink">Hybrides <span className="block text-xs font-normal text-ink-soft/70">Nés d&apos;une union à l&apos;Autel (onglet Union)</span></p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {especes.filter(([, sp]) => sp.hybride).map(carteEspece)}
          </div>
        </>
      ) : miennes.length === 0 ? (
        <p className="rounded-3xl border border-white/10 bg-card/70 p-6 text-center text-ink-soft">Pas encore de créature. <button type="button" onClick={() => aller("peche")} className="font-semibold text-lilac underline">Va pêcher</button> !</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
          {miennes.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-3xl border border-white/10 bg-card/75 p-3">
              <div className="relative h-16 w-16 shrink-0">
                <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${COULEUR_RARETE[c.rarete]}55, transparent 70%)` }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={srcCreature(c.e, c.s)} alt="" className="relative h-full w-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center text-sm font-bold text-ink"><NomCreature id={c.id} nom={c.nom} majEtat={majEtat} toast={toast} /></p>
                <p className="text-[11px] text-ink-soft/80">{c.espece || cat.especes[c.e]?.noms[c.s - 1]} · {STADES[c.s - 1]} · <span style={{ color: COULEUR_RARETE[c.rarete] }}>{NOMS_RARETE[c.rarete]}</span></p>
                <span className="mt-0.5 flex flex-wrap gap-1"><Elements e={c.e} cat={cat} /></span>
                <p className="mt-0.5 text-[11px] text-ink-soft/80"><strong className="text-[#ffe7a3]">+{petit(c.parCalin)}</strong> par câlin{c.parCalinEvol ? <> · <span className="text-[#c79bff]">évoluée : +{petit(c.parCalinEvol)}</span></> : null}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[#ffe7a3]">Niv. {c.n}{c.n >= cat.niveauMax ? " (max)" : ""}</span>
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${c.bon}%`, background: c.bon >= 50 ? "linear-gradient(90deg,#ff9fd2,#ff5fae)" : "linear-gradient(90deg,#9b8bb8,#c9a0c0)" }} /></span>
                </div>
              </div>
              <button type="button" onClick={() => { aller("nebularium"); setTimeout(() => signaler("voir-creature", { id: c.id }), 60); }} className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-white/20">Voir</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Fait défiler le panneau (jamais la page) jusqu'à l'élément. */
function defilerVers(el: HTMLElement) {
  const boite = el.closest(".overflow-y-auto") as HTMLElement | null;
  if (!boite) return;
  const b = boite.getBoundingClientRect(), e = el.getBoundingClientRect();
  boite.scrollTo({ top: boite.scrollTop + e.top - b.top - (b.height - e.height) / 2, behavior: "smooth" });
}

// ── Objectifs (missions principales après les Premiers pas) ──
const ICONE_OBJECTIF: Record<string, string> = {
  poussiere: POUSSIERE, peches: "/peche/icones/peche.webp", especes: "/peche/icones/collection.webp", evolutions: "/peche/icones/collection.webp",
  adultes: "/peche/creatures/celestiale-3.webp", nivmax: "/peche/objets/potion-galaxie.webp", fusions: "/peche/icones/fusion.webp", unions: "/peche/objets/coeur.webp",
  eclosions: "/peche/oeufs/rare.webp", hybrides: "/peche/creatures/pixidrake-1.webp", legendaires: "/peche/creatures/draconis-1.webp", niveau: "/peche/icones/nebularium.webp", decos: "/peche/icones/amenager.webp", nommer: "/peche/icones/crayon2.webp", renommer: "/peche/icones/nebularium.webp",
};
const compact = (n: number) => (n >= 1e6 ? nombre(n) : n.toLocaleString("fr-FR"));

/** Tous les objectifs avancent en même temps ; les compteurs suivent la partie en direct. */
export function ListeObjectifs({ etat, majEtat, toast, petit = false }: P & { petit?: boolean }) {
  const [occupe, setOccupe] = useState("");
  const liste = etat.objectifs || [];
  const reclamer = async (cle: string) => {
    if (occupe) return;
    setOccupe(cle);
    try { const n = await appel("objectif", { cle }); majEtat(n); musique.tinte(); toast(`Objectif atteint : ${String(n.resultat?.objectif || "")}`, "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe("");
  };
  // prêts à réclamer d'abord, puis les plus avancés ; les objectifs terminés à la fin
  const principaux = liste.filter((o) => !o.secondaire), secondaires = liste.filter((o) => o.secondaire);
  const trier = (l: typeof liste) => [...l].sort((a, b) => Number(b.pret) - Number(a.pret) || Number(a.fini) - Number(b.fini) || b.n / b.but - a.n / a.but);
  const tries = [...principaux].sort((a, b) => Number(b.pret) - Number(a.pret) || Number(a.fini) - Number(b.fini) || b.n / b.but - a.n / a.but);
  const ligne = (o: (typeof liste)[number]) => (
    <li key={o.cle} className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 ${o.pret ? "bg-[#ffe7a3]/10 ring-1 ring-[#ffe7a3]/45" : o.fini ? "bg-[#8ff0b5]/[.06]" : "bg-white/[.04]"} ${petit ? "" : "sm:px-3 sm:py-2.5"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ICONE_OBJECTIF[o.cle] || `/peche/icones/${o.icone}.webp`} alt="" className={`shrink-0 object-contain ${petit ? "h-8 w-8" : "h-10 w-10"} ${o.fini ? "opacity-60" : ""}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-semibold leading-tight ${o.fini ? "text-[#8ff0b5]" : "text-ink"}`}>{o.fini ? "Terminé ✓ " : ""}{o.texte}</p>
        {!o.fini && (
          <div className="mt-1 flex items-center gap-1.5">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full transition-[width] duration-500 ${o.pret ? "bg-[#ffd36b]" : "bg-gradient-to-r from-[#ffd36b] to-[#ffb3e6]"}`} style={{ width: `${Math.min(100, (o.n / o.but) * 100)}%` }} /></div>
            <span className="text-[10px] tabular-nums text-ink-soft">{compact(o.n)}/{compact(o.but)}</span>
          </div>
        )}
        {o.paliers > 1 && <p className="mt-0.5 text-[10px] text-ink-soft/60">Palier {Math.min(o.palier + 1, o.paliers)} / {o.paliers}</p>}
      </div>
      {o.pret ? (
        <button type="button" disabled={!!occupe} onClick={() => reclamer(o.cle)} className="pe-bouton pe-or shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold">Réclamer</button>
      ) : !o.fini && o.gain ? (
        <span className="flex shrink-0 flex-col items-end gap-0.5 text-[10px]"><Prix n={o.gain.poussiere} />{Object.entries(o.gain.objets || {}).map(([k, n]) => <span key={k} className="inline-flex items-center gap-0.5 text-ink-soft">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={ICONE_OBJET[k]} alt="" className="h-3.5 w-3.5 object-contain" />×{n}</span>)}</span>
      ) : null}
    </li>
  );
  const faits = liste.reduce((t, o) => t + o.palier, 0), total = liste.reduce((t, o) => t + o.paliers, 0);
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-[11px] text-ink-soft">
        <span className="font-semibold text-[#ffe7a3]">Objectifs</span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffe7a3]" style={{ width: `${total ? (faits / total) * 100 : 0}%` }} /></div>
        <span className="tabular-nums">{total ? Math.round((faits / total) * 100) : 0} %</span>
      </div>
      <ul className={petit ? "space-y-1.5" : "grid gap-2 sm:grid-cols-2"}>{tries.map(ligne)}</ul>
      {secondaires.length > 0 && (
        <>
          <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">Missions secondaires</p>
          <ul className={petit ? "space-y-1.5" : "grid gap-2 sm:grid-cols-2"}>{trier(secondaires).map(ligne)}</ul>
        </>
      )}
    </div>
  );
}

// ── Missions : petit panneau sous l'icône du haut de l'écran ──
// Deux onglets (Principale = l'Histoire, Quotidienne = les missions du jour), se replie dès qu'on touche ailleurs.

export function BoutonMissions(p: P & { actif?: boolean }) {
  const { etat, majEtat, toast, aller } = p;
  const h = etat.histoire;
  const restantes = etat.missions.filter((m) => !m.faite).length;
  const toutes = restantes === 0;
  const [ouvert, setOuvert] = useState(false);
  const [onglet, setOnglet] = useState<"principale" | "quotidienne">("quotidienne");
  const [occupe, setOccupe] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<ReturnType<typeof placerSous>>(null);
  useEffect(() => {
    const maj = () => setPlace(placerSous(bouton.current, 336));
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, [ouvert]);

  useEffect(() => {
    if (!ouvert) return;
    const ailleurs = (e: PointerEvent) => { if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false); };
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") setOuvert(false); };
    document.addEventListener("pointerdown", ailleurs, true);
    document.addEventListener("keydown", echap);
    return () => { document.removeEventListener("pointerdown", ailleurs, true); document.removeEventListener("keydown", echap); };
  }, [ouvert]);

  const ouvrir = () => {
    if (ouvert) { setOuvert(false); return; }
    setOnglet(h.pret || objectifPret || (toutes && !h.fini) ? "principale" : "quotidienne");
    setOuvert(true);
    signaler("missions");
  };
  const faire = async (action: string, ok: (n: Etat) => string) => {
    if (occupe) return;
    setOccupe(true);
    try { const n = await appel(action); majEtat(n); musique.tinte(); toast(ok(n), "ok"); } catch (e) { toast((e as Error).message, "erreur"); }
    setOccupe(false);
  };
  const ou: Record<string, string> = { peche: "peche", nebularium: "nebularium", fusion: "fusion", boutique: "nebularium" };
  const objectifPret = !!etat.objectifs?.some((o) => o.pret);
  const pastille = h.pret || objectifPret ? "!" : restantes ? String(restantes) : !etat.discord.pris ? "cadeau" : "";

  return (
    <div ref={boite} className="relative">
      <button ref={bouton} type="button" data-tuto="hud-missions" onClick={ouvrir} className={`pe-rond relative ${ouvert || p.actif ? "pe-rond-on" : ""}`} aria-label="Missions" aria-expanded={ouvert}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/icones/missions.webp" alt="" className="h-7 w-7 object-contain" />
        {pastille && (
          <span className={`absolute -right-1 -top-1 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${pastille === "!" ? "bg-[#f4a93b]" : pastille === "cadeau" ? "bg-[#3b1a6e] ring-1 ring-[#ffe7a3]/60" : "bg-[#ff7ec0]"}`}>
            {pastille === "cadeau" ? <img src="/peche/icones/cadeau.webp" alt="" className="-m-0.5 h-4 w-4 object-contain" /> : pastille}
          </span>
        )}
      </button>

      {ouvert && (
        <div style={place?.panneau} className="pe-pop z-[80] rounded-2xl border border-[#ffe7a3]/25 bg-[#1a0f38]/[.97] p-3 text-left shadow-[0_18px_50px_rgba(0,0,0,.55)] backdrop-blur">
          <span className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#ffe7a3]/25 bg-[#1a0f38]" style={{ left: place?.pointe ?? 0 }} />
          {/* onglets */}
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-white/5 p-0.5" role="tablist">
            {([["principale", "Principale", h.pret || objectifPret ? "!" : ""], ["quotidienne", "Quotidienne", restantes ? String(restantes) : ""]] as const).map(([k, nom, b]) => (
              <button key={k} type="button" role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)} className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition ${onglet === k ? "bg-[#ffe7a3] text-[#3b1a6e] shadow" : "text-ink-soft hover:text-ink"}`}>
                {nom}
                {b && <span className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] text-white ${k === "principale" ? "bg-[#f4a93b]" : "bg-[#ff7ec0]"}`}>{b}</span>}
              </button>
            ))}
          </div>

          {onglet === "principale" ? (
            h.fini ? (
              <div className="max-h-[min(60vh,28rem)] overflow-y-auto pr-0.5"><ListeObjectifs {...p} petit /></div>
            ) : (
              <div>
                <div className="flex items-center gap-2 text-[11px] text-ink-soft">
                  <span className="font-semibold text-[#ffe7a3]">Premiers pas</span>
                  <div className="flex flex-1 gap-0.5">{Array.from({ length: h.total }, (_, k) => <span key={k} className={`h-1 flex-1 rounded-full ${k < h.i ? "bg-[#ffe7a3]/60" : k === h.i ? "bg-[#ffe7a3]" : "bg-white/10"}`} />)}</div>
                  <span className="tabular-nums">{h.i + 1}/{h.total}</span>
                </div>
                <div className="mt-2.5 flex gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/peche/creatures/scintil-2.webp" alt="" className="h-10 w-10 shrink-0 object-contain" />
                  <div className="min-w-0">
                    <p className="text-base font-semibold italic leading-tight text-ink" style={{ fontFamily: "var(--font-peche), Georgia, serif" }}>{h.titre}</p>
                    <p className="mt-0.5 text-[11px] italic leading-snug text-ink-soft/80">« {h.texte} »</p>
                  </div>
                </div>
                <div className="mt-2.5 rounded-xl bg-white/5 px-2.5 py-2">
                  <p className="text-xs font-semibold text-ink">{h.objectif}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ffd36b] to-[#ffb3e6]" style={{ width: `${Math.min(100, ((h.n || 0) / (h.but || 1)) * 100)}%` }} /></div>
                    <span className="text-[11px] tabular-nums text-ink-soft">{h.n} / {h.but}</span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
                  {h.gain?.poussiere ? <Prix n={h.gain.poussiere} /> : null}
                  {Object.entries(h.gain?.objets || {}).map(([k, n]) => (
                    <span key={k} className="inline-flex items-center gap-1 rounded-full bg-white/5 px-1.5 py-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ICONE_OBJET[k]} alt="" className="h-3.5 w-3.5 object-contain" />{n} {NOMS_OBJETS[k] || k}
                    </span>
                  ))}
                  <span className="rounded-full bg-white/5 px-1.5 py-0.5">+ niveau</span>
                </div>
                <button type="button" onClick={() => faire("histoire", (n) => `Chapitre terminé : ${String(n.resultat?.chapitre || "")}`)} disabled={!h.pret || occupe} className="pe-bouton pe-or mt-2.5 w-full rounded-full py-1.5 text-sm font-bold disabled:opacity-40">
                  {h.pret ? "Terminer le chapitre" : "En cours…"}
                </button>
              </div>
            )
          ) : (
            <div>
              <ul className="space-y-1.5">
                {etat.missions.map((m) => (
                  <li key={m.cle} className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 ${m.faite ? "bg-[#8ff0b5]/[.07]" : "bg-white/[.04]"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/peche/icones/${m.icone}.webp`} alt="" className={`h-8 w-8 shrink-0 object-contain ${m.faite ? "opacity-60" : ""}`} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-semibold leading-tight ${m.faite ? "text-[#8ff0b5]" : "text-ink"}`}>{m.texte}</p>
                      {!m.faite ? (
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#c79bff] to-[#ffb3e6]" style={{ width: `${(m.n / m.but) * 100}%` }} /></div>
                          <span className="text-[10px] tabular-nums text-ink-soft">{m.n}/{m.but}</span>
                        </div>
                      ) : <p className="text-[10px] text-[#8ff0b5]/80">Faite ✓</p>}
                    </div>
                    {m.faite ? <span className="text-[11px] text-[#8ff0b5]">+{nombre(m.gain)}</span> : (
                      <button type="button" onClick={() => { setOuvert(false); aller(ou[m.icone] || "nebularium"); }} className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold text-ink hover:bg-white/20" title={`Gain : ${nombre(m.gain)} Poussière d'étoile`}>
                        <Prix n={m.gain} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <div className={`mt-2.5 flex items-center gap-2.5 rounded-xl border px-2.5 py-2 ${toutes && !etat.discord.pris ? "border-[#ffe7a3]/50 bg-[#ffe7a3]/10" : "border-white/10 bg-white/[.03]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/peche/objets/sac-poussiere.webp" alt="" className={`h-9 w-9 shrink-0 object-contain ${toutes && !etat.discord.pris ? "pe-flotte" : "opacity-70"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-ink">Cadeau du jour sur Discord</p>
                  <p className="truncate text-[10px] text-ink-soft">{etat.discord.label}</p>
                </div>
                {etat.discord.pris ? <span className="text-[11px] font-semibold text-[#8ff0b5]">Reçu ✓</span> : (
                  <button type="button" disabled={!toutes || occupe} onClick={() => faire("cadeau", (n) => `Cadeau envoyé sur ton compte Discord : ${(n.resultat?.given || []).join(", ").replace(/\*\*/g, "").replace(/\p{Extended_Pictographic}|️/gu, "").replace(/\s+/g, " ").trim() || n.discord.label}`)} className="pe-bouton shrink-0 rounded-full bg-gradient-to-b from-[#ffe08a] to-[#f4a93b] px-3 py-1 text-[11px] font-bold text-[#3b1a6e] disabled:opacity-40">
                    {toutes ? "Récupérer" : `${etat.missions.length - restantes}/${etat.missions.length}`}
                  </button>
                )}
              </div>
              <p className="mt-2 text-center text-[10px] text-ink-soft/60">Nouvelles missions chaque jour à minuit</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

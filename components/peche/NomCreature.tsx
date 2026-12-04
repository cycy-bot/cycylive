"use client";

// Nom d'une créature avec un petit crayon : on peut lui donner le nom qu'on veut (vide = nom de son espèce).

import { useEffect, useRef, useState } from "react";
import { appel, type Catalogue, type Etat } from "./api";

export function NomCreature({ id, nom, majEtat, toast, className = "", taille = "h-4 w-4" }: { id: number; nom: string; majEtat: (e: Etat) => void; toast: (t: string, type?: "ok" | "erreur") => void; className?: string; taille?: string }) {
  const [edition, setEdition] = useState(false);
  const [val, setVal] = useState(nom);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!edition) setVal(nom); }, [nom, edition]);
  useEffect(() => { if (edition) champ.current?.select(); }, [edition]);
  const valider = async () => {
    setEdition(false);
    const v = val.trim();
    if (v === nom) return;
    try { majEtat(await appel("nommer-creature", { id, nom: v })); } catch (e) { toast((e as Error).message, "erreur"); setVal(nom); }
  };
  if (edition) {
    return (
      <input
        ref={champ}
        value={val}
        maxLength={18}
        onChange={(e) => setVal(e.target.value)}
        onBlur={valider}
        onKeyDown={(e) => { if (e.key === "Enter") valider(); if (e.key === "Escape") { setVal(nom); setEdition(false); } }}
        className={`w-32 rounded-lg border border-[#ffe7a3]/50 bg-black/30 px-1.5 py-0.5 text-ink outline-none ${className}`}
        aria-label="Nom de la créature"
        placeholder="Son nom"
      />
    );
  }
  return (
    <span className={`inline-flex min-w-0 items-center gap-1 ${className}`}>
      <span className="truncate">{nom}</span>
      <button type="button" onClick={(e) => { e.stopPropagation(); setEdition(true); }} className="shrink-0 rounded p-0.5 text-ink-soft/70 hover:bg-white/10 hover:text-[#ffe7a3]" aria-label="Renommer" title="Lui donner un nom">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/peche/icones/crayon2.webp" alt="" className={`${taille} object-contain`} />
      </button>
    </span>
  );
}

// Élément de l'espèce : son médaillon illustré et son nom, dans sa couleur
const COULEUR_ELEMENT: Record<string, string> = {
  eau: "#6fb6ff", feu: "#ff8a5c", plante: "#7fd88a", roche: "#c9a27a", sol: "#e0b866", dragon: "#a184ff",
  acier: "#c3cede", fee: "#ff9fd8", psy: "#e07bff", spectre: "#a39be0", tenebres: "#8a76b8",
};
export function Element({ cle, nom, className = "" }: { cle?: string; nom?: string; className?: string }) {
  if (!cle) return null;
  const c = COULEUR_ELEMENT[cle] || "#ccc";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full py-px pl-1.5 pr-2 text-[10px] font-semibold leading-tight ${className}`} style={{ color: c, background: `${c}22`, boxShadow: `inset 0 0 0 1px ${c}55` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/peche/elements/${cle}.webp`} alt="" className="-ml-1 h-4 w-4 object-contain" />
      {nom || cle}
    </span>
  );
}

/** Le ou les éléments d'une espèce (les hybrides en ont deux). */
export function Elements({ e, cat, className = "" }: { e: string; cat: Catalogue; className?: string }) {
  const sp = cat.especes[e];
  const liste = sp?.elements || (sp?.element ? [sp.element] : []);
  return <>{liste.map((k) => <Element key={k} cle={k} nom={cat.elements?.[k]} className={className} />)}</>;
}

"use client";

// Nom d'une créature avec un petit crayon : on peut lui donner le nom qu'on veut (vide = nom de son espèce).

import { useEffect, useRef, useState } from "react";
import { appel, type Etat } from "./api";

export function NomCreature({ id, nom, majEtat, toast, className = "", taille = "h-3.5 w-3.5" }: { id: number; nom: string; majEtat: (e: Etat) => void; toast: (t: string, type?: "ok" | "erreur") => void; className?: string; taille?: string }) {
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
        <svg viewBox="0 0 24 24" className={taille} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>
      </button>
    </span>
  );
}

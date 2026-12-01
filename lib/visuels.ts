"use client";

// Visuels des jeux remplacés depuis l'admin de CycyBot (🎨 Visuels des saisons) : { chemin d'origine → nouvelle image }.
// visuel("/coffres/fonds/noel.webp") renvoie l'image remplacée si Cycy en a mis une, sinon le chemin d'origine.
// useVisuels() abonne un composant : il se redessine quand la liste arrive.
import { useEffect, useState } from "react";

const BOT = (process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr").replace(/\/+$/, "");
let carte: Record<string, string> = {};
let charge: Promise<void> | null = null;
const abonnes = new Set<() => void>();

export const visuel = (chemin: string) => carte[chemin] || chemin;

export function useVisuels(): (chemin: string) => string {
  const [, maj] = useState(0);
  useEffect(() => {
    const f = () => maj((n) => n + 1);
    abonnes.add(f);
    charge ||= fetch(`${BOT}/api/visuels`, { signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : ({} as Record<string, string>)))
      .then((d) => {
        if (d && typeof d === "object" && Object.keys(d).length) { carte = d; abonnes.forEach((g) => g()); }
      })
      .catch(() => {});
    return () => { abonnes.delete(f); };
  }, []);
  return visuel;
}

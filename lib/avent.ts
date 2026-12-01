"use client";

// Calendrier de l'Avent : il n'apparaît (menu Jeux, /jeux, accueil) que lorsque CycyBot le dit
// publié et ouvert (1er → 24 décembre, plus les jours de rattrapage éventuels).
import { useEffect, useState } from "react";

const BOT = (process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr").replace(/\/+$/, "");
const URL_STATUT = BOT + "/api/avent/statut";

export const AVENT = { nom: "Calendrier de l'Avent", href: "/jeux/avent", note: "1 case / jour" } as const;

// Côté navigateur (menu) : un seul appel partagé par la page
let memo: Promise<boolean> | null = null;
export function useAventOuvert(): boolean {
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    memo ||= fetch(URL_STATUT, { signal: AbortSignal.timeout(5000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Boolean(d?.ouvert))
      .catch(() => false);
    let actif = true;
    memo.then((v) => { if (actif) setOuvert(v); });
    return () => { actif = false; };
  }, []);
  return ouvert;
}

"use client";

// Mise en page des scènes (pêche, Nébularium) : la scène 3:2 prend toute la place disponible
// dans le cadre du jeu. Sur un écran en hauteur (téléphone, tablette en portrait), la « console »
// (boutons, fiche de la créature) se range sous la scène ; sur un écran large (tablette en
// paysage, ordinateur), elle se pose en bas de la scène. Tout tient toujours à l'écran.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { VUE, W } from "./moteur";

export function useTaille<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [taille, setTaille] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const maj = () => setTaille({ w: el.clientWidth, h: el.clientHeight });
    maj();
    const ro = new ResizeObserver(maj);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, taille] as const;
}

export function DispositionScene({ scene, dansScene, console: cons, tuto, zone, surcouche, apart = 0, cadrable = false, dehors = false }: { scene: ReactNode; dansScene?: ReactNode; console?: ReactNode; tuto?: string; zone?: string; surcouche?: ReactNode; apart?: number; cadrable?: boolean; dehors?: boolean }) {
  const [ref, { w, h }] = useTaille<HTMLDivElement>();
  // écran en hauteur (téléphone, tablette en portrait) : la console se range sous la scène
  const portrait = h > w * 0.95;
  // place gardée sous la scène pour la console (fiche, rangée des créatures, décorations)
  // dehors = la console ne doit rien cacher de la scène (décoration : on veut voir tout l'îlot) : elle passe dessous
  const dessous = portrait || dehors;
  const reserve = portrait ? Math.max(apart, 150) : dehors ? apart : apart && h - Math.min(w, h * 1.5) / 1.5 < apart ? apart : 0;
  let sw = Math.max(0, Math.min(w, (h - reserve) * 1.5));
  let sh = sw / 1.5;
  // téléphone : le Nébularium serait minuscule en 3:2. On le montre plus haut et on recadre les côtés
  // (les créatures restent dans la partie visible), jusqu'à un format presque carré.
  if (cadrable && portrait) { sw = w; sh = Math.max(sw / 1.5, Math.min(h - reserve, sw * (sw < 600 ? 1.15 : 0.9))); }
  const cw = Math.max(sw, sh * 1.5); // largeur de la scène entière (plus large que l'écran si recadrée)
  const decal = (sw - cw) / 2;
  // partie visible, en coordonnées de scène (1536 de large) : fixée dès le rendu, pour que les
  // créatures qui arrivent soient tout de suite placées dans la partie visible
  if (cadrable && cw > 0) { VUE.x0 = (-decal / cw) * W; VUE.x1 = ((sw - decal) / cw) * W; VUE.marge = 84 * (W / cw); }
  useEffect(() => () => { if (cadrable) { VUE.x0 = 0; VUE.x1 = W; } }, [cadrable]);
  return (
    <div ref={ref} data-tuto={zone} className="relative flex h-full w-full touch-manipulation flex-col items-center justify-center overscroll-contain">
      <div data-tuto={tuto} className="relative shrink-0 overflow-hidden rounded-[22px] shadow-[0_10px_40px_rgba(0,0,0,.45)] ring-1 ring-white/10" style={{ width: sw, height: sh }}>
        <div className="absolute top-0" style={{ left: decal, width: cw, height: sh }}>{scene}</div>
        {dansScene}
        {!dessous && cons && <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-2 sm:p-3 [&>*]:pointer-events-auto">{cons}</div>}
      </div>
      {dessous && cons && <div className="pe-console mt-2 flex w-full min-h-0 shrink flex-col items-center overflow-y-auto" style={{ maxWidth: sw, maxHeight: Math.max(reserve, h - sh - 8) }}>{cons}</div>}
      {surcouche && <div className="absolute inset-0 z-10 flex items-center justify-center p-2">{surcouche}</div>}
    </div>
  );
}

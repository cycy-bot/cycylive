"use client";

// Mise en page des scènes (pêche, Nébularium) : la scène 3:2 prend toute la place disponible
// dans le cadre du jeu. Sur un écran en hauteur (téléphone, tablette en portrait), la « console »
// (boutons, fiche de la créature) se range sous la scène ; sur un écran large (tablette en
// paysage, ordinateur), elle se pose en bas de la scène. Tout tient toujours à l'écran.

import { useEffect, useRef, useState, type ReactNode } from "react";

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

export function DispositionScene({ scene, dansScene, console: cons, tuto, zone, surcouche, apart = 0 }: { scene: ReactNode; dansScene?: ReactNode; console?: ReactNode; tuto?: string; zone?: string; surcouche?: ReactNode; apart?: number }) {
  const [ref, { w, h }] = useTaille<HTMLDivElement>();
  // « apart » : la console a besoin de place sous la scène (ex. décorer : il faut voir tout le sol)
  const sw = Math.max(0, Math.min(w, (h - (apart && h - Math.min(w, h * 1.5) / 1.5 < apart ? apart : 0)) * 1.5));
  const sh = sw / 1.5;
  const portrait = h - sh >= 150 || (apart > 0 && h - sh >= apart - 4);
  return (
    <div ref={ref} data-tuto={zone} className="relative flex h-full w-full touch-manipulation flex-col items-center justify-center overscroll-contain">
      {(
        <>
          <div data-tuto={tuto} className="relative shrink-0 overflow-hidden rounded-[22px] shadow-[0_10px_40px_rgba(0,0,0,.45)] ring-1 ring-white/10" style={{ width: sw, height: sh }}>
            {scene}
            {dansScene}
            {!portrait && cons && <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-2 sm:p-3 [&>*]:pointer-events-auto">{cons}</div>}
          </div>
          {portrait && cons && <div className="pe-console mt-2 flex max-h-[48%] w-full min-h-0 shrink flex-col items-center overflow-y-auto" style={{ maxWidth: sw }}>{cons}</div>}
        </>
      )}
      {surcouche && <div className="absolute inset-0 z-10 flex items-center justify-center p-2">{surcouche}</div>}
    </div>
  );
}

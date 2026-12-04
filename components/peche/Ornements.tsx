"use client";

// Petits éléments communs : la main qui invite à toucher, le bouton du son, le ciel étoilé animé.

import { useEffect, useRef, useState } from "react";
import { musique } from "./musique";

/** La main du jeu (dessin de Cycy) qui tapote l'endroit à toucher. Le bout de l'index est en haut à 43 % de la largeur. */
export function Doigt({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`pe-main pointer-events-none absolute block h-16 w-12 ${className}`} style={style} aria-hidden>
      <span className="pe-main-onde absolute left-[43%] top-[4%] h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe7a3]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/peche/icones/main.webp" alt="" className="pe-main-doigt absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_10px_rgba(20,6,45,.55)]" />
    </span>
  );
}

/** Icônes illustrées du jeu (dessins de Cycy). */
export function IconeJeu({ nom, className = "h-6 w-6" }: { nom: "amenager" | "reglages" | "son" | "crayon" | "main" | "boutique" | "missions"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/peche/icones/${nom}.webp`} alt="" className={`object-contain ${className}`} aria-hidden />;
}

/** Icônes du jeu (dessinées, dans le thème : traits doux, touches dorées). */
export function Icone({ nom, className = "h-5 w-5" }: { nom: "decorer" | "theme" | "plume" | "outils" | "cadeau" | "brume" | "musique" | "effets" | "coeur" | "boutique" | "fermer"; className?: string }) {
  // le cadeau a son illustration (dans la DA du jeu)
  // eslint-disable-next-line @next/next/no-img-element
  if (nom === "cadeau") return <img src="/peche/icones/cadeau.webp" alt="" className={`object-contain ${className}`} aria-hidden />;
  const trait = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {nom === "decorer" && (<>
        <path {...trait} d="M12 3.5c-4.9 0-8.5 3.3-8.5 7.6 0 3.6 2.8 5.9 5.6 5.9 1.4 0 1.9-.8 1.9-1.7 0-1.2-.9-1.6-.9-2.6 0-1 .8-1.6 2-1.6h2.3c2.6 0 4.1-1.6 4.1-3.9C18.5 5.8 15.6 3.5 12 3.5z" />
        <circle cx="8" cy="10" r="1.3" fill="#ff9fd2" /><circle cx="11.5" cy="7" r="1.3" fill="#ffd36b" /><circle cx="15.5" cy="8.6" r="1.3" fill="#9fd8ff" />
        <path d="M18.5 15.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="#ffe7a3" />
      </>)}
      {nom === "theme" && (<>
        <rect {...trait} x="3.5" y="5" width="17" height="14" rx="3" />
        <path {...trait} d="M3.8 16l4.6-4.3 3.6 3.2 2.6-2.2 5.6 4.6" />
        <circle cx="16" cy="9" r="1.7" fill="#ffd36b" />
      </>)}
      {nom === "plume" && (<>
        <path {...trait} d="M19.5 4.5c-6 .3-10.5 4.6-11.6 10.8L7 19.5" />
        <path {...trait} d="M19.5 4.5c.3 5.6-3.4 10.2-10.8 11.2" />
        <path d="M13.5 9.5l-5.6 5.8" stroke="#ffd36b" strokeWidth="1.5" strokeLinecap="round" />
      </>)}
      {nom === "outils" && (<>
        <path {...trait} d="M12 3.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9-3.4-2-3.4 2 .8-3.9-2.9-2.6 3.9-.4z" />
        <path {...trait} d="M5 17.5h14M7.5 20.5h9" />
      </>)}
      {nom === "brume" && (<>
        <path {...trait} d="M6.5 15.5a3.5 3.5 0 0 1 .3-7 5 5 0 0 1 9.6 1.2 3 3 0 0 1 .6 5.8" />
        <path {...trait} d="M4 18.5h11M9 21h10" opacity=".7" />
      </>)}
      {nom === "musique" && (<>
        <path {...trait} d="M9 17.5V6l10-2v11.5" />
        <circle cx="6.8" cy="17.5" r="2.3" fill="currentColor" /><circle cx="16.8" cy="15.5" r="2.3" fill="currentColor" />
      </>)}
      {nom === "effets" && (<>
        <circle {...trait} cx="9" cy="14" r="5" />
        <circle {...trait} cx="17" cy="8" r="2.6" />
        <circle cx="7.4" cy="12.3" r="1.2" fill="#fff" opacity=".8" />
      </>)}
      {nom === "coeur" && (<>
        <path d="M12 20.5s-7.2-4.4-9.2-8.9C1.4 8.3 3.4 4.8 6.9 4.8c2 0 3.4 1.1 4.1 2.4.7-1.3 2.1-2.4 4.1-2.4 3.5 0 5.5 3.5 4.1 6.8-2 4.5-7.2 8.9-7.2 8.9z" fill="url(#pe-coeur-i)" />
        <defs><linearGradient id="pe-coeur-i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc2e4" /><stop offset="1" stopColor="#ff5fae" /></linearGradient></defs>
      </>)}
      {nom === "boutique" && (<>
        <path {...trait} d="M4.5 9.5V19h15V9.5M3.5 9.5l1.6-4.5h13.8l1.6 4.5c0 1.4-1.2 2.3-2.6 2.3s-2.4-1-2.4-2.3c0 1.4-1.1 2.3-2.5 2.3S9.5 10.9 9.5 9.5c0 1.4-1 2.3-2.4 2.3S3.5 10.9 3.5 9.5z" />
        <path {...trait} d="M10 19v-4.5h4V19" />
      </>)}
      {nom === "fermer" && <path {...trait} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />}
    </svg>
  );
}

/** Bouton du son : musique et bruitages se règlent séparément (volume, couper). */
export function BoutonSon({ className = "" }: { className?: string }) {
  const [, maj] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => { musique.charger(); maj((x) => x + 1); return musique.ecouter(() => maj((x) => x + 1)); }, []);
  // le petit encadré se referme dès qu'on touche ailleurs sur l'écran
  const boite = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  // l'encadré se place sous le bouton, mais toujours entièrement dans l'écran (ex. pendant la cinématique)
  const [place, setPlace] = useState<ReturnType<typeof placerSous>>(null);
  useEffect(() => {
    if (!ouvert) return;
    const maj = () => setPlace(placerSous(bouton.current, 240));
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
  const r = musique.reglages;
  const toutCoupe = (r.muet || r.volume === 0) && (r.effetsMuets || r.effets === 0);
  const ligne = (titre: string, icone: "musique" | "effets", vol: number, muet: boolean, regler: (v: number) => void, basculer: () => void) => (
    <div className="mt-2.5 first:mt-0">
      <div className="mb-1.5 flex items-center gap-2">
        <Icone nom={icone} className="h-4 w-4 text-[#ffe7a3]" />
        <span className="flex-1 text-xs font-semibold">{titre}</span>
        <button type="button" onClick={basculer} className={`relative h-5 w-9 rounded-full transition ${muet ? "bg-white/15" : "bg-[#ffd36b]"}`} aria-label={muet ? `Activer : ${titre}` : `Couper : ${titre}`} aria-pressed={!muet}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${muet ? "left-0.5" : "left-[1.15rem]"}`} />
        </button>
      </div>
      <input type="range" min={0} max={100} value={Math.round(vol * 100)} disabled={muet} onChange={(e) => regler(Number(e.target.value) / 100)} className="pe-volume w-full disabled:opacity-40" aria-label={`Volume : ${titre}`} />
    </div>
  );
  return (
    <div ref={boite} className={`relative ${className}`}>
      <button ref={bouton} type="button" onClick={() => { musique.demarrer(); setOuvert((o) => !o); }} className="pe-rond relative" aria-label="Son" aria-expanded={ouvert}>
        <IconeJeu nom="son" className={`pointer-events-none h-6 w-6 ${toutCoupe || !musique.pret ? "opacity-45 grayscale-[.4]" : ""}`} />
        {(toutCoupe || !musique.pret) && <span className="pointer-events-none absolute h-[2px] w-7 rotate-45 rounded-full bg-[#ff9fb5] shadow" aria-hidden />}
      </button>
      {ouvert && place && (
        <div style={place?.panneau} className="pe-pop z-[130] rounded-2xl border border-white/10 bg-[#1a0f38]/95 p-3 text-sm text-ink shadow-2xl backdrop-blur" onPointerDown={(e) => e.stopPropagation()}>
          {ligne("Musique", "musique", r.volume, r.muet, (v) => { musique.demarrer(); musique.regler({ volume: v }); }, () => { musique.demarrer(); musique.regler({ muet: !r.muet }); })}
          {ligne("Bruitages", "effets", r.effets, r.effetsMuets, (v) => { musique.regler({ effets: v }); musique.bloup(); }, () => { musique.regler({ effetsMuets: !r.effetsMuets }); })}
        </div>
      )}
      <style>{`.pe-volume{accent-color:#ffd36b;height:1rem}`}</style>
    </div>
  );
}

/** Ciel animé : des étoiles qui scintillent doucement et, de temps en temps, une étoile filante. */
export function CielEtoile({ className = "", densite = 1, filantes = true }: { className?: string; densite?: number; filantes?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = cv.current;
    if (!el) return;
    const c = el.getContext("2d")!;
    type Et = { x: number; y: number; r: number; v: number; p: number; teinte: string };
    type Fil = { x: number; y: number; vx: number; vy: number; vie: number; age: number };
    let etoiles: Et[] = [];
    const fil: Fil[] = [];
    let raf = 0, prec = performance.now(), prochaine = 1.5;
    const remplir = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = el.clientWidth * dpr; el.height = el.clientHeight * dpr;
      const n = Math.round((el.clientWidth * el.clientHeight) / 9000 * densite);
      const teintes = ["255,255,255", "255,240,210", "240,215,255", "215,230,255"];
      etoiles = Array.from({ length: n }, () => ({ x: Math.random() * el.width, y: Math.random() * el.height, r: (0.4 + Math.random() * 1.3) * dpr, v: 0.4 + Math.random() * 1.6, p: Math.random() * 6.3, teinte: teintes[Math.floor(Math.random() * teintes.length)] }));
    };
    remplir();
    const ro = new ResizeObserver(remplir);
    ro.observe(el);
    const boucle = (now: number) => {
      raf = requestAnimationFrame(boucle);
      const dt = Math.min(0.05, (now - prec) / 1000);
      prec = now;
      const t = now / 1000;
      c.clearRect(0, 0, el.width, el.height);
      for (const e of etoiles) {
        const a = 0.25 + 0.75 * Math.pow((Math.sin(t * e.v + e.p) + 1) / 2, 2);
        c.fillStyle = `rgba(${e.teinte},${a})`;
        c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.fill();
        if (e.r > 1.3 && a > 0.8) { // les plus grosses étoiles brillent en croix
          c.strokeStyle = `rgba(${e.teinte},${(a - 0.8) * 2.5})`;
          c.lineWidth = 0.6;
          c.beginPath(); c.moveTo(e.x - e.r * 4, e.y); c.lineTo(e.x + e.r * 4, e.y); c.moveTo(e.x, e.y - e.r * 4); c.lineTo(e.x, e.y + e.r * 4); c.stroke();
        }
      }
      if (filantes) {
        prochaine -= dt;
        if (prochaine <= 0) {
          prochaine = 2.5 + Math.random() * 4.5;
          const vit = (500 + Math.random() * 400) * (el.width / 1400);
          const ang = 0.35 + Math.random() * 0.35;
          fil.push({ x: Math.random() * el.width * 0.8 + el.width * 0.1, y: Math.random() * el.height * 0.35, vx: -Math.cos(ang) * vit * (Math.random() < 0.5 ? -1 : 1), vy: Math.sin(ang) * vit, vie: 0.9 + Math.random() * 0.5, age: 0 });
        }
        for (let i = fil.length - 1; i >= 0; i--) {
          const s = fil[i];
          s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.age > s.vie) { fil.splice(i, 1); continue; }
          const a = Math.sin((s.age / s.vie) * Math.PI);
          const lx = s.x - s.vx * 0.18, ly = s.y - s.vy * 0.18;
          const g = c.createLinearGradient(s.x, s.y, lx, ly);
          g.addColorStop(0, `rgba(255,250,235,${a})`);
          g.addColorStop(1, "rgba(255,220,255,0)");
          c.strokeStyle = g; c.lineWidth = 2; c.lineCap = "round";
          c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(lx, ly); c.stroke();
          c.fillStyle = `rgba(255,255,255,${a})`;
          c.beginPath(); c.arc(s.x, s.y, 1.8, 0, Math.PI * 2); c.fill();
        }
      }
    };
    raf = requestAnimationFrame(boucle);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [densite, filantes]);
  return <canvas ref={cv} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden />;
}

/**
 * Petit panneau qui se déroule sous une icône du haut de l'écran : toujours entièrement visible
 * (sur téléphone, il se recentre dans l'écran), avec sa petite pointe sous l'icône.
 */
export function placerSous(el: HTMLElement | null, largeur: number): { panneau: React.CSSProperties; pointe: number } | null {
  if (!el || typeof window === "undefined") return null;
  const r = el.getBoundingClientRect();
  const L = Math.min(largeur, window.innerWidth - 16);
  const left = Math.max(8, Math.min(window.innerWidth - L - 8, r.right + 8 - L));
  return { panneau: { position: "fixed", top: r.bottom + 10, left, width: L }, pointe: r.left + r.width / 2 - left - 6 };
}

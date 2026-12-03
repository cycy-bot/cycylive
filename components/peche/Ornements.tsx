"use client";

// Petits éléments communs : la main qui invite à toucher, le bouton du son, le ciel étoilé animé.

import { useEffect, useRef, useState } from "react";
import { musique } from "./musique";

/** Main dessinée (dans les couleurs du jeu) qui tapote l'endroit à toucher. */
export function Doigt({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`pe-main pointer-events-none absolute block h-16 w-16 ${className}`} style={style} aria-hidden>
      <span className="pe-main-onde absolute left-[22%] top-[6%] h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe7a3]" />
      <svg viewBox="0 0 64 64" className="pe-main-doigt absolute inset-0 h-full w-full drop-shadow-[0_6px_10px_rgba(20,6,45,.55)]">
        <defs>
          <linearGradient id="pe-main-g" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#f6e9ff" />
            <stop offset="1" stopColor="#dcc4ff" />
          </linearGradient>
        </defs>
        <path
          d="M14 6.5c2.6 0 4.6 2 4.6 4.6v17.2l2.1-1c2.1-1 4.5-.3 5.7 1.6l.3.5 1.1-.5c2.3-1 4.9-.1 6 2l.3.6 1-.3c2.5-.8 5.1.6 5.8 3.1l2.7 9.6c1.9 6.8-1.6 13.9-8.2 16.4l-3.4 1.3c-6 2.2-12.7-.2-15.9-5.7L9.5 40.2c-1.1-1.9-.6-4.3 1.2-5.6 1.4-1 3.2-1 4.6-.1V11.1c0-2.6-3.9-4.6-1.3-4.6z"
          fill="url(#pe-main-g)"
          stroke="#6b3fc4"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M28.5 31.5v6M35.5 33v5.5" stroke="#b89ae8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <circle cx="14" cy="10" r="2.2" fill="#ffe7a3" />
      </svg>
    </span>
  );
}

/** Bouton du son : touche pour couper / remettre, maintiens ouvert pour régler le volume. */
export function BoutonSon({ className = "" }: { className?: string }) {
  const [, maj] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => { musique.charger(); maj((x) => x + 1); return musique.ecouter(() => maj((x) => x + 1)); }, []);
  const r = musique.reglages;
  const coupe = r.muet || r.volume === 0 || !musique.pret;
  return (
    <div className={`relative ${className}`}>
      <button type="button" onClick={() => { musique.demarrer(); setOuvert((o) => !o); }} className="pe-rond text-ink" aria-label="Musique" aria-expanded={ouvert}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />
          {coupe ? <path d="m16 9 5 6M21 9l-5 6" /> : <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></>}
        </svg>
      </button>
      {ouvert && (
        <div className="pe-pop absolute right-0 top-12 z-40 w-56 rounded-2xl border border-white/10 bg-[#1a0f38]/95 p-3 text-sm text-ink shadow-2xl backdrop-blur" onPointerDown={(e) => e.stopPropagation()}>
          <p className="mb-2 font-semibold">Musique d&apos;ambiance</p>
          <label className="flex items-center gap-2 text-xs text-ink-soft">
            <span aria-hidden>🔈</span>
            <input type="range" min={0} max={100} value={Math.round(r.volume * 100)} onChange={(e) => { musique.demarrer(); musique.regler({ volume: Number(e.target.value) / 100, muet: false }); }} className="pe-volume flex-1" aria-label="Volume" />
            <span aria-hidden>🔊</span>
          </label>
          <button type="button" onClick={() => { musique.demarrer(); musique.regler({ muet: !r.muet }); }} className="mt-3 w-full rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
            {r.muet ? "Remettre le son" : "Couper le son"}
          </button>
        </div>
      )}
      <style>{`.pe-volume{accent-color:#ffd36b}`}</style>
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

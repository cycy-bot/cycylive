"use client";

// Miniatures des récompenses du jour qui suivent la saison (calendrier des saisons de CycyBot) :
// ticket, coffres, grappin et Cosmo-Capsules prennent le décor de Noël, d'Halloween ou de Pâques,
// puis redeviennent astraux. Les Cosmo-Capsules ne montrent jamais de figurine (pas de spoiler).
import { useSaison } from "@/lib/saison";
import { useVisuels, visuel as V } from "@/lib/visuels";
import { poseAccessoireImage } from "@/components/arcade/Creature";

type Theme = "astral" | "noel" | "halloween" | "paques";
function useTheme(): Theme {
  useVisuels();
  const e = useSaison();
  const c = e?.apercu ? e.decor : e?.saison?.cle;
  return c === "noel" || c === "halloween" || c === "paques" ? c : "astral";
}

const etoile = (x: number, y: number, k: number, c = "#ffe7a8", key?: number | string) => (
  <path key={key} transform={`translate(${x} ${y}) scale(${k})`} d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" fill={c} />
);

// ── Ticket à gratter ─────────────────────────────────────────
// image, proportions et zone à gratter (en % de l'image), comme sur la page du jeu
const TICKETS: Record<Theme, { img: string; ratio: number; zone: [number, number, number, number]; fond: string; dessus: boolean }> = {
  astral: { img: "/ticket/ticket.webp", ratio: 1349 / 864, zone: [10.378, 18.634, 79.318, 60.88], fond: "#fbf3ee", dessus: false },
  noel: { img: "/ticket/noel.webp", ratio: 1549 / 1015, zone: [11.6, 22.1, 76.9, 54.2], fond: "#fdf3e6", dessus: true },
  halloween: { img: "/ticket/halloween.webp", ratio: 1549 / 1015, zone: [12.3, 22.7, 75.1, 51.9], fond: "#fdecd8", dessus: true },
  paques: { img: "/ticket/paques.webp", ratio: 1549 / 1015, zone: [11.9, 22.0, 75.6, 53.5], fond: "#fbeef6", dessus: true },
};

export function GratterSaison({ k, accent }: { k: string; accent: string }) {
  const t = TICKETS[useTheme()];
  // le ticket tient dans 232 × 148, centré
  const w = Math.min(232, 148 * t.ratio), h = w / t.ratio;
  const x0 = 160 - w / 2, y0 = 100 - h / 2;
  const [zl, zt, zw, zh] = t.zone;
  const zx = x0 + (zl / 100) * w, zy = y0 + (zt / 100) * h, zW = (zw / 100) * w, zH = (zh / 100) * h;
  // couche argentée restante à gauche, bord gratté irrégulier
  const bord = [0.4, 0.44, 0.38, 0.46, 0.37, 0.45, 0.39, 0.43];
  const argent = `M${zx} ${zy} ` + bord.map((b, i) => `L${zx + zW * b} ${zy + (zH * i) / (bord.length - 1)}`).join(" ") + ` L${zx} ${zy + zH} Z`;
  const gx = zx + zW * 0.69, gy = zy + zH * 0.4;
  return (
    <>
      <defs>
        <radialGradient id={`${k}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={accent} stopOpacity="0.5" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${k}-argent`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#cfc6ea" /><stop offset=".45" stopColor="#f4effc" /><stop offset=".6" stopColor="#dccff0" /><stop offset="1" stopColor="#b9addb" />
        </linearGradient>
        <clipPath id={`${k}-zone`}><rect x={zx} y={zy} width={zW} height={zH} rx="6" /></clipPath>
      </defs>
      <ellipse cx="160" cy="100" rx="150" ry="95" fill={`url(#${k}-halo)`} />
      <g transform="rotate(-6 160 100)">
        {!t.dessus && <image href={V(t.img)} x={x0} y={y0} width={w} height={h} preserveAspectRatio="xMidYMid meet" />}
        <g clipPath={`url(#${k}-zone)`}>
          <rect x={zx} y={zy} width={zW} height={zH} fill={t.fond} />
          <path transform={`translate(${gx} ${gy}) scale(1.25)`} d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#f5c46b" stroke="#c98f2a" strokeWidth="1" />
          <text x={gx} y={gy + 32} textAnchor="middle" fontSize="13.5" fontWeight="900" fill="#4a2a6e" fontFamily="system-ui, sans-serif">+50 Éclats</text>
          <path d={argent} fill={`url(#${k}-argent)`} />
          {[[0.1, 0.2], [0.26, 0.8], [0.18, 0.5], [0.3, 0.12]].map(([a, b], i) => (
            <path key={i} transform={`translate(${zx + zW * a} ${zy + zH * b}) scale(.6)`} d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" fill="#d6aa5a" opacity=".7" />
          ))}
          {[[0.49, 0.18, 20], [0.52, 0.62, -30], [0.47, 0.86, 50]].map(([a, b, r], i) => (
            <rect key={i} x={zx + zW * a} y={zy + zH * b} width="6" height="2.5" rx="1" fill="#d9cdf0" transform={`rotate(${r} ${zx + zW * a} ${zy + zH * b})`} />
          ))}
        </g>
        {/* cadre ajouré des tickets de fête, posé par-dessus la zone */}
        {t.dessus && <image href={V(t.img)} x={x0} y={y0} width={w} height={h} preserveAspectRatio="xMidYMid meet" />}
      </g>
      <g transform="translate(250 148) rotate(18)">
        <circle r="17" fill="#f5c46b" stroke="#fff3c8" strokeWidth="2.5" />
        <circle r="11" fill="none" stroke="#c98f2a" strokeWidth="2" />
        <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#c98f2a" />
      </g>
    </>
  );
}

// ── Les 3 coffres scellés ────────────────────────────────────
const COFFRES: Record<Theme, { g: string; d: string; centre: string; lueur: string }> = {
  astral: { g: "comete", d: "nebuleuse", centre: "lune", lueur: "#8fd8ff" },
  noel: { g: "perenoel", d: "houx", centre: "glace", lueur: "#bfe9ff" },
  halloween: { g: "citrouille", d: "chatnoir", centre: "fantome", lueur: "#c4b5fd" },
  paques: { g: "lapin", d: "nid", centre: "chocolat", lueur: "#fde68a" },
};

export function CoffresSaison({ k }: { k: string }) {
  const th = useTheme();
  const c = COFFRES[th];
  const pieces: [number, number, number, number][] = [[60, 50, 6, -20], [262, 56, 6, 25], [120, 26, 4, 0], [206, 30, 4.5, 30]];
  return (
    <>
      <defs>
        <radialGradient id={`${k}-lueur`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset=".35" stopColor={c.lueur} stopOpacity=".55" />
          <stop offset="1" stopColor={c.lueur} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${k}-or`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" /><stop offset=".5" stopColor="#e9b65a" /><stop offset="1" stopColor="#9a6424" />
        </linearGradient>
        <linearGradient id={`${k}-voile`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d071c" stopOpacity=".15" /><stop offset="1" stopColor="#0d071c" stopOpacity=".35" />
        </linearGradient>
      </defs>
      {/* le fond de la salle des coffres du thème */}
      <image href={V(`/coffres/fonds/${th}.webp`) === `/coffres/fonds/${th}.webp` ? `/coffres/fonds/${th}-mobile.webp` : V(`/coffres/fonds/${th}.webp`)} x="-10" y="-8" width="340" height="216" preserveAspectRatio="xMidYMax slice" />
      <rect width="320" height="200" fill={`url(#${k}-voile)`} />
      <ellipse cx="163" cy="96" rx="74" ry="64" fill={`url(#${k}-lueur)`} />
      <ellipse cx="66" cy="184" rx="46" ry="6" fill="#000" opacity=".4" />
      <ellipse cx="254" cy="184" rx="46" ry="6" fill="#000" opacity=".4" />
      <ellipse cx="163" cy="180" rx="60" ry="7" fill="#000" opacity=".45" />
      <image href={V(`/coffres/${c.g}-ferme.webp`)} x="8" y="80" width="116" height="111" />
      <image href={V(`/coffres/${c.d}-ferme.webp`)} x="196" y="80" width="116" height="111" />
      <image href={V(`/coffres/${c.centre}-ouvert.webp`)} x="90" y="42" width="146" height="140" />
      {pieces.map(([x, y, r, a], i) => (
        <g key={i} transform={`rotate(${a} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.82} fill={`url(#${k}-or)`} />
        </g>
      ))}
      {[[40, 96, 0.8], [284, 100, 0.8], [104, 70, 0.6], [222, 74, 0.6]].map(([x, y, s], i) => etoile(x, y, s, "#ffe7a8", i))}
    </>
  );
}

// ── Grappin cosmique ─────────────────────────────────────────
const PELUCHES: Record<Theme, string[]> = {
  astral: ["chat-nuit", "dragon", "etoile", "soucoupe"],
  noel: ["noel-renne", "noel-pingouin-noel", "noel-sapin", "noel-bonhomme-neige"],
  halloween: ["hal-chat-citrouille", "hal-chauve-souris", "hal-fantome-noeud", "hal-citrouille-sorciere"],
  paques: ["paq-lapin-carotte", "paq-poussin-oeuf", "paq-agneau-dodo", "paq-oeuf-fleuri"],
};

export function GrappinSaison({ accent }: { accent: string }) {
  const p = PELUCHES[useTheme()];
  const places: [number, number, number, number][] = [[280, 92, 56, -8], [292, 152, 48, 6], [36, 150, 42, -12], [34, 76, 44, 8]];
  return (
    <>
      <defs>
        <radialGradient id="gp-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={accent} stopOpacity="0.6" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <image href="/grappin/salle.webp" x="0" y="0" width="320" height="200" preserveAspectRatio="xMidYMid slice" opacity="0.45" />
      <ellipse cx="160" cy="102" rx="96" ry="100" fill="url(#gp-halo)" />
      <ellipse cx="160" cy="191" rx="84" ry="7" fill="#000" opacity="0.45" />
      <image href="/grappin/machine-pleine.webp" x="62" y="6" width="196" height="186" preserveAspectRatio="xMidYMid meet" />
      {places.map(([x, y, t, r], i) => (
        <image key={p[i]} href={V(`/grappin/peluches/${p[i]}.webp`)} x={x - t / 2} y={y - t / 2} width={t} height={t} transform={`rotate(${r} ${x} ${y})`} preserveAspectRatio="xMidYMid meet" />
      ))}
      {[[90, 30, 1], [236, 30, 0.8], [292, 104, 0.7], [24, 118, 0.7]].map(([x, y, s], i) => etoile(x, y, s, "#ffe7a8", i))}
    </>
  );
}

// ── Cosmo-Capsules : la machine (décorée selon la fête), des capsules, jamais de figurine ──
const MACHINES: Record<Theme, { src: string; ratio: number; fond?: string }> = {
  astral: { src: "/figurines/machine.webp", ratio: 932 / 640 },
  noel: { src: "/figurines/machine-noel.webp", ratio: 1073 / 700, fond: "/figurines/fond-machine-419436a00b.webp" },
  halloween: { src: "/figurines/machine-halloween.webp", ratio: 936 / 700, fond: "/figurines/fond-machine-halloween.webp" },
  paques: { src: "/figurines/machine-paques.webp", ratio: 1040 / 700, fond: "/figurines/fond-machine-paques.webp" },
};

export function CapsulesSaison({ accent }: { accent: string }) {
  const th = useTheme();
  const m = MACHINES[th];
  const hal = th === "halloween";
  const HAL: Record<string, string> = { doree: "lune", rose: "citrouille", bleue: "etoile", violette: "chauvesouris", irisee: "fantome", turquoise: "toile" };
  const NOEL: Record<string, string> = { doree: "etoile", rose: "sucre", bleue: "sapin", violette: "cadeau", irisee: "bonhomme", turquoise: "traineau" };
  const boule = (b: string) => (hal ? `/figurines/boule-hal-${HAL[b]}.webp` : th === "noel" ? `/figurines/boule-noel-${NOEL[b]}.webp` : `/figurines/boule-${b}.webp`);
  const h = 192, w = h / m.ratio;
  const boules: [string, number, number, number][] = [
    ["doree", 214, 150, 40], ["rose", 262, 162, 32], ["bleue", 236, 108, 30], ["violette", 286, 118, 26], ["irisee", 204, 70, 26], ["turquoise", 258, 62, 22],
  ];
  return (
    <>
      <defs>
        <radialGradient id="cc-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={accent} stopOpacity="0.55" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      {m.fond && <image href={V(m.fond)} x="0" y="-60" width="320" height="320" preserveAspectRatio="xMidYMid slice" opacity="0.55" />}
      <ellipse cx="104" cy="104" rx="92" ry="98" fill="url(#cc-halo)" />
      <ellipse cx="246" cy="120" rx="84" ry="74" fill="url(#cc-halo)" opacity="0.7" />
      <ellipse cx="104" cy="194" rx="56" ry="7" fill="#000" opacity="0.35" />
      <image href={V(m.src)} x={104 - w / 2} y="6" width={w} height={h} preserveAspectRatio="xMidYMid meet" />
      {boules.map(([b, x, y, t], i) => (
        <image key={i} href={V(boule(b))} x={x - t / 2} y={y - t / 2} width={t} height={t} />
      ))}
      {[[182, 34, 1], [300, 40, 0.8], [300, 182, 0.7], [186, 120, 0.6]].map(([x, y, s], i) => etoile(x, y, s, "#ffe7a8", i))}
    </>
  );
}

// ── Compagnon : l'habitat de la fête, et les compagnons qui portent ses accessoires ──
type Pose = { espece: "alien" | "chat" | "dragon"; humeur: string; x: number; y: number; w: number; h: number };
const COMPAGNONS: Pose[] = [
  { espece: "chat", humeur: "normal", x: 10, y: 78, w: 100, h: 96 },
  { espece: "alien", humeur: "content", x: 100, y: 40, w: 125, h: 120 },
  { espece: "dragon", humeur: "content", x: 208, y: 76, w: 104, h: 100 },
];
// par thème : l'habitat et la tenue de chaque compagnon (cou, yeux, tête), dans l'ordre de COMPAGNONS
const HABITATS: Record<Theme, { fond: string; tenues: string[][] }> = {
  astral: { fond: "/compagnon/habitats/nebuleuse.webp", tenues: [[], [], []] },
  noel: { fond: "/compagnon/habitats/noel-rose.webp", tenues: [["echarpenoel", "bonnettricot"], ["bonnetnoel"], ["collierclochette", "serretete"]] },
  halloween: { fond: "/compagnon/habitats/hal-violet.webp", tenues: [["hlunchauve", "hsorciere"], ["hcitrouille"], ["hnoeudaraignee", "hdiable"]] },
  paques: { fond: "/compagnon/habitats/paq-peche.webp", tenues: [["pecharpe", "ppaille"], ["pserrelapin"], ["pnoeudcloche", "poreilles"]] },
};

export function CompagnonSaison({ accent }: { accent: string }) {
  const th = useTheme();
  const hb = HABITATS[th];
  return (
    <>
      <image href={V(hb.fond)} x="0" y="-20" width="320" height="213" preserveAspectRatio="xMidYMid slice" opacity="0.9" />
      {<image href="/compagnon/decos/nuage.webp" x="104" y="140" width="112" height="52" />}
      {COMPAGNONS.map((c, i) => (
        <g key={c.espece}>
          <image href={`/compagnon/${c.espece}-b-${c.humeur}.webp`} x={c.x} y={c.y} width={c.w} height={c.h} />
          {hb.tenues[i].map((k) => {
            const q = poseAccessoireImage(k, c.espece, 1, c.humeur);
            if (!q) return null;
            const sx = c.w / 460, sy = c.h / 440;
            const ox = c.x + (q.x + q.bx * q.w) * sx, oy = c.y + (q.y + q.by * q.h) * sy;
            return <image key={k} href={q.src} x={c.x + q.x * sx} y={c.y + q.y * sy} width={q.w * sx} height={q.h * sy} preserveAspectRatio="none" transform={q.rot ? `rotate(${q.rot.toFixed(1)} ${ox} ${oy})` : undefined} />;
          })}
        </g>
      ))}
      {[[232, 40, 1], [86, 46, 0.8], [160, 24, 0.7]].map(([x, y, s2], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${s2})`} d="M0 6 C-10 -4 -18 4 -10 12 L0 20 L10 12 C18 4 10 -4 0 6 Z" fill={i ? accent : "#ff7ad9"} />
      ))}
    </>
  );
}

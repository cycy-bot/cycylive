// Accueil, carte « Leaderboard » : le top 5 des plus bavards (semaine, sinon depuis toujours)
import type { LigneClassement } from "@/lib/cycybot";

// ── Leaderboard : le vrai podium de la semaine ──
function Avatar({ l, taille }: { l: LigneClassement | undefined; taille: string }) {
  if (l?.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={l.avatar} alt="" className={`${taille} rounded-full object-cover ring-2 ring-white/70`} loading="lazy" />;
  }
  return (
    <span className={`${taille} grid place-items-center rounded-full bg-gradient-to-br from-violet-light to-violet font-display font-bold text-white ring-2 ring-white/50`}>
      {l ? l.name.slice(0, 1).toUpperCase() : "?"}
    </span>
  );
}

const nbMessages = (v: number) => (v >= 1000 ? `${(v / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} k` : v.toLocaleString("fr-FR"));
const MEDAILLE = ["from-amber-300 to-amber-500 text-[#3a2400]", "from-slate-200 to-slate-400 text-[#1e2230]", "from-orange-300 to-orange-500 text-[#3a1600]"];

export default function VisuelLeaderboard({ podium, semaine }: { podium: LigneClassement[]; semaine: boolean }) {
  const max = podium[0]?.value || 1;
  return (
    <div
      className="relative flex aspect-[16/10] flex-col justify-center gap-1 sm:gap-1.5 overflow-hidden px-4 sm:px-6 py-3"
      style={{ background: "radial-gradient(ellipse 60% 60% at 50% 20%, rgba(252,211,77,.22), transparent 65%), radial-gradient(ellipse 50% 50% at 10% 90%, rgba(181,124,255,.25), transparent 60%), linear-gradient(160deg, #241a3a, #0d0a17)" }}
      aria-hidden
    >
      <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-200/90">💬 Les plus bavards · {semaine ? "cette semaine" : "depuis toujours"}</p>
      {podium.length ? podium.map((l, i) => (
        <div key={l.login || i} className="relative flex items-center gap-2 transition-transform duration-500 group-hover:translate-x-0.5">
          <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${i < 3 ? `bg-gradient-to-br ${MEDAILLE[i]}` : "bg-white/10 text-white/70"}`}>{i + 1}</span>
          <Avatar l={l} taille="h-6 w-6 shrink-0" />
          <span className="relative h-6 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[.06]">
            <span className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet/70 to-violet-light/40" style={{ width: `${Math.max(18, Math.round((l.value / max) * 100))}%` }} />
            <span className="relative flex h-full items-center justify-between gap-2 px-2.5 text-[11px] font-semibold text-white">
              <span className="truncate">{l.name}</span>
              <span className="shrink-0 tabular-nums text-white/80">{nbMessages(l.value)}</span>
            </span>
          </span>
        </div>
      )) : <p className="text-center text-sm text-white/70">Le classement se remplit pendant les lives…</p>}
    </div>
  );
}


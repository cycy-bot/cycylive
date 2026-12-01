// Accueil : le calendrier de l'Avent, pendant qu'il est ouvert (1er → 24 décembre)
import Link from "next/link";
import { aventOuvert } from "@/lib/aventServeur";

export default async function BandeauAvent() {
  if (!(await aventOuvert())) return null;
  return (
    <section aria-label="Calendrier de l'Avent" className="mx-auto max-w-6xl px-5 md:px-8 py-2 md:py-4">
      <Link
        href="/jeux/avent"
        className="group flex flex-wrap items-center gap-4 rounded-3xl border border-amber-300/40 bg-gradient-to-r from-[#3a0f2e] via-[#2a1250] to-[#132a4a] px-6 py-5 shadow-glow-sm transition hover:border-amber-300/80"
      >
        <span className="text-4xl" aria-hidden="true">🎄</span>
        <span className="flex-1 min-w-[14rem]">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">Événement spécial</span>
          <span className="block text-xl md:text-2xl font-semibold text-ink">Le calendrier de l&apos;Avent est ouvert !</span>
          <span className="block text-sm text-ink-soft">Une case à ouvrir chaque jour jusqu&apos;au 24 décembre, avec un cadeau qui arrive sur ton profil Discord.</span>
        </span>
        <span className="rounded-full bg-amber-300/90 px-5 py-2.5 font-semibold text-[#2a1250] group-hover:bg-amber-200 transition-colors">Ouvrir la case du jour</span>
      </Link>
    </section>
  );
}

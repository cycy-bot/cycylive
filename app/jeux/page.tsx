import type { Metadata } from "next";
import VitrineJeux from "@/components/arcade/VitrineJeux";
import RedirectionAncre from "@/components/arcade/RedirectionAncre";
import { lireRecords } from "@/lib/recordsJeux";

export const metadata: Metadata = {
  title: "Jeux | Cycylive",
  description:
    "Les jeux gratuits de Cycylive : Cycy Runner, Astro Dodge, Star Catcher, CycyWord (le mot du jour), réflexes Valorant, rythme cosmique, constellations, memory et quiz avec leurs records, plus les récompenses du jour pour le Discord : ticket à gratter, compagnon, Cosmo-Capsules (figurines à collectionner), Grappin cosmique et 3 coffres scellés.",
  alternates: { canonical: "/jeux" },
  openGraph: { title: "Les jeux de Cycylive", description: "Neuf jeux à records et cinq récompenses du jour pour le Discord.", url: "/jeux" },
};

export const revalidate = 60;

const BOT = (process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr").replace(/\/+$/, "");
// Le calendrier de l'Avent n'apparaît dans /jeux que lorsqu'il est publié et ouvert (1er → 24 décembre)
async function aventOuvert(): Promise<boolean> {
  try {
    const r = await fetch(BOT + "/api/avent/statut", { next: { revalidate: 120 }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return false;
    const d = await r.json();
    return Boolean(d?.ouvert);
  } catch { return false; }
}

export default async function JeuxPage() {
  const [records, avent] = await Promise.all([lireRecords().catch(() => ({})), aventOuvert()]);
  return (
    <>
      <RedirectionAncre />
      <VitrineJeux records={records} avent={avent} />
    </>
  );
}

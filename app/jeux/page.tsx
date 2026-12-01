import type { Metadata } from "next";
import VitrineJeux from "@/components/arcade/VitrineJeux";
import RedirectionAncre from "@/components/arcade/RedirectionAncre";
import { lireRecords } from "@/lib/recordsJeux";
import { aventOuvert } from "@/lib/aventServeur";

export const metadata: Metadata = {
  title: "Jeux | Cycylive",
  description:
    "Les jeux gratuits de Cycylive : Cycy Runner, Astro Dodge, Star Catcher, CycyWord (le mot du jour), réflexes Valorant, rythme cosmique, constellations, memory et quiz avec leurs records, plus les récompenses du jour pour le Discord : ticket à gratter, compagnon, Cosmo-Capsules (figurines à collectionner), Grappin cosmique et 3 coffres scellés.",
  alternates: { canonical: "/jeux" },
  openGraph: { title: "Les jeux de Cycylive", description: "Neuf jeux à records et cinq récompenses du jour pour le Discord.", url: "/jeux" },
};

export const revalidate = 60;

export default async function JeuxPage() {
  const [records, avent] = await Promise.all([lireRecords().catch(() => ({})), aventOuvert()]);
  return (
    <>
      <RedirectionAncre />
      <VitrineJeux records={records} avent={avent} />
    </>
  );
}

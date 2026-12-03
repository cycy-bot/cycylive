import type { Metadata } from "next";
import PecheEtoiles from "@/components/peche/PecheEtoiles";

// La Pêche aux étoiles : page cachée (ni dans le menu, ni dans la liste des jeux, ni dans le plan du site)
// tant que Cycy ne l'a pas publiée. CycyBot ne laisse jouer qu'elle en attendant.
export const metadata: Metadata = {
  title: "La Pêche aux étoiles | Jeux Cycylive",
  description: "Pêche des créatures célestes, prends-en soin dans ton Nébularium et fais-les évoluer.",
  robots: { index: false, follow: false },
};

export default function PechePage() {
  return <PecheEtoiles />;
}

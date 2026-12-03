// Pêche aux étoiles : échanges avec CycyBot (la partie est gardée sur le compte Discord du joueur).
import { sessionDiscord } from "@/components/arcade/compteDiscord";

const BOT = process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr";

export type Rarete = "commune" | "rare" | "epique" | "legendaire";
export type Creature = {
  id: number; e: string; s: number; nom: string; rarete: Rarete; n: number; bon: number; res: number; prod: number; parCalin: number; cout: number;
};
export type Placement = { cle: string; x: number; y: number; f: number };
export type Mission = { cle: string; texte: string; but: number; gain: number; icone: string; n: number; faite: boolean };
export type Prise = { type: "creature" | "tresor"; e: string | null; rarete: Rarete | null; tresor: string | null; essais: number; zone: number; vitesse: number };
export type Catalogue = {
  especes: Record<string, { rarete: Rarete; noms: string[] }>;
  raretes: Record<string, string>;
  autel: { nom: string; prix: number; texte: string };
  cannes: Record<string, { nom: string; prix: number; zone: number; chance: number; texte: string }>;
  appats: Record<string, { nom: string; prix: number; texte: string }>;
  objets: Record<string, { nom: string; prix: number; texte: string }>;
  decos: Record<string, { nom: string; prix: number; bonus?: string; special?: boolean }>;
  themes: Record<string, { nom: string; prix: number; saison?: string; edition?: string }>;
  cadeau: { label: string };
  maxCreatures: number; lancersJour: number; niveauMax: number; calins: { max: number; recharge: number };
};
export type Etat = {
  poussiere: number; objets: Record<string, number>; cannes: string[]; canne: string;
  creatures: Creature[]; maxCreatures: number; calins: { n: number; max: number; recharge: number; prochain: number }; decos: { possedees: string[]; placees: Placement[] };
  themes: string[]; theme: string; vus: Record<string, number>;
  lancers: { faits: number; max: number }; missions: Mission[]; discord: { pris: boolean; label: string };
  prise: Prise | null; stats: { prises: number; fusions: number }; nouveau: boolean;
  autel: boolean; tuto: { etape: string; fini: boolean; dons: string[] }; testeur: boolean;
  nom: string; niveau: { n: number; xp: number; besoin: number; capacite: number }; nouveauxNiveaux?: number[];
  histoire: { i: number; total: number; fini?: boolean; titre?: string; texte?: string; objectif?: string; n?: number; but?: number; pret?: boolean; gain?: { poussiere?: number; objets?: Record<string, number> } };
  saisons: Record<string, { dispo: boolean; quand: string }>;
  catalogue?: Catalogue;
  resultat?: Record<string, unknown> & { niveaux?: number[]; gain?: number; given?: string[] };
  missionsFinies?: { cle: string; texte: string; gain: number }[];
};

export class ConnexionRequise extends Error {}

export async function appel(action: string, corps: Record<string, unknown> = {}): Promise<Etat> {
  let r: Response;
  try {
    r = await fetch(`${BOT}/api/peche`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session: sessionDiscord(), action, ...corps }), signal: AbortSignal.timeout(12000) });
  } catch {
    throw new Error("CycyBot ne répond pas pour le moment. Réessaie dans un instant.");
  }
  const d = await r.json().catch(() => ({}));
  if (d.connexion) throw new ConnexionRequise(d.error || "Connexion requise.");
  if (!r.ok || !d.ok) throw new Error(d.error || "Une erreur est survenue.");
  return d as Etat;
}

export const NOMS_RARETE: Record<string, string> = { commune: "Commune", rare: "Rare", epique: "Épique", legendaire: "Légendaire" };
export const COULEUR_RARETE: Record<string, string> = { commune: "#c9b8ff", rare: "#7fd8ff", epique: "#f0a6ff", legendaire: "#ffd36b" };
export const ICONE_OBJET: Record<string, string> = {
  biscuit: "/peche/objets/biscuit-etoile.webp", festin: "/peche/objets/gateau-planete.webp", elixir: "/peche/objets/potion-galaxie.webp",
  ticket: "/peche/objets/ticket-peche.webp", appat_rare: "/peche/scene/appat-bonbon-planete.webp", appat_legendaire: "/peche/scene/appat-eclat-comete.webp",
  appat_commun: "/peche/scene/appat-biscuit.webp",
};
export const ICONE_CANNE: Record<string, string> = { lune: "/peche/scene/canne-1.webp", cristal: "/peche/scene/canne-2.webp", comete: "/peche/scene/canne-3.webp" };
export const POUSSIERE = "/peche/objets/etoile-poussiere.webp";

/** Petits événements du jeu, écoutés par le tutoriel (créature choisie, soin donné, fusion terminée…). */
export function signaler(type: string, detail: Record<string, unknown> = {}) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("pe-evenement", { detail: { type, ...detail } }));
}

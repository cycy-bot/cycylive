// Pêche aux étoiles : échanges avec CycyBot (la partie est gardée sur le compte Discord du joueur).
import { sessionDiscord } from "@/components/arcade/compteDiscord";

const BOT = process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr";

export type Rarete = "commune" | "rare" | "epique" | "legendaire";
export type Creature = {
  id: number; e: string; s: number; nom: string; espece?: string; perso?: boolean; rarete: Rarete; n: number; bon: number; res: number; prod: number; parCalin: number; cout: number; parCalinSuivant?: number | null; parCalinEvol?: number | null;
  nmax?: number; amour?: { pts: number; besoin: number; prochainStade: number } | null;
};
export type Placement = { cle: string; x: number; y: number; f: number; r?: number };
export type Mission = { cle: string; texte: string; but: number; gain: number; icone: string; n: number; faite: boolean };
export type Prise = { type: "creature" | "tresor"; e: string | null; rarete: Rarete | null; tresor: string | null; essais: number; zone: number; vitesse: number; sure?: boolean };
export type Catalogue = {
  especes: Record<string, { rarete: Rarete; noms: string[]; element?: string; elements?: string[]; hybride?: boolean; special?: boolean; amour?: boolean }>;
  couveeMin?: Record<string, number>;
  elements?: Record<string, string>;
  raretes: Record<string, string>;
  autel: { nom: string; prix: number; texte: string };
  cannes: Record<string, { nom: string; prix: number; zone: number; chance: number; texte: string }>;
  appats: Record<string, { nom: string; prix: number; texte: string }>;
  objets: Record<string, { nom: string; prix: number; texte: string }>;
  decos: Record<string, { nom: string; prix: number; bonus?: string; special?: boolean; givre?: number; hiver?: boolean }>;
  themes: Record<string, { nom: string; prix: number; saison?: string; edition?: string; evenement?: string }>;
  machines?: Record<string, { nom: string; niv: number; prix: number; max: number; texte: string }>;
  boosts?: Record<string, { duree: number; recharge: number; texte: string }>;
  decosAir?: string[];
  cadeau: { label: string };
  maxCreatures: number; lancersJour: number; niveauMax: number;
};
export type Etat = {
  poussiere: number; objets: Record<string, number>; cannes: string[]; canne: string;
  creatures: Creature[]; maxCreatures: number;
  coeur: { parTap: number; mult: number; parTapSuivant?: number; multSuivant?: number; capaciteSuivante?: number };
  coffre: { dans: number };
  noel?: Noel | null;
  union?: { a: number; b: number; e: string; dans: number } | null;
  couvee?: { id: number; e: string; rarete: Rarete; dans: number }[];
  oeufsAttente?: number;
  couveuse?: { places: number; max: number; prix: number; niv: number };
  fusionNiv?: number; collections?: string[];
  recompCollection?: Record<string, { poussiere: number; objets: string[] }>;
  boosts?: Record<string, { fin: number; pret: number }>;
  auto?: { parSec: number; absenceMax: number; machines: Record<string, { n: number; max: number; niv: number; bloque: boolean; prix: number }> };
  prix: {
    objets: Record<string, number>; autel: number;
    tickets?: { achetes: number; max: number; couts: (number | null)[] };
    cannes: Record<string, { prix: number; niv: number; bloque: boolean }>;
    decos: Record<string, { prix: number; niv: number; bloque: boolean; givre?: number }>;
    themes: Record<string, { prix: number; niv: number; bloque: boolean }>;
  }; decos: { possedees: string[]; placees: Placement[] };
  themes: string[]; theme: string; vus: Record<string, number>;
  lancers: { faits: number; max: number }; missions: Mission[]; discord: { pris: boolean; label: string };
  prise: Prise | null; stats: { prises: number; fusions: number }; nouveau: boolean;
  autel: boolean; tuto: { etape: string; fini: boolean; dons: string[] }; testeur: boolean;
  nom: string; niveau: { n: number; xp: number; besoin: number; capacite: number }; nouveauxNiveaux?: number[]; recompNiveaux?: { n: number; poussiere: number; objets: Record<string, number>; mult: number }[];
  objectifs?: Objectif[] | null;
  histoire: { i: number; total: number; fini?: boolean; titre?: string; texte?: string; objectif?: string; n?: number; but?: number; pret?: boolean; gain?: { poussiere?: number; objets?: Record<string, number> } };
  saisons: Record<string, { dispo: boolean; quand: string }>;
  catalogue?: Catalogue;
  resultat?: Record<string, unknown> & { niveaux?: number[]; gain?: number; given?: string[] };
  missionsFinies?: { cle: string; texte: string; gain: number }[];
};

export type Objectif = { cle: string; secondaire?: boolean; icone: string; texte: string; n: number; but: number; palier: number; paliers: number; pret: boolean; fini: boolean; gain?: { poussiere: number; objets?: Record<string, number> } };
export type QueteNoel = { texte: string; but: number; fait: number; gain: { eclats?: number; poussiere?: number; objets?: Record<string, number> }; etat: "recue" | "courante" | "avenir"; forge: boolean };
export type Noel = {
  actif: boolean; fin: number; dans: number; eclats: number; gagnes: number; parties: number; restantes: number; parJour: number; duree: number;
  forge: boolean; forgeCout: number; givrou: boolean; q: number; quetes: QueteNoel[]; niveauGivrou: number;
  ouvert?: boolean; chapitres?: number; chapitre?: number; tutoFini?: boolean; pct?: number;
};

/** Numéro d'une espèce (N°1, N°2…) : espèces de base, puis hybrides, puis créatures spéciales. */
export function ordreEspeces(cat: Catalogue): string[] {
  const k = Object.keys(cat.especes);
  return [...k.filter((e) => !cat.especes[e].hybride && !cat.especes[e].special), ...k.filter((e) => cat.especes[e].hybride), ...k.filter((e) => cat.especes[e].special)];
}
export const numero = (cat: Catalogue, e: string) => ordreEspeces(cat).indexOf(e) + 1;
export const numeroTxt = (n: number) => `N°${String(n).padStart(2, "0")}`;

export class ConnexionRequise extends Error {}

/** Lien d'invitation de testeur (?invite=…) : gardé en mémoire, car la connexion Discord fait quitter la page. */
function invitation(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const u = new URLSearchParams(window.location.search).get("invite");
    if (u) localStorage.setItem("pe-invite", u);
    return localStorage.getItem("pe-invite") || undefined;
  } catch { return undefined; }
}

export async function appel(action: string, corps: Record<string, unknown> = {}): Promise<Etat> {
  let r: Response;
  try {
    r = await fetch(`${BOT}/api/peche`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session: sessionDiscord(), action, invite: invitation(), ...corps }), signal: AbortSignal.timeout(12000) });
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
  ticket: "/peche/objets/ticket-peche.webp", appat_rare: "/peche/scene/appat-bonbon-planete.webp", appat_legendaire: "/peche/scene/appat-eclat-comete.webp", appat_givre: "/peche/noel/appat-givre.webp",
  appat_commun: "/peche/scene/appat-biscuit.webp",
};
export const ICONE_CANNE: Record<string, string> = { lune: "/peche/scene/canne-1.webp", cristal: "/peche/scene/canne-2.webp", comete: "/peche/scene/canne-3.webp" };
export const POUSSIERE = "/peche/objets/etoile-poussiere.webp";

/** Petits événements du jeu, écoutés par le tutoriel (créature choisie, soin donné, fusion terminée…). */
export function signaler(type: string, detail: Record<string, unknown> = {}) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("pe-evenement", { detail: { type, ...detail } }));
}

// Grands nombres façon jeu mobile : 999 · 1,2 k · 34 M · 5,6 Md · 7,8 T · puis aa, ab, ac…
const SUFFIXES = ["", "k", "M", "Md", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
export function nombre(x: number): string {
  if (!isFinite(x)) return "∞";
  const n = Math.floor(Math.max(0, x));
  if (n < 1000) return String(n);
  const e = Math.floor(Math.log10(n) / 3);
  let suffixe = SUFFIXES[e];
  if (!suffixe) { const k = e - SUFFIXES.length; suffixe = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + (k % 26)); }
  const v = n / Math.pow(1000, e);
  const txt = v >= 100 ? Math.floor(v).toString() : v >= 10 ? (Math.floor(v * 10) / 10).toString() : (Math.floor(v * 100) / 100).toString();
  return `${txt.replace(".", ",")} ${suffixe}`;
}
/** Petit gain (un câlin) : garde une décimale tant que c'est petit. */
export function petit(x: number): string {
  if (x < 10) return (Math.round(x * 10) / 10).toString().replace(".", ",");
  return nombre(x);
}

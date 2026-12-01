// Calendrier de l'Avent ouvert ? (côté serveur : pages /jeux et accueil, mises en cache quelques minutes)
const BOT = (process.env.NEXT_PUBLIC_CYCYBOT_URL || "https://bot.cycylive.fr").replace(/\/+$/, "");

/** Côté serveur (pages /jeux et accueil, mises en cache quelques minutes). */
export async function aventOuvert(): Promise<boolean> {
  try {
    const r = await fetch(BOT + "/api/avent/statut", { next: { revalidate: 120 }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return false;
    const d = await r.json();
    return Boolean(d?.ouvert);
  } catch {
    return false;
  }
}


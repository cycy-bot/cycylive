"use client";

// ============================================================
// LA PÊCHE AUX ÉTOILES — le jeu (cycylive.fr/jeux/peche)
// ============================================================
// Un cadre de jeu qui tient toujours à l'écran (comme un jeu mobile) :
//  • en haut, la barre du joueur : Poussière d'étoile, câlins, missions, menu ;
//  • au centre, la scène (pêche ou Nébularium) ou un panneau (boutique…) ;
//  • en bas, le dock : Pêche, Collection (et la fusion), Nébularium (la maison), Boutique, Missions.
// La partie est gardée par CycyBot sur le compte Discord du joueur.

import { useCallback, useEffect, useRef, useState } from "react";
import { BotInjoignable, BoutonDiscord, useCompteDiscord } from "@/components/arcade/compteDiscord";
import { appel, ConnexionRequise, COULEUR_RARETE, NOMS_RARETE, ICONE_CANNE, ICONE_OBJET, nombre, petit, POUSSIERE, signaler, type Catalogue, type Etat } from "./api";
import ScenePeche from "./ScenePeche";
import Nebularium from "./Nebularium";
import { Boutique, BoutonMissions, Collection, Missions } from "./Onglets";
import Gestion from "./Gestion";
import { precharger, srcCreature, srcDeco } from "./moteur";
import Tutoriel from "./Tutoriel";
import Fusion from "./Fusion";
import { BoutonNoel } from "./Noel";
import { BoutonSon, Icone, IconeJeu } from "./Ornements";
import { musique } from "./musique";

type Vue = "peche" | "nebularium" | "fusion" | "union" | "boutique" | "missions" | "collection" | "gestion";
// le Nébularium (la maison) a son grand bouton à part, en tête du menu
const DOCK: { cle: Vue | "amenager"; nom: string }[] = [
  { cle: "peche", nom: "Pêche" },
  { cle: "collection", nom: "Collection" },
  { cle: "boutique", nom: "Boutique" },
  { cle: "amenager", nom: "Aménager" },
];
// la fusion se trouve dans la Collection (et en touchant l'autel posé dans le Nébularium)
const PANNEAUX: Partial<Record<Vue, string>> = { gestion: "Mon Nébularium", fusion: "Évolution", union: "Collection", boutique: "Boutique", missions: "Missions", collection: "Collection" };
type Toast = { id: number; texte: string; type: "erreur" | "ok" };

export type Jeu = {
  etat: Etat; cat: Catalogue; majEtat: (e: Etat) => void; toast: (m: string, type?: "erreur" | "ok") => void; aller: (o: string) => void;
  /** Un câlin sur une créature : renvoie la Poussière gagnée. */
  taper: (id: number) => number;
  /** Un tap sur le Cœur du Nébularium : renvoie la Poussière gagnée. */
  taperCoeur: () => number;
};

export default function PecheEtoiles() {
  const compte = useCompteDiscord();
  const [etat, setEtat] = useState<Etat | null>(null);
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [vue, setVue] = useState<Vue>("nebularium");
  const [scene, setScene] = useState<"peche" | "nebularium">("nebularium");
  const [erreur, setErreur] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tuto, setTuto] = useState<{ actif: boolean; n: number; revoir?: boolean }>({ actif: false, n: 0 });
  const [menu, setMenu] = useState(false);
  const [, tic] = useState(0);
  const cadre = useRef<HTMLDivElement>(null);
  const n = useRef(0);

  // câlins tapés pas encore confirmés par CycyBot (envoyés par paquets)
  const attente = useRef<Record<number, number>>({});
  const [enCours, setEnCours] = useState({ taps: 0, gain: 0, xp: 0 });
  const coeurs = useRef(0);
  const envoi = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((texte: string, type: "erreur" | "ok" = "ok") => {
    const id = ++n.current;
    setToasts((t) => [...t.slice(-2), { id, texte, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === "erreur" ? 4200 : 3400);
  }, []);

  const majEtat = useCallback((e: Etat) => {
    if (e.catalogue) setCat(e.catalogue);
    setEtat(e);
    for (const m of e.missionsFinies || []) { toast(`Mission accomplie : ${m.texte} · +${m.gain} ✦`, "ok"); musique.tinte(); }
    // niveau gagné : une jolie fenêtre au centre (pendant le tutoriel, un simple message pour ne pas le gêner)
    const rec = e.recompNiveaux || [];
    if (rec.length && e.tuto.fini) { setNiveauGagne(rec); musique.eclosion(); }
    else for (const n of e.nouveauxNiveaux || []) { toast(`Ton Nébularium passe au niveau ${n} ! +2 places pour tes créatures`, "ok"); musique.tinte(); }
  }, [toast]);
  const [niveauGagne, setNiveauGagne] = useState<NonNullable<Etat["recompNiveaux"]> | null>(null);
  // éclosion d'un œuf : une fenêtre qui présente la créature (et dit si elle est nouvelle)
  const [eclosion, setEclosion] = useState<{ e: string; nom: string; rarete: string; nouvelle: boolean } | null>(null);
  useEffect(() => {
    const f = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d?.type === "eclosion") setEclosion({ e: String(d.e), nom: String(d.nom), rarete: String(d.rarete || "commune"), nouvelle: !!d.nouvelle }); };
    window.addEventListener("pe-evenement", f);
    return () => window.removeEventListener("pe-evenement", f);
  }, []);

  // fin d'une union : on redemande l'état pour voir l'œuf apparaître dans la couveuse
  const finUnion = etat?.union?.dans;
  useEffect(() => {
    if (finUnion === undefined) return;
    const k = setTimeout(async () => {
      try {
        const n = await appel("etat");
        majEtat(n);
        if (!n.union) { toast("L'union est terminée : un œuf a rejoint la couveuse !", "ok"); musique.scintillement(); }
      } catch { /* on réessaiera au prochain échange */ }
    }, finUnion * 1000 + 800);
    return () => clearTimeout(k);
  }, [finUnion, majEtat, toast]);

  const charger = useCallback(async () => {
    setErreur("");
    try {
      const e = await appel("etat");
      majEtat(e);
      if (!e.tuto.fini) setTuto((t) => ({ actif: true, n: t.n + 1, revoir: false }));
      else if (e.prise || e.nouveau) { setVue("peche"); setScene("peche"); }
    } catch (e) {
      if (e instanceof ConnexionRequise) compte.oublier();
      else setErreur((e as Error).message);
    }
  }, [majEtat, compte]);

  useEffect(() => {
    if (compte.joueur) charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compte.joueur?.uid]);

  useEffect(() => {
    precharger(["/peche/fonds/peche.webp", "/peche/scene/barque.webp", "/peche/themes/nebuleuse.webp"]);
    const i = setInterval(() => tic((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, []);

  // Le cadre du jeu se cale sous le menu du site et s'arrête juste au bas de l'écran visible
  // (mesuré en direct : sur tablette, la barre du navigateur change la hauteur utile)
  const pretAffiche = !!etat;
  useEffect(() => {
    if (!pretAffiche || !cadre.current) return;
    const el = cadre.current;
    const r0 = el.getBoundingClientRect();
    if (Math.abs(r0.top - 86) > 4) window.scrollTo({ top: window.scrollY + r0.top - 86 });
    const ajuster = () => {
      const vh = window.visualViewport?.height || window.innerHeight;
      const barre = window.innerWidth < 768 ? 68 : 0; // barre Twitch / Discord du site en bas sur téléphone
      const top = Math.max(0, el.getBoundingClientRect().top);
      el.style.height = `${Math.max(420, Math.floor(vh - top - barre - 10))}px`;
    };
    ajuster();
    const t = setTimeout(ajuster, 400);
    window.addEventListener("resize", ajuster);
    window.visualViewport?.addEventListener("resize", ajuster);
    return () => { clearTimeout(t); window.removeEventListener("resize", ajuster); window.visualViewport?.removeEventListener("resize", ajuster); };
  }, [pretAffiche]);

  const [focus, setFocus] = useState("");
  // fenêtres ouvertes les unes depuis les autres : la flèche retour remonte ce fil
  const fil = useRef<Vue[]>([]);
  const vueRef = useRef(vue);
  vueRef.current = vue;
  const aller = useCallback((o: string) => {
    // « boutique:ticket » : ouvre la boutique sur l'objet à acheter, mis en lumière
    const [cle, objet] = o.split(":");
    setFocus(objet || "");
    const v = cle as Vue;
    if (PANNEAUX[v]) { if (vueRef.current !== v) fil.current.push(vueRef.current); }
    else fil.current = [];
    setVue(v);
    setMenu(false);
    if (v === "peche" || v === "nebularium") setScene(v);
  }, []);

  // Câlins et Cœur : on tape autant qu'on veut, les taps partent par petits paquets vers CycyBot
  const envoyer = useCallback(async () => {
    envoi.current = null;
    const taps = attente.current, coeur = coeurs.current;
    attente.current = {}; coeurs.current = 0;
    const nb = Object.values(taps).reduce((t, x) => t + x, 0) + coeur;
    if (!nb) return;
    try {
      const e = await appel("taper", { taps, coeur });
      majEtat(e);
      // Givrou grandit avec les câlins
      const amour = e.resultat?.amour as { id: number; n: number; s: number }[] | null | undefined;
      if (amour?.length) {
        const d = amour[amour.length - 1];
        const c = e.creatures.find((x) => x.id === d.id);
        musique.tinte();
        toast(d.n === 25 || d.n === 50 ? `${c?.nom || "Givrou"} a grandi ! Niveau ${d.n}` : `${c?.nom || "Givrou"} se sent aimée : niveau ${d.n}`, "ok");
      }
    } catch (err) {
      toast((err as Error).message, "erreur");
    }
    setEnCours((c) => ({ taps: Math.max(0, c.taps - nb), gain: 0, xp: 0 }));
  }, [majEtat, toast]);
  const planifier = useCallback(() => { if (!envoi.current) envoi.current = setTimeout(envoyer, 1200); }, [envoyer]);

  const taper = useCallback((id: number) => {
    const c = etat?.creatures.find((x) => x.id === id);
    if (!c) return 0;
    attente.current[id] = (attente.current[id] || 0) + 1;
    setEnCours((e) => ({ ...e, taps: e.taps + 1, gain: e.gain + c.parCalin }));
    planifier();
    return c.parCalin;
  }, [etat, planifier]);

  const taperCoeur = useCallback(() => {
    if (!etat) return 0;
    coeurs.current++;
    const g = etat.coeur.parTap;
    setEnCours((e) => ({ ...e, taps: e.taps + 1, gain: e.gain + g, xp: e.xp + 1 }));
    planifier();
    return g;
  }, [etat, planifier]);

  const recommencer = async () => {
    setMenu(false);
    try {
      const e = await appel("recommencer");
      majEtat(e);
      aller("peche");
      setTuto((t) => ({ actif: true, n: t.n + 1, revoir: false }));
    } catch (err) { toast((err as Error).message, "erreur"); }
  };
  const finTuto = useCallback(() => setTuto((t) => ({ ...t, actif: false })), []);

  const jeu: Jeu | null = etat && cat ? { etat, cat, majEtat, toast, aller, taper, taperCoeur } : null;
  const [renommer, setRenommer] = useState(false);
  const [inviter, setInviter] = useState(false);
  const [amenager, setAmenager] = useState(false);
  // Collection : ce que le joueur a déjà vu (gardé dans le navigateur) ; tout ce qui est plus récent est « nouveau »
  const [connus, setConnus] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!etat || connus) return;
    try { const v = localStorage.getItem("pe-vus-collection"); setConnus(v ? JSON.parse(v) : { ...etat.vus }); if (!v) localStorage.setItem("pe-vus-collection", JSON.stringify(etat.vus)); } catch { setConnus({ ...etat.vus }); }
  }, [etat, connus]);
  const nouveau: Record<string, number> = {};
  if (etat && connus) for (const [e, n] of Object.entries(etat.vus)) if (n > (connus[e] || 0)) nouveau[e] = connus[e] || 0;
  const nouveautes = Object.keys(nouveau);
  // Boutique : ce qui vient d'être débloqué depuis la dernière visite (pastille + rayon « Nouveau »)
  const dispoBoutique = etat ? [
    ...Object.entries(etat.prix.decos).filter(([, p]) => !p.bloque).map(([k]) => `deco:${k}`),
    ...Object.entries(etat.prix.cannes).filter(([, p]) => !p.bloque).map(([k]) => `canne:${k}`),
    ...Object.entries(etat.prix.themes).filter(([k, p]) => !p.bloque && !cat?.themes[k]?.evenement && (!etat.saisons[k] || etat.saisons[k].dispo)).map(([k]) => `theme:${k}`),
    ...Object.entries(etat.auto?.machines || {}).filter(([, m]) => !m.bloque).map(([k]) => `machine:${k}`),
  ] : [];
  const [vusBoutique, setVusBoutique] = useState<string[] | null>(null);
  useEffect(() => {
    if (!etat || vusBoutique) return;
    try { const v = localStorage.getItem("pe-boutique-vus"); const l = v ? JSON.parse(v) : dispoBoutique; setVusBoutique(l); if (!v) localStorage.setItem("pe-boutique-vus", JSON.stringify(l)); } catch { setVusBoutique(dispoBoutique); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat, vusBoutique]);
  const nouveauxBoutique = vusBoutique && etat?.tuto.fini ? dispoBoutique.filter((k) => !vusBoutique.includes(k)) : [];
  const dansBoutique = vue === "boutique";
  const etaitBoutique = useRef(false);
  useEffect(() => {
    if (etaitBoutique.current && !dansBoutique && etat) {
      setVusBoutique(dispoBoutique);
      try { localStorage.setItem("pe-boutique-vus", JSON.stringify(dispoBoutique)); } catch { /* rien */ }
    }
    etaitBoutique.current = dansBoutique;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dansBoutique, etat]);
  // en refermant la collection, les nouveautés deviennent connues : pastilles et mise en avant disparaissent
  const dansCollection = vue === "collection";
  const etaitCollection = useRef(false);
  useEffect(() => {
    if (etaitCollection.current && !dansCollection && etat) {
      setConnus({ ...etat.vus });
      try { localStorage.setItem("pe-vus-collection", JSON.stringify(etat.vus)); } catch { /* rien */ }
    }
    etaitCollection.current = dansCollection;
  }, [dansCollection, etat]);
  useEffect(() => {
    const f = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d?.type === "amenager-etat") { setAmenager(!!d.ouvert); if (!d.ouvert) { try { setNav(localStorage.getItem("pe-nav2") !== "0"); } catch { setNav(true); } } } };
    window.addEventListener("pe-evenement", f);
    return () => window.removeEventListener("pe-evenement", f);
  }, []);
  // bandeau de navigation : déplié par défaut (et toujours pendant le tutoriel), on peut le replier
  const [nav, setNav] = useState(true);
  // déplié par défaut partout (on voit tout de suite Pêche, Boutique…) ; s'il le replie, on s'en souvient
  useEffect(() => { try { if (localStorage.getItem("pe-nav2") === "0") setNav(false); } catch { /* rien */ } }, []);
  const replierNav = (v: boolean) => { setNav(v); try { localStorage.setItem("pe-nav2", v ? "1" : "0"); } catch { /* rien */ } };
  useEffect(() => {
    const f = (ev: Event) => { if ((ev as CustomEvent).detail?.type === "renommer") setRenommer(true); };
    window.addEventListener("pe-evenement", f);
    return () => window.removeEventListener("pe-evenement", f);
  }, []);
  // machines : la Poussière monte toute seule entre deux échanges avec CycyBot
  const parSec = etat?.auto?.parSec || 0;
  const recuA = useRef(Date.now());
  useEffect(() => { recuA.current = Date.now(); }, [etat]);
  const [, setTic] = useState(0);
  useEffect(() => {
    if (!parSec) return;
    const i = setInterval(() => setTic((x) => x + 1), parSec >= 4 ? 250 : 1000);
    return () => clearInterval(i);
  }, [parSec]);
  const auto = parSec * Math.min(4 * 3600, (Date.now() - recuA.current) / 1000);
  const poussiere = etat ? Math.floor(etat.poussiere + enCours.gain + auto) : 0;
  const retour = () => {
    const p = fil.current.pop();
    if (p && PANNEAUX[p]) { setFocus(""); setVue(p); } else { fil.current = []; aller(p || scene); }
  };
  const fermerPanneau = () => { fil.current = []; aller("nebularium"); };
  const panneau = PANNEAUX[vue];
  // raccourcis du bandeau du bas : chaque catégorie de « Mon Nébularium », avec son chiffre clé
  const pouvoirsPrets = jeu ? Object.values(jeu.etat.boosts || {}).filter((b) => b.fin <= 0 && b.pret <= 0).length : 0;
  const raccourcis = jeu ? [
    { cle: "neb", nom: "Nébularium", icone: "/peche/objets/coeur-nebularium.webp", valeur: `♥ +${petit(jeu.etat.coeur.parTap)}`, alerte: false },
    { cle: "creatures", nom: "Créatures", icone: "/peche/icones/collection.webp", valeur: `✦ +${petit(Math.max(0, ...jeu.etat.creatures.map((c) => c.parCalin)))}`, alerte: jeu.etat.creatures.some((c) => !c.amour && c.cout > 0 && c.n < jeu.cat.niveauMax && c.cout <= poussiere) }, // une créature peut monter d'un niveau
    { cle: "machines", nom: "Machines", icone: "/peche/objets/pulsar.webp", valeur: parSec ? `+${petit(parSec)}/s` : "—", alerte: Object.values(jeu.etat.auto?.machines || {}).some((m) => !m.bloque && m.n < m.max && m.prix <= poussiere) },
    { cle: "pouvoirs", nom: "Pouvoirs", icone: "/peche/decos/boite-musique.webp", valeur: pouvoirsPrets ? `${pouvoirsPrets} prêt${pouvoirsPrets > 1 ? "s" : ""}` : "—", alerte: pouvoirsPrets > 0 },
  ] : [];
  const navOuverte = nav || !!(jeu && !jeu.etat.tuto.fini) || !!(tuto.actif && tuto.revoir);
  // quelque chose peut être amélioré tout de suite ? (petit point sur le bouton)
  const ameliorable = !!jeu && (jeu.etat.creatures.some((c) => c.n < jeu.cat.niveauMax && c.cout <= poussiere)
    || Object.values(jeu.etat.auto?.machines || {}).some((m) => !m.bloque && m.n < m.max && m.prix <= poussiere));

  return (
    <section className="pe-jeu relative" aria-label="La Pêche aux étoiles">
      <h1 className="sr-only">La Pêche aux étoiles</h1>
      {!compte.pret ? (
        <div className="h-40" aria-hidden />
      ) : compte.injoignable ? (
        <BotInjoignable reessayer={compte.reessayer} />
      ) : !compte.joueur ? (
        <Accueil>
          <BoutonDiscord texte="Ta partie (créatures, décorations, Poussière d'étoile) est gardée sur ton compte Discord : tu la retrouves sur tous tes appareils." erreur={compte.erreur} />
        </Accueil>
      ) : erreur ? (
        <Accueil>
          <p className="mb-3 text-ink-soft">{erreur}</p>
          <button type="button" onClick={charger} className="rounded-full bg-violet px-6 py-2.5 font-semibold text-ink hover:bg-violet-light">Réessayer</button>
        </Accueil>
      ) : !jeu ? (
        <div className="pe-cadre flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/peche/scene/hamecon.webp" alt="Chargement…" className="pe-flotte h-16 w-16" />
        </div>
      ) : (
        <div ref={cadre} onPointerDown={() => musique.demarrer()} className="pe-cadre relative mx-auto flex max-w-[1500px] flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[radial-gradient(ellipse_at_top,#2b1660_0%,#140b2c_55%,#0b0718_100%)] shadow-glow">
          {/* ── Barre du joueur ── */}
          <header className="relative z-20 flex h-14 shrink-0 items-center gap-2 px-3 sm:gap-3 sm:px-4">
            <Compteur icone={POUSSIERE} valeur={nombre(poussiere)} titre="Poussière d'étoile" couleur="#ffe7a3" parSec={parSec} />
            <p className="pe-titre-jeu pointer-events-none hidden shrink-0 pl-1 text-[1.3rem] leading-none lg:block">La Pêche aux étoiles</p>
            <div data-tuto="hud-niveau" className="pe-verre flex h-10 min-w-0 items-center gap-1 rounded-full pl-1 pr-1 md:pr-2">
              {/* l'anneau (niveau + XP) ouvre « Mon Nébularium » ; le nom se renomme */}
              <button type="button" onClick={() => aller("gestion")} className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#3b1a6e] transition hover:scale-105" style={{ background: `conic-gradient(#ffd36b ${Math.min(1, (jeu.etat.niveau.xp + enCours.xp) / jeu.etat.niveau.besoin) * 360}deg, rgba(255,255,255,.15) 0)` }} aria-label={`Niveau ${jeu.etat.niveau.n} : voir mon Nébularium`} title="Niveau, XP et améliorations">
                <span className="flex h-[25px] w-[25px] items-center justify-center rounded-full bg-[#ffe7a3]">{jeu.etat.niveau.n}</span>
              </button>
              <button type="button" onClick={() => setRenommer(true)} className="hidden min-w-0 items-center gap-1.5 rounded-full px-1.5 text-left leading-tight hover:bg-white/5 md:flex" title="Renommer ton Nébularium">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink" style={{ fontFamily: "var(--font-peche), Georgia, serif", fontStyle: "italic" }}>{jeu.etat.nom}</span>
                  <span className="block text-[10px] tabular-nums text-ink-soft/70">{nombre(jeu.etat.niveau.xp + enCours.xp)} / {nombre(jeu.etat.niveau.besoin)} XP</span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/peche/icones/crayon2.webp" alt="" className="h-4 w-4 shrink-0 opacity-90" />
              </button>
            </div>
            <span className="flex-1" />
            <BoutonMissions {...jeu} actif={vue === "missions"} />
            {jeu.etat.noel?.actif && jeu.etat.tuto.fini && <BoutonNoel {...jeu} />}
            <BoutonSon />
            <div className="relative">
              <button type="button" onClick={() => setMenu((m) => !m)} className={`pe-rond ${menu ? "pe-rond-on" : ""}`} aria-label="Réglages" aria-expanded={menu}><IconeJeu nom="reglages" className="h-6 w-6" /></button>
              {menu && (
                <div className="pe-pop absolute right-0 top-12 z-30 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#1a0f38]/95 p-1.5 text-sm shadow-2xl backdrop-blur">
                  <p className="px-3 py-2 text-xs text-ink-soft/70">Connecté·e : <strong className="text-ink">{compte.joueur.name}</strong></p>
                  <button type="button" className="pe-menu" onClick={() => { setMenu(false); setRenommer(true); }}>Renommer mon Nébularium</button>
                  <button type="button" className="pe-menu" onClick={() => { setMenu(false); setTuto((t) => ({ actif: true, n: t.n + 1, revoir: true })); }}>Revoir l&apos;introduction et le tutoriel</button>
                  {jeu.etat.testeur && <button type="button" className="pe-menu" onClick={recommencer}>Recommencer ma partie (test)</button>}
                  {jeu.etat.testeur && <button type="button" className="pe-menu" onClick={() => { setMenu(false); setInviter(true); }}>Inviter des testeurs</button>}
                  {jeu.etat.testeur && <button type="button" className="pe-menu" onClick={async () => { setMenu(false); try { majEtat(await appel("coffre-test")); aller("nebularium"); toast("Un coffre vient d'apparaître dans ton Nébularium !", "ok"); } catch (err) { toast((err as Error).message, "erreur"); } }}>Faire apparaître un coffre (test)</button>}
                  <button type="button" className="pe-menu text-ink-soft" onClick={() => { setMenu(false); compte.deconnecter(); }}>Changer de compte</button>
                </div>
              )}
            </div>
          </header>

          {/* ── Scène ou panneau ── */}
          <div className="relative min-h-0 flex-1 px-2 sm:px-3" onPointerDown={() => { if (menu) setMenu(false); }}>
            <div className="h-full">
              {scene === "peche" ? <ScenePeche {...jeu} /> : <Nebularium {...jeu} actif={!panneau} />}
            </div>
            {/* ── Navigation : petit bandeau vertical repliable, en haut à droite ── */}
            <nav onPointerDown={(e) => e.stopPropagation()} className="absolute right-3 top-2 z-[6] flex flex-col items-center gap-1 rounded-[22px] border border-white/10 bg-[#0f0824]/80 p-1 shadow-xl backdrop-blur sm:right-5" aria-label="Navigation du jeu">
              {/* la maison : toujours visible, plus grande, avec un halo doré */}
              {(() => {
                const ici = vue === "nebularium" && !amenager;
                return (
                  <button type="button" data-tuto="dock-nebularium" onClick={() => { if (amenager) signaler("amenager", { quoi: "fin" }); aller("nebularium"); }} aria-current={ici ? "page" : undefined} className="pe-dock group relative flex w-14 flex-col items-center gap-0.5 rounded-[18px] pb-1 pt-1.5 text-[9px] font-bold leading-tight text-[#ffe7a3] sm:w-16 sm:text-[10px]" aria-label="Nébularium : revenir à la maison">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#5b3aa6,#24124f_70%)] ring-2 transition sm:h-12 sm:w-12 ${ici ? "ring-[#ffe7a3] shadow-[0_0_18px_rgba(255,211,107,.55)]" : "ring-[#ffe7a3]/45 shadow-[0_0_12px_rgba(255,211,107,.25)] group-hover:ring-[#ffe7a3]/80"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/peche/icones/nebularium.webp" alt="" className="h-8 w-8 object-contain sm:h-9 sm:w-9" />
                    </span>
                    Nébularium
                  </button>
                );
              })()}
              <span className="my-0.5 h-px w-9 bg-white/10" />
              {navOuverte && DOCK.map((d) => {
                const on = d.cle === "amenager" ? amenager : vue === d.cle && !amenager;
                // Pêche : de quoi pêcher (lancers du jour qui restent + tickets de pêche) ; rien du tout = pas de pastille
                const badge = d.cle === "peche" ? Math.max(0, jeu.etat.lancers.max - jeu.etat.lancers.faits) + (jeu.etat.objets.ticket || 0) : d.cle === "collection" ? nouveautes.length : d.cle === "boutique" ? nouveauxBoutique.length : 0;
                return (
                  <button key={d.cle} type="button" data-tuto={d.cle === "amenager" ? "outils" : `dock-${d.cle}`} onClick={() => { if (d.cle === "amenager") { setAmenager(true); aller("nebularium"); if (window.innerWidth < 640 && jeu.etat.tuto.fini) setNav(false); /* téléphone : le menu se replie pour laisser voir tout l'îlot */ setTimeout(() => signaler("amenager", { quoi: "decorer" }), 60); return; } if (amenager) signaler("amenager", { quoi: "fin" }); aller(d.cle); }} aria-current={on ? "page" : undefined} className={`pe-dock relative flex w-12 flex-col items-center rounded-2xl py-1 text-[9px] font-semibold leading-tight sm:w-14 sm:text-[10px] ${on ? "bg-white/10 text-ink" : "text-ink-soft/75 hover:bg-white/5 hover:text-ink"}`}>
                    <span className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/peche/icones/${d.cle}.webp`} alt="" className="h-7 w-7 object-contain sm:h-8 sm:w-8" />
                      {badge > 0 && <span className={`absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white ${d.cle === "peche" ? "bg-[#ff7ec0]" : "bg-[#f4a93b] shadow-[0_0_8px_#f4a93b]"}`} title={d.cle === "peche" ? "Lancers et tickets de pêche disponibles" : d.cle === "boutique" ? "Nouveaux articles débloqués" : "Nouveautés dans ta collection"}>{d.cle === "collection" ? "!" : badge}</span>}
                    </span>
                    {d.nom}
                    {on && <span className="absolute -left-1 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-[#ffe7a3] shadow-[0_0_8px_#ffe7a3]" />}
                  </button>
                );
              })}
              {/* replier / déplier : en bas du menu, là où il s'arrête */}
              <button type="button" onClick={() => replierNav(!nav)} className="flex h-6 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-white/10 hover:text-ink" aria-expanded={navOuverte} aria-label={navOuverte ? "Replier le menu" : "Déplier le menu"}>
                <svg viewBox="0 0 24 24" className={`h-5 w-5 transition ${navOuverte ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 15l6-6 6 6" /></svg>
              </button>
            </nav>

            {panneau && (
              <>
              {/* fenêtre posée par-dessus le Nébularium, qu'on devine derrière */}
              <div className="pe-voile absolute inset-0 z-10 bg-[#07031a]/60 backdrop-blur-[3px]" onClick={fermerPanneau} aria-hidden />
              <div className="pe-panneau absolute inset-x-2 inset-y-1 z-10 mx-auto flex max-w-5xl flex-col overflow-hidden rounded-[24px] border border-[#ffe7a3]/25 bg-[#140b2e]/[.97] shadow-[0_20px_60px_rgba(0,0,0,.55)] sm:inset-x-6 sm:inset-y-2" key={vue} role="dialog" aria-label={panneau}>
                <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-2.5 py-2 sm:gap-3 sm:px-3">
                  <button type="button" onClick={retour} className="pe-rond shrink-0 text-ink-soft hover:text-ink" aria-label="Retour">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
                  </button>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/peche/icones/${vue === "fusion" ? "fusion" : vue === "union" ? "collection" : vue === "gestion" ? "nebularium" : vue}.webp`} alt="" className="h-8 w-8 object-contain" />
                  <h2 className="flex-1 truncate font-display text-lg font-bold text-ink">{panneau}</h2>
                  <button type="button" onClick={fermerPanneau} className="pe-rond shrink-0 text-ink-soft hover:text-ink" aria-label="Fermer et revenir au Nébularium">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  {vue === "fusion" && <Fusion {...jeu} />}
                  {vue === "union" && <Collection {...jeu} debut="union" />}
                  {vue === "boutique" && <Boutique {...jeu} focus={focus} nouveaux={nouveauxBoutique} poussiere={poussiere} />}
                  {vue === "missions" && <Missions {...jeu} focus={focus} />}
                  {vue === "collection" && <Collection {...jeu} nouveau={nouveau} />}
                  {vue === "gestion" && <Gestion {...jeu} renommer={() => setRenommer(true)} section={focus} choisir={(k) => setFocus(k)} />}
                </div>
              </div>
              </>
            )}
          </div>

          {/* ── Bandeau « Mon Nébularium » : niveau + raccourcis vers chaque catégorie d'amélioration ── */}
          <nav className="relative z-20 shrink-0 px-2 pb-2 pt-1 sm:px-4" aria-label="Mon Nébularium">
            <div data-tuto="barre-gestion" className="mx-auto flex max-w-2xl items-stretch gap-1 rounded-[22px] border border-white/10 bg-[#0f0824]/85 p-1 backdrop-blur sm:gap-1.5">
              <button type="button" onClick={() => aller("gestion:neb")} className="flex shrink-0 items-center rounded-2xl px-1 hover:bg-white/5" aria-label={`Niveau ${jeu.etat.niveau.n}`}>
                <span className="relative flex h-11 w-11 items-center justify-center rounded-full" style={{ background: `conic-gradient(#ffd36b ${Math.min(1, (jeu.etat.niveau.xp + enCours.xp) / jeu.etat.niveau.besoin) * 360}deg, rgba(255,255,255,.12) 0)` }}>
                  <span className="flex h-[38px] w-[38px] flex-col items-center justify-center rounded-full bg-[#1a0f38] leading-none">
                    <span className="text-[8px] uppercase text-ink-soft/70">Niv.</span>
                    <span className="text-sm font-bold text-[#ffe7a3]">{jeu.etat.niveau.n}</span>
                  </span>
                </span>
              </button>
              {raccourcis.map((r) => {
                const on = vue === "gestion" && focus === r.cle;
                return (
                  <button key={r.cle} type="button" onClick={() => aller(`gestion:${r.cle}`)} className={`pe-dock relative flex min-w-0 flex-1 flex-col items-center justify-center rounded-2xl px-0.5 py-1 leading-tight ${on ? "bg-white/10" : "hover:bg-white/5"}`}>
                    <span className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.icone} alt="" className="h-7 w-7 object-contain sm:h-8 sm:w-8" />
                      {/* pastille claire : une flèche = une amélioration est possible avec ta Poussière ; un éclair = un pouvoir est prêt */}
                      {r.alerte && <span className="absolute -right-2 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ffd36b] text-[10px] font-black leading-none text-[#3b1a6e] shadow-[0_0_8px_rgba(255,211,107,.7)]" title={r.cle === "pouvoirs" ? "Un pouvoir est prêt" : "Amélioration possible"}>{r.cle === "pouvoirs" ? "⚡" : "↑"}</span>}
                    </span>
                    <span className={`text-[10px] font-semibold sm:text-[11px] ${on ? "text-ink" : "text-ink-soft/80"}`}>{r.nom}</span>
                    <span className="max-w-full truncate text-[9px] font-bold tabular-nums text-[#ffe7a3] sm:text-[10px]">{r.valeur}</span>
                    {on && <span className="absolute -bottom-0.5 h-1 w-6 rounded-full bg-[#ffe7a3] shadow-[0_0_8px_#ffe7a3]" />}
                  </button>
                );
              })}
            </div>
          </nav>

          {inviter && <Inviter fermer={() => setInviter(false)} />}
          {renommer && <Renommer nom={jeu.etat.nom} fermer={() => setRenommer(false)} valider={async (nom) => { try { majEtat(await appel("nommer", { nom })); setRenommer(false); toast(`Ton Nébularium s'appelle maintenant « ${nom} »`, "ok"); } catch (err) { toast((err as Error).message, "erreur"); } }} />}
          {eclosion && jeu && <FenetreEclosion info={eclosion} etat={jeu.etat} cat={jeu.cat} fermer={() => setEclosion(null)} voir={() => { setEclosion(null); aller("nebularium"); }} />}
          {niveauGagne && jeu && <FenetreNiveau rec={niveauGagne} etat={jeu.etat} cat={jeu.cat} fermer={() => setNiveauGagne(null)} />}
          {tuto.actif && <Tutoriel key={tuto.n} etat={jeu.etat} majEtat={majEtat} vue={vue} aller={aller} onFin={finTuto} revoir={tuto.revoir} />}
        </div>
      )}

      {/* notifications */}
      <div className="pointer-events-none fixed inset-x-0 top-24 z-[95] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`pe-toast max-w-md rounded-2xl border px-4 py-2 text-center text-sm font-semibold shadow-xl backdrop-blur ${t.type === "erreur" ? "border-[#ff9fb5]/30 bg-[#4a1430]/90 text-[#ffd0dc]" : "border-[#ffe7a3]/30 bg-[#2a1659]/90 text-[#ffe7a3]"}`}>{t.texte}</p>
        ))}
      </div>

      <style>{`
        .pe-cadre{height:calc(100dvh - 80px - 14px);min-height:420px}
        @media (max-width:767px){.pe-cadre{height:calc(100dvh - 80px - 64px - 10px);border-radius:24px}}
        .pe-titre-jeu{font-family:var(--font-peche),Georgia,serif;font-style:italic;font-weight:600;letter-spacing:.01em;background:linear-gradient(100deg,#ffe7a3 0%,#fff 30%,#f6c4ff 55%,#ffd36b 80%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(255,211,107,.25))}
        .pe-rond{display:flex;height:2.5rem;width:2.5rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid rgba(255,255,255,.1);background:rgba(20,11,44,.7);transition:transform .15s,background .15s}
        .pe-rond:hover{background:rgba(255,255,255,.1)}
        .pe-rond-on{border-color:rgba(255,231,163,.5);background:rgba(255,231,163,.1)}
        .pe-menu{display:block;width:100%;border-radius:.75rem;padding:.55rem .75rem;text-align:left;color:#F5F1FF}
        .pe-menu:hover{background:rgba(255,255,255,.08)}
        .pe-barre{transition:border-color .2s, background .2s}
        .pe-barre:hover{border-color:rgba(255,231,163,.35);background:rgba(26,15,56,.9)}
        .pe-dock span img{transition:transform .2s}
        .pe-dock:hover span img{transform:translateY(-2px) scale(1.06)}
        .pe-dock:active span{transform:scale(.92)}
        .pe-panneau{animation:pe-panneau .32s cubic-bezier(.3,1.3,.5,1) both}
        .pe-voile{animation:pe-voile .25s ease both}
        @keyframes pe-voile{from{opacity:0}to{opacity:1}}
        @keyframes pe-panneau{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
        .pe-bouton{transition:transform .15s ease, filter .15s ease}
        .pe-bouton:not(:disabled):hover{filter:brightness(1.08);transform:translateY(-1px)}
        .pe-bouton:not(:disabled):active{transform:scale(.95)}
        .pe-or{background:linear-gradient(180deg,#ffe9a0,#f4a93b);color:#3b1a6e;box-shadow:0 3px 0 #b46a12,0 6px 16px rgba(244,169,59,.3)}
        .pe-violet{background:linear-gradient(180deg,#c79bff,#7b38ff);color:#fff;box-shadow:0 3px 0 #4b1fa8,0 6px 16px rgba(123,56,255,.3)}
        .pe-verre{background:rgba(20,11,44,.72);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
        .pe-pop{animation:pe-pop .35s cubic-bezier(.3,1.5,.5,1) both}
        @keyframes pe-pop{from{opacity:0;transform:scale(.92) translateY(6px)}to{opacity:1;transform:none}}
        .pe-toast{animation:pe-toast .4s cubic-bezier(.3,1.4,.5,1) both}
        @keyframes pe-toast{from{opacity:0;transform:translateY(-12px) scale(.95)}to{opacity:1;transform:none}}
        .pe-compte{display:inline-block;animation:pe-compte .35s ease-out}
        @keyframes pe-compte{0%{transform:scale(1.25);color:#fff}100%{transform:none}}
        .pe-flotte{animation:pe-flotte 3s ease-in-out infinite}
        @keyframes pe-flotte{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
        .pe-halo{animation:pe-halo 2.4s ease-in-out infinite}
        @keyframes pe-halo{0%,100%{opacity:.6;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
        .pe-carte{animation:pe-carte .55s cubic-bezier(.3,1.5,.5,1) both}
        @keyframes pe-carte{from{opacity:0;transform:scale(.8) translateY(20px)}to{opacity:1;transform:none}}
        .pe-autel{transition:filter .6s, opacity .6s}
        .pe-autel-on{filter:drop-shadow(0 0 30px #ffd36b) brightness(1.15)}
        .pe-aspire{margin-left:-8%;margin-top:-8%;animation:pe-aspire 1.9s cubic-bezier(.5,0,.8,.4) both}
        @keyframes pe-aspire{0%{transform:rotate(var(--a)) translateY(-150%) rotate(calc(-1 * var(--a))) scale(1);opacity:1}100%{transform:rotate(calc(var(--a) + 720deg)) translateY(0) rotate(calc(-1 * var(--a) - 720deg)) scale(.1);opacity:.2;filter:brightness(3)}}
        .pe-vortex{margin-left:-20%;margin-top:-20%;border-radius:50%;background:conic-gradient(from 0deg,transparent,#c79bff88,transparent,#ffb3e688,transparent,#ffe7a388,transparent);filter:blur(6px);animation:pe-vortex 1.9s linear both}
        @keyframes pe-vortex{0%{transform:rotate(0) scale(.3);opacity:0}30%{opacity:1}100%{transform:rotate(900deg) scale(1.1);opacity:.9}}
        .pe-flash{animation:pe-flash .7s ease-out both;mix-blend-mode:screen}
        @keyframes pe-flash{0%{opacity:.95}100%{opacity:0}}
        .pe-battement{animation:pe-battement 1.1s ease-in-out infinite}
        @keyframes pe-battement{0%,100%{transform:scale(1)}15%{transform:scale(1.25)}30%{transform:scale(1)}45%{transform:scale(1.15)}}
        .pe-oeuf-pret{filter:drop-shadow(0 0 12px #ffe7a3);animation:pe-oeuf-pret 1.6s ease-in-out infinite}
        @keyframes pe-oeuf-pret{0%,100%{transform:rotate(0)}10%{transform:rotate(-9deg)}20%{transform:rotate(8deg)}30%{transform:rotate(-6deg)}40%{transform:rotate(4deg)}50%{transform:rotate(0)}}
        .pe-mue{transform:translate(-50%,-50%) scale(.3);animation:pe-mue 2.3s cubic-bezier(.3,1.2,.5,1) both}
        @keyframes pe-mue{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}12%{opacity:1}30%{transform:translate(-50%,-50%) scale(.55)}40%{transform:translate(-50%,-50%) scale(.5)}62%{transform:translate(-50%,-50%) scale(.8)}72%{transform:translate(-50%,-50%) scale(.76)}100%{transform:translate(-50%,-50%) scale(1)}}
        .pe-mue-lumiere{filter:brightness(0) invert(1) drop-shadow(0 0 14px #ffe7a3) drop-shadow(0 0 34px #c79bff);animation:pe-mue-lumiere 2.3s ease-in both}
        @keyframes pe-mue-lumiere{0%,70%{opacity:1}100%{opacity:0}}
        .pe-anneau{border:2px solid rgba(255,231,163,.7);border-radius:9999px;box-shadow:0 0 24px rgba(199,155,255,.6),inset 0 0 18px rgba(255,231,163,.4);transform:translate(-50%,-50%) scale(.3);opacity:0;animation:pe-anneau 1.4s ease-out both}
        @keyframes pe-anneau{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}20%{opacity:1}100%{transform:translate(-50%,-50%) scale(2.6);opacity:0}}
        .pe-oeuf{margin-left:-13%;margin-top:-13%;filter:drop-shadow(0 0 24px #ffd9f2);animation:pe-oeuf 1.7s ease-in-out both}
        @keyframes pe-oeuf{0%{transform:scale(.2);opacity:0}18%{transform:scale(1.05);opacity:1}30%,50%,70%{transform:rotate(-7deg) scale(1)}40%,60%,80%{transform:rotate(7deg) scale(1.04)}90%{transform:scale(1.1);opacity:1;filter:brightness(1.6) drop-shadow(0 0 30px #fff)}100%{transform:scale(1.35);opacity:0;filter:brightness(3)}}
        .pe-rayons{margin-left:-75%;margin-top:-75%;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,231,163,.22) 0 8deg,transparent 8deg 22deg);mask-image:radial-gradient(circle,#000 20%,transparent 65%);-webkit-mask-image:radial-gradient(circle,#000 20%,transparent 65%);animation:pe-tourne 14s linear infinite}
        @keyframes pe-tourne{to{transform:rotate(360deg)}}
        .pe-onde{position:absolute;border-radius:9999px;border:2px solid rgba(255,240,200,.8);animation:pe-onde 1.8s ease-out infinite}
        @keyframes pe-onde{from{transform:translate(-50%,-50%) scale(.2);opacity:.9}to{transform:translate(-50%,-50%) scale(1);opacity:0}}
        .pe-doigt{animation:pe-doigt 1.8s ease-in-out infinite}
        .pe-main-doigt{transform-origin:43% 4%;animation:pe-tape 1.5s ease-in-out infinite}
        @keyframes pe-tape{0%,100%{transform:translate(7px,9px) rotate(-6deg)}38%{transform:translate(0,0) rotate(0)}48%{transform:translate(0,0) scale(.9)}60%{transform:translate(1px,1px)}}
        .pe-main-onde{opacity:0;animation:pe-main-onde 1.5s ease-out infinite}
        @keyframes pe-main-onde{0%,40%{opacity:0;transform:translate(-50%,-50%) scale(.3)}48%{opacity:.95}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
        @keyframes pe-doigt{0%,100%{transform:translate(-20%,10%)}40%{transform:translate(-30%,-6%) scale(.92)}55%{transform:translate(-30%,-6%) scale(.85)}}
        @media (prefers-reduced-motion: reduce){.pe-flotte,.pe-halo,.pe-rayons,.pe-onde,.pe-doigt,.pe-main-doigt{animation:none}}
        .pe-cadre{overscroll-behavior:contain;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
        .pe-cadre input{-webkit-user-select:text;user-select:text}
      `}</style>
    </section>
  );
}

function Accueil({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-lg py-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/peche/scene/barque.webp" alt="" className="pe-flotte mx-auto mb-2 w-56" />
      <p className="font-display text-4xl font-bold text-ink">La Pêche aux étoiles</p>
      <p className="mx-auto mb-6 mt-2 max-w-md text-ink-soft">Pêche des créatures célestes, prends-en soin dans ton Nébularium et fais-les évoluer.</p>
      <div className="rounded-3xl border border-white/10 bg-card/70 p-6">{children}</div>
    </div>
  );
}

/** Cycy : le lien à envoyer aux personnes qui testent le jeu avant son ouverture. */
function Inviter({ fermer }: { fermer: () => void }) {
  const [info, setInfo] = useState<{ jeton: string; testeurs: number } | null>(null);
  const [copie, setCopie] = useState(false);
  const [erreur, setErreur] = useState("");
  const charger = async (nouveau = false) => {
    try {
      const r = (await appel(nouveau ? "invitation-nouvelle" : "invitation")) as unknown as { invitation: { jeton: string; testeurs: number } };
      setInfo(r.invitation); setCopie(false);
    } catch (e) { setErreur((e as Error).message); }
  };
  useEffect(() => { charger(); }, []);
  const lien = info ? `${window.location.origin}${window.location.pathname}?invite=${info.jeton}` : "";
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#07031a]/70 p-4 backdrop-blur-sm" onClick={fermer}>
      <div className="pe-pop w-full max-w-md rounded-3xl border border-[#ffe7a3]/25 bg-[#160c33] p-5 text-sm text-ink-soft shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-2 font-display text-lg font-bold text-ink">Inviter des testeurs</h2>
        <p className="mb-3">Envoie ce lien aux personnes qui vont tester. Elles l&apos;ouvrent, se connectent avec Discord, et peuvent jouer avant l&apos;ouverture, avec leur propre partie (sans tes outils de test).</p>
        {erreur ? <p className="text-[#ffc2d0]">{erreur}</p> : !info ? <p>Chargement…</p> : (
          <>
            <div className="flex gap-2">
              <input readOnly value={lien} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-ink" />
              <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(lien); setCopie(true); } catch { /* sélection manuelle */ } }} className="pe-bouton pe-or shrink-0 rounded-xl px-3 py-2 text-xs font-bold">{copie ? "Copié ✓" : "Copier"}</button>
            </div>
            <p className="mt-3 text-xs">{info.testeurs ? `${info.testeurs} testeur${info.testeurs > 1 ? "s ont" : " a"} déjà rejoint le jeu.` : "Personne n'a encore utilisé ce lien."}</p>
            <button type="button" onClick={() => charger(true)} className="mt-3 text-xs text-[#ffc2d0] underline">Créer un nouveau lien (retire l&apos;accès à tous les testeurs actuels)</button>
          </>
        )}
        <div className="mt-4 text-right"><button type="button" onClick={fermer} className="rounded-full bg-white/10 px-4 py-1.5 text-ink hover:bg-white/20">Fermer</button></div>
      </div>
    </div>
  );
}

function Compteur({ icone, coeur, valeur, titre, couleur, jauge, parSec }: { icone?: string; coeur?: boolean; valeur: number | string; titre: string; couleur: string; jauge?: number; parSec?: number }) {
  return (
    <span className="pe-verre relative flex h-10 w-[6.6rem] shrink-0 items-center gap-1.5 overflow-hidden rounded-full pl-1.5 pr-2 text-sm font-bold sm:w-[7.4rem] sm:text-base" style={{ color: couleur }} title={titre}>
      {jauge != null && <span className="absolute inset-y-0 left-0 bg-[#ff7ec0]/15 transition-all duration-500" style={{ width: `${Math.max(0, Math.min(1, jauge)) * 100}%` }} />}
      {coeur ? (
        <svg viewBox="0 0 24 24" className="relative h-7 w-7 drop-shadow-[0_0_6px_rgba(255,126,192,.7)]" aria-hidden><path fill="url(#pe-g)" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" /><defs><linearGradient id="pe-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc2e4" /><stop offset="1" stopColor="#ff5fae" /></linearGradient></defs></svg>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={icone} alt="" className="relative h-7 w-7" />
      )}
      <span className="relative flex flex-col leading-none">
        <span className="tabular-nums">{valeur}</span>
        {!!parSec && <span className="mt-0.5 text-[9px] font-semibold tabular-nums text-[#e9d8ff]/75" title="Production automatique de tes machines">+{petit(parSec)}/s</span>}
      </span>
      <span className="sr-only">{titre}</span>
    </span>
  );
}

function Renommer({ nom, fermer, valider }: { nom: string; fermer: () => void; valider: (n: string) => void }) {
  const [v, setV] = useState(nom);
  const idees = ["Cocon céleste", "Jardin des nébuleuses", "Bulle aux merveilles", "Lagon d'étoiles", "Refuge lunaire"];
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0b0718]/70 p-4" onPointerDown={fermer}>
      <form className="pe-pop w-full max-w-sm rounded-3xl border border-white/10 bg-[#1a0f38] p-5 shadow-2xl" onPointerDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); valider(v); }}>
        <div className="mb-3 flex items-center gap-2">
          <IconeJeu nom="crayon" className="h-7 w-7" />
          <p className="flex-1 font-display text-lg font-bold text-ink">Nommer ton Nébularium</p>
          <button type="button" onClick={fermer} className="text-ink-soft hover:text-ink" aria-label="Fermer"><Icone nom="fermer" /></button>
        </div>
        <input value={v} onChange={(e) => setV(e.target.value.slice(0, 24))} maxLength={24} autoFocus className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-lg italic text-ink outline-none focus:border-[#ffe7a3]/60" style={{ fontFamily: "var(--font-peche), Georgia, serif" }} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {idees.map((i) => <button key={i} type="button" onClick={() => setV(i)} className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-ink-soft hover:bg-white/10">{i}</button>)}
        </div>
        <button type="submit" className="pe-bouton pe-or mt-4 w-full rounded-full py-2 font-bold">Valider</button>
      </form>
    </div>
  );
}

/** Fenêtre « Nouveau niveau » : le niveau, ce qu'il apporte, les récompenses et ce qui vient d'être débloqué. */
function FenetreNiveau({ rec, etat, cat, fermer }: { rec: NonNullable<Etat["recompNiveaux"]>; etat: Etat; cat: Catalogue; fermer: () => void }) {
  const dernier = rec[rec.length - 1];
  const niveaux = new Set(rec.map((r) => r.n));
  const poussiere = rec.reduce((t, r) => t + r.poussiere, 0);
  const objets: Record<string, number> = {};
  for (const r of rec) for (const [k, q] of Object.entries(r.objets)) objets[k] = (objets[k] || 0) + q;
  // ce qui se débloque à ces niveaux
  const debloque: { src: string; nom: string; quoi: string }[] = [];
  for (const [k, p] of Object.entries(etat.prix.decos)) if (niveaux.has(p.niv) && p.niv > 1 && !p.givre && cat.decos[k]) debloque.push({ src: srcDeco(k), nom: cat.decos[k].nom, quoi: cat.decos[k].bonus ? "Décoration à pouvoir" : "Décoration" });
  for (const [k, p] of Object.entries(etat.prix.cannes)) if (niveaux.has(p.niv) && p.niv > 1 && cat.cannes[k]) debloque.push({ src: ICONE_CANNE[k], nom: `Canne ${cat.cannes[k].nom}`, quoi: "Canne" });
  for (const [k, p] of Object.entries(etat.prix.themes)) if (niveaux.has(p.niv) && p.niv > 1 && cat.themes[k]) debloque.push({ src: `/peche/themes/${k}-mini.webp`, nom: cat.themes[k].nom, quoi: "Thème" });
  for (const [k, m] of Object.entries(cat.machines || {})) if (niveaux.has(m.niv)) debloque.push({ src: `/peche/objets/${k}.webp`, nom: m.nom, quoi: "Machine" });
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#07031a]/70 p-4 backdrop-blur-[3px]" onClick={fermer} role="dialog" aria-label={`Niveau ${dernier.n}`}>
      <div className="pe-pop relative w-full max-w-sm overflow-hidden rounded-[28px] border border-[#ffe7a3]/40 bg-gradient-to-b from-[#2b1660] to-[#140b2e] p-5 text-center shadow-[0_20px_60px_rgba(0,0,0,.6),0_0_60px_rgba(255,211,107,.2)]" onClick={(e) => e.stopPropagation()}>
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[#ffd36b]/20 blur-3xl" />
        <p className="relative text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffe7a3]/80">Nouveau niveau</p>
        <div className="relative mx-auto mt-3 flex h-24 w-24 items-center justify-center rounded-full bg-[conic-gradient(#ffd36b,#ffb3e6,#c79bff,#ffd36b)] p-1 shadow-[0_0_30px_rgba(255,211,107,.45)]">
          <span className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#1a0f38]">
            <span className="text-[10px] uppercase text-ink-soft/70">Niveau</span>
            <span className="font-display text-4xl font-bold leading-none text-[#ffe7a3]">{dernier.n}</span>
          </span>
        </div>
        <p className="relative mt-3 font-display text-lg font-bold text-ink">Ton Nébularium grandit !</p>
        <div className="relative mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-2xl bg-white/5 px-2 py-2"><p className="text-base font-bold text-[#ffe7a3]">×{String(dernier.mult).replace(".", ",")}</p><p className="text-ink-soft">tous tes gains</p></div>
          <div className="rounded-2xl bg-white/5 px-2 py-2"><p className="text-base font-bold text-[#ffe7a3]">+{2 * rec.length}</p><p className="text-ink-soft">places de créatures</p></div>
        </div>
        <p className="relative mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">Récompenses</p>
        <div className="relative flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe7a3]/10 px-3 py-1 font-bold text-[#ffe7a3]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={POUSSIERE} alt="" className="h-4 w-4" />+{nombre(poussiere)}</span>
          {Object.entries(objets).map(([k, q]) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 font-semibold text-ink">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={ICONE_OBJET[k]} alt="" className="h-5 w-5 object-contain" />×{q}</span>
          ))}
        </div>
        {debloque.length > 0 && (
          <>
            <p className="relative mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">Nouveau dans la boutique</p>
            <div className="relative flex flex-wrap justify-center gap-2">
              {debloque.slice(0, 6).map((d) => (
                <div key={d.nom} className="flex w-[5.5rem] flex-col items-center rounded-2xl border border-[#ffe7a3]/25 bg-white/5 p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.src} alt="" className={d.quoi === "Thème" ? "h-10 w-14 rounded-md object-cover" : "h-10 w-10 object-contain"} />
                  <span className="mt-1 line-clamp-2 text-[10px] font-semibold leading-tight text-ink">{d.nom}</span>
                  <span className="text-[9px] text-ink-soft/70">{d.quoi}</span>
                </div>
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={fermer} className="pe-bouton pe-or relative mt-5 w-full rounded-full py-2 text-sm font-bold">Super !</button>
      </div>
    </div>
  );
}

/** Fenêtre « L'œuf a éclos ! » : la créature, sa rareté, et si elle est nouvelle (ou combien on en a déjà). */
function FenetreEclosion({ info, etat, cat, fermer, voir }: { info: { e: string; nom: string; rarete: string; nouvelle: boolean }; etat: Etat; cat: Catalogue; fermer: () => void; voir: () => void }) {
  const couleur = COULEUR_RARETE[info.rarete] || "#ffe7a3";
  const nb = etat.creatures.filter((c) => c.e === info.e).length;
  const sp = cat.especes[info.e];
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#07031a]/70 p-4 backdrop-blur-[3px]" onClick={fermer} role="dialog" aria-label={`${info.nom} a éclos`}>
      <div className="pe-pop relative w-full max-w-xs overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-b from-[#2b1660] to-[#140b2e] p-5 text-center" style={{ boxShadow: `0 20px 60px rgba(0,0,0,.6), 0 0 60px ${couleur}44` }} onClick={(e) => e.stopPropagation()}>
        {info.nouvelle && <p className="mb-1 inline-block rounded-full bg-[#ffd36b] px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#3b1a6e]">Nouvelle espèce !</p>}
        <div className="relative mx-auto my-2 h-32 w-32">
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${couleur}88, transparent 65%)` }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={srcCreature(info.e, 1)} alt="" className="pe-flotte relative h-full w-full object-contain" />
        </div>
        <p className="text-sm text-ink-soft">L&apos;œuf a éclos !</p>
        <h3 className="font-display text-2xl font-bold text-ink">{info.nom}</h3>
        <p className="mt-1 text-sm font-semibold" style={{ color: couleur }}>{NOMS_RARETE[info.rarete]}{sp?.hybride ? " · Hybride" : ""}</p>
        {!info.nouvelle && <p className="mt-1.5 text-[11px] text-ink-soft">Tu en as maintenant <strong className="text-ink">{nb}</strong> dans ton Nébularium</p>}
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={voir} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-ink hover:bg-white/20">Voir au Nébularium</button>
          <button type="button" onClick={fermer} className="pe-bouton pe-violet rounded-full px-5 py-2 text-sm font-bold">Super !</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PÊCHE AUX ÉTOILES — musique d'ambiance (créée en direct)
// ============================================================
// Pas de fichier audio : la musique est jouée par le navigateur
// (Web Audio). De longues nappes douces qui changent d'accord toutes
// les 9 secondes, et de petites notes cristallines (comme un célesta)
// qui tombent au hasard, le tout dans un grand écho spatial.
// Le son démarre au premier geste du joueur (règle des navigateurs).
// Muet et volume sont gardés dans le navigateur.

const CLE = "peche-etoiles-son";
// musique et petits bruitages (bulle quand on touche une créature, plouf de l'hameçon…) se règlent à part
type Reglages = { volume: number; muet: boolean; effets: number; effetsMuets: boolean };
const DEFAUT: Reglages = { volume: 0.55, muet: false, effets: 0.7, effetsMuets: false };

const ACCORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fa maj9
  [146.83, 174.61, 220.0, 261.63, 329.63], // Ré m9
  [116.54, 146.83, 174.61, 220.0, 293.66], // Si♭ maj7
  [130.81, 164.81, 196.0, 293.66, 329.63], // Do add9
];
// ── Thème de la cinématique : Ré majeur, plus ample et plus « épique » (harpe, timbales douces, mélodie de célesta)
const CINE_ACCORDS: { basse: number; notes: number[] }[] = [
  { basse: 73.42, notes: [293.66, 369.99, 440.0, 554.37, 659.25] },  // Ré maj9
  { basse: 61.74, notes: [246.94, 293.66, 369.99, 440.0, 554.37] },  // Si m9
  { basse: 98.0, notes: [196.0, 246.94, 293.66, 369.99, 554.37] },    // Sol maj7(#11)
  { basse: 55.0, notes: [220.0, 293.66, 329.63, 440.0, 659.25] },     // La sus4
  { basse: 82.41, notes: [246.94, 293.66, 392.0, 493.88, 587.33] },   // Mi m7
  { basse: 98.0, notes: [246.94, 293.66, 369.99, 493.88, 587.33] },   // Sol maj7
  { basse: 92.5, notes: [293.66, 369.99, 440.0, 587.33, 739.99] },    // Ré/Fa#
  { basse: 55.0, notes: [277.18, 329.63, 440.0, 554.37, 659.25] },    // La
];
// mélodie originale de la cinématique (une phrase de 4 notes par accord : [pas de croche, fréquence])
const CINE_MELODIE: [number, number][][] = [
  [[0, 739.99], [3, 880.0], [4, 1108.73], [6, 987.77]],
  [[0, 880.0], [2, 739.99], [4, 587.33], [6, 659.25]],
  [[0, 739.99], [3, 880.0], [4, 987.77], [6, 1108.73]],
  [[0, 987.77], [4, 880.0], [6, 659.25]],
  [[0, 739.99], [2, 783.99], [4, 987.77], [6, 1174.66]],
  [[0, 1108.73], [3, 987.77], [4, 880.0], [6, 739.99]],
  [[0, 880.0], [2, 1108.73], [4, 1174.66], [6, 1479.98]],
  [[0, 1318.51], [4, 1108.73], [6, 880.0]],
];
// ── Petite musique de Noël (originale) pour la Pluie de flocons : Do majeur, grelots, pizzicati, glockenspiel
const NOEL_ACCORDS: { basse: number; notes: number[] }[] = [
  { basse: 130.81, notes: [261.63, 329.63, 392.0] },   // Do
  { basse: 110.0, notes: [261.63, 329.63, 440.0] },    // La m
  { basse: 146.83, notes: [293.66, 349.23, 440.0, 523.25] }, // Ré m7
  { basse: 98.0, notes: [246.94, 293.66, 349.23, 392.0] },   // Sol 7
  { basse: 130.81, notes: [261.63, 329.63, 392.0] },   // Do
  { basse: 87.31, notes: [261.63, 349.23, 440.0] },    // Fa
  { basse: 98.0, notes: [246.94, 293.66, 349.23, 392.0] },   // Sol 7
  { basse: 130.81, notes: [261.63, 329.63, 392.0, 523.25] }, // Do
];
const N_ = { G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77, C6: 1046.5 };
// [note, durée en croches] : chaque mesure fait 8 croches
const NOEL_MELODIE: [number, number][][] = [
  [[N_.E5, 2], [N_.G5, 1], [N_.E5, 1], [N_.C5, 2], [N_.G4, 2]],
  [[N_.A4, 1], [N_.C5, 1], [N_.E5, 2], [N_.D5, 4]],
  [[N_.F5, 2], [N_.E5, 1], [N_.D5, 1], [N_.C5, 2], [N_.A4, 2]],
  [[N_.B4, 1], [N_.D5, 1], [N_.G5, 2], [N_.F5, 4]],
  [[N_.E5, 1], [N_.G5, 1], [N_.C6, 2], [N_.B5, 1], [N_.A5, 1], [N_.G5, 2]],
  [[N_.A5, 2], [N_.F5, 1], [N_.A5, 1], [N_.C6, 4]],
  [[N_.B5, 2], [N_.A5, 1], [N_.G5, 1], [N_.F5, 2], [N_.D5, 2]],
  [[N_.C5, 4], [N_.G5, 2], [N_.C6, 2]],
];
export type Piste = "jeu" | "cinema" | "noel";

const ETOILES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98]; // gamme pentatonique aiguë

function lire(): Reglages {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) || "");
    if (typeof r.volume === "number") return { ...DEFAUT, ...r, volume: Math.max(0, Math.min(1, r.volume)), effets: Math.max(0, Math.min(1, Number(r.effets ?? DEFAUT.effets))) };
  } catch { /* rien */ }
  return { ...DEFAUT };
}

class Musique {
  ctx: AudioContext | null = null;
  maitre: GainNode | null = null;
  echo: ConvolverNode | null = null;
  retard: DelayNode | null = null;
  reglages: Reglages = { ...DEFAUT };
  bruitages: GainNode | null = null;
  private minuteur: ReturnType<typeof setInterval> | null = null;
  private prochainAccord = 0;
  private prochaineNote = 0;
  private n = 0;
  // pistes : la musique du jeu, celle de la cinématique, celle du mini-jeu de Noël (une seule à la fois, en fondu)
  piste: Piste = "jeu";
  private bus: GainNode | null = null;
  private pas = 0; // croche en cours (cinématique / Noël)
  private prochainPas = 0;
  private debutPiste = 0;
  private ecouteurs = new Set<() => void>();
  pret = false;

  charger() {
    if (typeof window !== "undefined") this.reglages = lire();
  }

  ecouter(f: () => void) {
    this.ecouteurs.add(f);
    return () => { this.ecouteurs.delete(f); };
  }
  private prevenir() {
    try { localStorage.setItem(CLE, JSON.stringify(this.reglages)); } catch { /* rien */ }
    this.ecouteurs.forEach((f) => f());
  }

  /** À appeler sur un geste du joueur (toucher, clic). */
  demarrer() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.maitre = ctx.createGain();
      this.maitre.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      this.maitre.connect(comp).connect(ctx.destination);
      this.bruitages = ctx.createGain();
      this.bruitages.connect(comp);
      // grand écho spatial
      this.echo = ctx.createConvolver();
      this.echo.buffer = this.reponse(ctx, 4.5);
      const humide = ctx.createGain();
      humide.gain.value = 0.9;
      this.echo.connect(humide).connect(this.maitre);
      // écho rythmique pour les petites notes
      this.retard = ctx.createDelay(2);
      this.retard.delayTime.value = 0.42;
      const retour = ctx.createGain();
      retour.gain.value = 0.38;
      this.retard.connect(retour).connect(this.retard);
      this.retard.connect(this.echo);
      this.bus = ctx.createGain();
      this.bus.connect(this.maitre);
      this.prochainPas = ctx.currentTime + 0.2;
      this.debutPiste = ctx.currentTime;
      this.prochainAccord = ctx.currentTime + 0.1;
      this.prochaineNote = ctx.currentTime + 2;
      this.minuteur = setInterval(() => this.programmer(), 250);
      // page cachée : on baisse juste le son (sans mettre le son en pause, ce qui le cassait au retour sur tablette)
      document.addEventListener("visibilitychange", () => this.appliquer());
      window.addEventListener("pageshow", () => this.appliquer());
      this.pret = true;
    }
    this.appliquer();
    this.prevenir();
  }

  private reponse(ctx: AudioContext, duree: number) {
    const n = Math.floor(ctx.sampleRate * duree);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    return b;
  }

  /** Change de musique (fondu enchaîné). La musique du jeu revient avec jouer("jeu"). */
  jouer(piste: Piste) {
    if (piste === this.piste) return;
    this.piste = piste;
    const ctx = this.ctx;
    if (!ctx || !this.maitre) return; // le son n'a pas encore démarré : la bonne piste partira au premier geste
    const t = ctx.currentTime;
    if (this.bus) { const vieux = this.bus; vieux.gain.cancelScheduledValues(t); vieux.gain.setValueAtTime(vieux.gain.value, t); vieux.gain.linearRampToValueAtTime(0, t + 1.4); setTimeout(() => vieux.disconnect(), 6000); }
    this.bus = ctx.createGain();
    this.bus.gain.setValueAtTime(0, t);
    this.bus.gain.linearRampToValueAtTime(1, t + 1.6);
    this.bus.connect(this.maitre);
    this.pas = 0; this.prochainPas = t + 0.3; this.debutPiste = t;
    this.prochainAccord = t + 0.3; this.prochaineNote = t + 2;
  }

  private programmer() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (this.piste !== "jeu") {
      if (this.prochainPas < t - 1) this.prochainPas = t + 0.1;
      const croche = this.piste === "cinema" ? 60 / 72 / 2 : 60 / 116 / 2;
      while (this.prochainPas < t + 1) {
        if (this.piste === "cinema") this.pasCinema(this.pas, this.prochainPas, croche);
        else this.pasNoel(this.pas, this.prochainPas, croche);
        this.pas++;
        this.prochainPas += croche;
      }
      return;
    }
    // retour après une pause : on reprend la musique à partir de maintenant (sans rattraper le retard)
    if (this.prochainAccord < t - 1) this.prochainAccord = t + 0.1;
    if (this.prochaineNote < t - 1) this.prochaineNote = t + 0.5;
    while (this.prochainAccord < t + 1) {
      this.accord(ACCORDS[this.n % ACCORDS.length], this.prochainAccord, 11);
      this.n++;
      this.prochainAccord += 9;
    }
    while (this.prochaineNote < t + 1) {
      this.note(ETOILES[Math.floor(Math.random() * ETOILES.length)], this.prochaineNote);
      this.prochaineNote += 0.7 + Math.random() * 2.2;
    }
  }

  private accord(freqs: number[], debut: number, duree: number) {
    const ctx = this.ctx!;
    const filtre = ctx.createBiquadFilter();
    filtre.type = "lowpass";
    filtre.frequency.value = 900;
    filtre.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, debut);
    g.gain.linearRampToValueAtTime(0.055, debut + 3.5);
    g.gain.setValueAtTime(0.055, debut + duree - 4);
    g.gain.linearRampToValueAtTime(0, debut + duree);
    filtre.connect(g);
    g.connect(this.bus || this.maitre!);
    g.connect(this.echo!);
    for (const f of freqs) {
      for (const [type, dec] of [["sine", -4], ["triangle", 5]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.detune.value = dec;
        o.connect(filtre);
        o.start(debut);
        o.stop(debut + duree + 0.1);
      }
    }
  }

  private note(f: number, debut: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, debut);
    g.gain.linearRampToValueAtTime(0.05, debut + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + 2.4);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    const o2 = ctx.createOscillator(); // harmonique, pour le timbre cristallin
    o2.type = "sine";
    o2.frequency.value = f * 2.01;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.bus || this.maitre!);
    g.connect(this.retard!);
    o.start(debut); o2.start(debut);
    o.stop(debut + 2.5); o2.stop(debut + 2.5);
  }

  // ── petits instruments des pistes ──
  private voix(f: number, d: number, duree: number, vol: number, o: { type?: OscillatorType; attaque?: number; echo?: number; harmo?: number; filtre?: number } = {}) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, d);
    g.gain.exponentialRampToValueAtTime(vol, d + (o.attaque ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, d + duree);
    let sortie: AudioNode = g;
    if (o.filtre) { const f2 = ctx.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = o.filtre; g.connect(f2); sortie = f2; }
    sortie.connect(this.bus || this.maitre!);
    if (o.echo) { const e = ctx.createGain(); e.gain.value = o.echo; sortie.connect(e).connect(this.retard!); }
    const osc = ctx.createOscillator();
    osc.type = o.type || "sine"; osc.frequency.value = f;
    osc.connect(g); osc.start(d); osc.stop(d + duree + 0.05);
    if (o.harmo) {
      const h = ctx.createOscillator(), gh = ctx.createGain();
      h.type = "sine"; h.frequency.value = f * o.harmo; gh.gain.value = 0.22;
      h.connect(gh).connect(g); h.start(d); h.stop(d + duree + 0.05);
    }
  }
  private bruit(d: number, duree: number, vol: number, passeHaut: number) {
    const ctx = this.ctx!;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duree));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const x = buf.getChannelData(0);
    for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "highpass"; f.frequency.value = passeHaut;
    g.gain.value = vol; src.buffer = buf;
    src.connect(f).connect(g).connect(this.bus || this.maitre!);
    src.start(d);
  }
  private timbale(d: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(92, d); o.frequency.exponentialRampToValueAtTime(58, d + 0.5);
    g.gain.setValueAtTime(0.0001, d); g.gain.exponentialRampToValueAtTime(vol, d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, d + 1.6);
    o.connect(g); g.connect(this.bus || this.maitre!); g.connect(this.echo!);
    o.start(d); o.stop(d + 1.7);
  }

  /** Cinématique : féerique et ample. Nappes, harpe qui monte et descend, mélodie de célesta, timbales douces ; tout grandit peu à peu. */
  private pasCinema(k: number, d: number, croche: number) {
    const mesure = Math.floor(k / 8), dans = k % 8;
    const ac = CINE_ACCORDS[mesure % CINE_ACCORDS.length];
    const elan = Math.min(1, (d - this.debutPiste) / 40); // 0 → 1 sur 40 s : l'orchestre s'étoffe
    if (dans === 0) {
      this.accord(ac.notes, d, croche * 8 + 3);
      this.voix(ac.basse, d, croche * 8 + 1.5, 0.07 + 0.05 * elan, { attaque: 1.2, filtre: 400 });
      this.voix(ac.basse * 2, d, croche * 8 + 1, 0.025 + 0.03 * elan, { type: "triangle", attaque: 1.5, filtre: 700 });
      if (mesure > 0 && (mesure % 2 === 0 || elan > 0.6)) this.timbale(d, 0.12 + 0.18 * elan);
    }
    // harpe : arpège qui monte puis redescend sur les notes de l'accord
    const motif = [0, 1, 2, 3, 4, 3, 2, 1];
    const fh = ac.notes[motif[dans]] * 2;
    this.voix(fh, d, 1.6, 0.03 + 0.025 * elan, { type: "triangle", echo: 0.25, filtre: 3200 });
    // mélodie (à partir du deuxième tour, ou dès le début mais plus doucement)
    for (const [p, f] of CINE_MELODIE[mesure % CINE_MELODIE.length]) {
      if (p === dans) this.voix(f, d, 2.6, mesure < 8 ? 0.045 : 0.07, { harmo: 2.01, echo: 0.55 });
    }
    // poussière d'étoiles : quelques notes très aiguës au hasard
    if (Math.random() < 0.12) this.voix(ETOILES[Math.floor(Math.random() * ETOILES.length)] * 2, d + croche / 2, 1.2, 0.015, { echo: 0.6 });
  }

  /** Mini-jeu de Noël : entraînant et doux. Grelots, basse pizzicato, accords piqués, glockenspiel. */
  private pasNoel(k: number, d: number, croche: number) {
    const mesure = Math.floor(k / 8) % 8, dans = k % 8;
    const ac = NOEL_ACCORDS[mesure];
    // grelots : sur chaque croche, plus forts sur les temps
    this.bruit(d, 0.09, dans % 2 === 0 ? 0.07 : 0.04, 6500);
    if (dans % 4 === 2) this.bruit(d + croche * 0.5, 0.06, 0.03, 7500);
    // basse pizzicato : fondamentale puis quinte
    if (dans === 0 || dans === 4) this.voix(dans === 0 ? ac.basse : ac.basse * 1.5, d, 0.35, 0.16, { type: "triangle", filtre: 900 });
    // accords piqués sur les contretemps
    if (dans === 2 || dans === 6) for (const f of ac.notes) this.voix(f, d, 0.28, 0.03, { type: "triangle", filtre: 2400 });
    // glockenspiel (le tour suivant, une octave plus haut pour varier)
    let pos = 0;
    const tour = Math.floor(k / 64);
    for (const [f, duree] of NOEL_MELODIE[mesure]) {
      if (pos === dans) this.voix(f * (tour % 2 ? 2 : 1), d, Math.min(1.4, duree * croche + 0.6), 0.075, { harmo: 2.76, echo: 0.3 });
      pos += duree;
    }
  }

  private appliquer() {
    const ctx = this.ctx;
    if (!ctx || !this.maitre) return;
    const visible = !document.hidden;
    const v = !this.reglages.muet && visible ? this.reglages.volume * 0.9 : 0;
    this.maitre.gain.cancelScheduledValues(ctx.currentTime);
    this.maitre.gain.setTargetAtTime(v, ctx.currentTime, 0.5);
    if (this.bruitages) this.bruitages.gain.value = this.reglages.effetsMuets ? 0 : this.reglages.effets;
    if (visible && ctx.state !== "running") ctx.resume().catch(() => {});
  }

  // ── Bruitages ──
  private pretPourEffet() {
    if (!this.ctx) this.demarrer();
    if (!this.ctx || !this.bruitages || this.reglages.effetsMuets || this.reglages.effets <= 0) return null;
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  /** Petite bulle d'eau (« bloup ») quand on touche une créature. */
  bloup() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime, f = 380 + Math.random() * 160;
    const o = ctx.createOscillator(), g = ctx.createGain(), filtre = ctx.createBiquadFilter();
    o.type = "sine";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 2.6, t + 0.09);
    filtre.type = "lowpass"; filtre.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(filtre).connect(g).connect(this.bruitages!);
    o.start(t); o.stop(t + 0.18);
  }
  /** Battement doux et cristallin du Cœur du Nébularium. */
  coeur() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.16);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.bruitages!); o.start(t); o.stop(t + 0.25);
    const n = [1046.5, 1174.7, 1318.5, 1568][Math.floor(Math.random() * 4)];
    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = "sine"; o2.frequency.value = n;
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o2.connect(g2).connect(this.bruitages!); o2.start(t); o2.stop(t + 0.55);
  }
  /** Plouf de l'hameçon qui entre dans les nuages. */
  plouf() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = Math.floor(ctx.sampleRate * 0.35);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = ctx.createBufferSource(); src.buffer = b;
    const filtre = ctx.createBiquadFilter(); filtre.type = "bandpass"; filtre.Q.value = 1.2;
    filtre.frequency.setValueAtTime(1400, t); filtre.frequency.exponentialRampToValueAtTime(380, t + 0.3);
    const g = ctx.createGain(); g.gain.value = 0.35;
    src.connect(filtre).connect(g).connect(this.bruitages!);
    src.start(t);
    for (let k = 0; k < 3; k++) setTimeout(() => this.bloup(), 120 + k * 110);
  }
  /** Petit carillon (prise, amélioration, achat, mission). */
  tinte() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    [1046.5, 1318.5, 1568].forEach((f, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + k * 0.07);
      g.gain.exponentialRampToValueAtTime(0.12, t + k * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.07 + 0.9);
      o.connect(g).connect(this.bruitages!);
      o.start(t + k * 0.07); o.stop(t + k * 0.07 + 1);
    });
  }

  /** Petite note (sinus + harmonique douce), utilisée par les sons de prise. */
  private son(ctx: AudioContext, f: number, d: number, duree: number, vol: number, type: OscillatorType = "sine") {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, d);
    g.gain.exponentialRampToValueAtTime(vol, d + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, d + duree);
    o.connect(g).connect(this.bruitages!);
    o.start(d); o.stop(d + duree + 0.05);
  }
  /** Créature pêchée : plus elle est rare, plus le son est riche et long. */
  prise(rarete: string) {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    const suites: Record<string, number[]> = {
      commune: [784, 1047],                       // deux notes claires
      rare: [659, 880, 1175],                     // petit arpège qui monte
      epique: [587, 784, 988, 1319],              // arpège plus long
      legendaire: [523, 659, 784, 1047, 1319, 1568], // fanfare céleste
    };
    const notes = suites[rarete] || suites.commune;
    const pas = rarete === "legendaire" ? 0.11 : 0.09;
    notes.forEach((f, k) => {
      this.son(ctx, f, t + k * pas, 0.9, rarete === "commune" ? 0.11 : 0.1);
      if (rarete !== "commune") this.son(ctx, f * 2, t + k * pas, 0.5, 0.025, "triangle");
    });
    // traîne scintillante pour les plus rares
    if (rarete === "epique" || rarete === "legendaire") {
      const n = rarete === "legendaire" ? 10 : 5;
      for (let k = 0; k < n; k++) this.son(ctx, 2093 + Math.random() * 1500, t + notes.length * pas + k * 0.06, 0.4, 0.03);
    }
    if (rarete === "legendaire") this.son(ctx, 262, t + notes.length * pas, 1.6, 0.08, "triangle");
  }
  /** Givrou, la créature de glace : un vent glacé, un carillon de cristal qui monte, puis un accord lumineux. */
  priseGlace() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    // souffle de vent glacé (bruit filtré qui monte)
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const x = buf.getChannelData(0);
    for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gv = ctx.createGain();
    bp.type = "bandpass"; bp.Q.value = 4; bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(5000, t + 1.5);
    gv.gain.value = 0.12; src.buffer = buf;
    src.connect(bp).connect(gv).connect(this.bruitages!);
    src.start(t);
    // carillon de cristal (cloches : partiels inharmoniques)
    [1046.5, 1318.51, 1567.98, 2093.0, 2637.02, 3135.96].forEach((f, k) => {
      const d = t + 0.15 + k * 0.1;
      this.son(ctx, f, d, 1.6, 0.07);
      this.son(ctx, f * 2.76, d, 0.6, 0.015);
    });
    // éclats de givre qui tintent
    for (let k = 0; k < 14; k++) this.son(ctx, 3000 + Math.random() * 2500, t + 0.8 + k * 0.05 + Math.random() * 0.04, 0.35, 0.025);
    // grand accord doux et lumineux (Mi majeur 9)
    [164.81, 246.94, 329.63, 415.3, 493.88, 739.99].forEach((f, k) => this.son(ctx, f, t + 0.85 + k * 0.03, 2.8, 0.05, k < 2 ? "triangle" : "sine"));
  }
  /** Objet repêché (chaussette, géode, trésor…) : un petit « plic-ploc » amusé. */
  objet() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.08);
    o.frequency.setValueAtTime(700, t + 0.12); o.frequency.exponentialRampToValueAtTime(440, t + 0.24);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    g.gain.setValueAtTime(0.1, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(this.bruitages!);
    o.start(t); o.stop(t + 0.35);
  }
  /** Éclosion d'un œuf : petit craquement puis carillon joyeux. */
  eclosion() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let k = 0; k < 3; k++) {
      const len = Math.floor(ctx.sampleRate * 0.03);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = "highpass"; f.frequency.value = 1800;
      src.buffer = buf; g.gain.value = 0.25;
      src.connect(f).connect(g).connect(this.bruitages!);
      src.start(t + k * 0.13);
    }
    [784, 988, 1175, 1568].forEach((fr, k) => this.son(ctx, fr, t + 0.45 + k * 0.08, 0.8, 0.1));
  }

  /** Petit scintillement magique, très discret (un coffre qui arrive en dérivant). */
  scintillement() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    [2093, 2637, 2349, 3136, 2794].forEach((f, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const d = t + k * 0.09;
      g.gain.setValueAtTime(0.0001, d);
      g.gain.exponentialRampToValueAtTime(0.045, d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, d + 0.7);
      o.connect(g).connect(this.bruitages!);
      o.start(d); o.stop(d + 0.75);
    });
  }
  /** Bruit sourd et doux d'un objet qui se pose sur l'îlot. */
  pose() {
    const ctx = this.pretPourEffet();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.bruitages!);
    o.start(t); o.stop(t + 0.25);
  }

  regler(r: Partial<Reglages>) {
    this.reglages = { ...this.reglages, ...r };
    if (this.ctx) this.appliquer();
    this.prevenir();
  }

  arreter() {
    if (this.minuteur) clearInterval(this.minuteur);
    this.minuteur = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.pret = false;
  }
}

export const musique = new Musique();

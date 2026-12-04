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

  private programmer() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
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
    g.connect(this.maitre!);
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
    g.connect(this.maitre!);
    g.connect(this.retard!);
    o.start(debut); o2.start(debut);
    o.stop(debut + 2.5); o2.stop(debut + 2.5);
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

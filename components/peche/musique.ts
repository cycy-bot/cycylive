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
type Reglages = { volume: number; muet: boolean };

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
    if (typeof r.volume === "number") return { volume: Math.max(0, Math.min(1, r.volume)), muet: !!r.muet };
  } catch { /* rien */ }
  return { volume: 0.55, muet: false };
}

class Musique {
  ctx: AudioContext | null = null;
  maitre: GainNode | null = null;
  echo: ConvolverNode | null = null;
  retard: DelayNode | null = null;
  reglages: Reglages = { volume: 0.55, muet: false };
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
      document.addEventListener("visibilitychange", () => this.appliquer());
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
    const actif = !this.reglages.muet && this.reglages.volume > 0 && !document.hidden;
    const v = actif ? this.reglages.volume * 0.9 : 0;
    this.maitre.gain.cancelScheduledValues(ctx.currentTime);
    this.maitre.gain.setTargetAtTime(v, ctx.currentTime, 0.6);
    if (actif && ctx.state !== "running") ctx.resume().catch(() => {});
    if (!actif) setTimeout(() => { if ((this.reglages.muet || document.hidden) && ctx.state === "running") ctx.suspend().catch(() => {}); }, 2500);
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

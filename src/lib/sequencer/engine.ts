import { playTrack } from "./drums";
import { TRACK_IDS, type Pattern, type TrackId, type TrackMutes, type TrackVolumes } from "./types";

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12;
const STEP_COUNT = 16;

export type EngineState = {
  pattern: Pattern;
  muted: TrackMutes;
  volumes: TrackVolumes;
  masterVolume: number;
  bpm: number;
  swing: number;
};

type GetState = () => EngineState;
type StepListener = (step: number) => void;

class SequencerEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private timer: number | null = null;
  private uiTimers: number[] = [];
  private nextNoteTime = 0;
  private step = 0;
  private playing = false;
  private getState: GetState = () => ({
    pattern: {
      kick: Array.from({ length: STEP_COUNT }, () => false),
      snare: Array.from({ length: STEP_COUNT }, () => false),
      hats: Array.from({ length: STEP_COUNT }, () => false),
      perc: Array.from({ length: STEP_COUNT }, () => false),
    },
    muted: { kick: false, snare: false, hats: false, perc: false },
    volumes: { kick: 0.9, snare: 0.78, hats: 0.55, perc: 0.62 },
    masterVolume: 0.85,
    bpm: 120,
    swing: 0,
  });
  private onStep: StepListener | null = null;

  attach(getState: GetState, onStep: StepListener) {
    this.getState = getState;
    this.onStep = onStep;
  }

  isPlaying() {
    return this.playing;
  }

  ensure(): AudioContext {
    if (typeof window === "undefined") {
      throw new Error("Audio is only available in the browser");
    }
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error("Web Audio is not supported");
      this.ctx = new Ctor({ latencyHint: "interactive" });
      this.master = this.ctx.createGain();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 10;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.master.gain.value = Math.pow(this.getState().masterVolume, 2);
      document.addEventListener("visibilitychange", this.onVisibility);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMasterVolume(value: number) {
    if (!this.ctx || !this.master) return;
    const gain = Math.pow(Math.min(1, Math.max(0, value)), 2);
    this.master.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.02);
  }

  preview(track: TrackId) {
    const ctx = this.ensure();
    const dest = this.compressor ?? ctx.destination;
    const { volumes, muted, masterVolume } = this.getState();
    this.setMasterVolume(masterVolume);
    if (muted[track]) return;
    const velocity = Math.pow(volumes[track], 2);
    playTrack(ctx, dest, track, ctx.currentTime + 0.01, velocity);
  }

  start() {
    const ctx = this.ensure();
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.scheduler();
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    for (const id of this.uiTimers) window.clearTimeout(id);
    this.uiTimers = [];
    this.step = 0;
    this.onStep?.(-1);
  }

  private onVisibility = () => {
    if (document.visibilityState === "visible" && this.ctx?.state === "suspended") {
      void this.ctx.resume();
    }
  };

  private scheduler = () => {
    if (!this.playing || !this.ctx) return;
    const ctx = this.ctx;
    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD) {
      this.scheduleStep(this.step, this.nextNoteTime);
      this.advance();
    }
    this.timer = window.setTimeout(this.scheduler, LOOKAHEAD_MS);
  };

  private scheduleStep(step: number, when: number) {
    if (!this.ctx) return;
    const dest = this.compressor ?? this.ctx.destination;
    const { pattern, muted, volumes, masterVolume } = this.getState();
    this.setMasterVolume(masterVolume);
    for (const id of TRACK_IDS) {
      if (!pattern[id][step] || muted[id]) continue;
      const velocity = Math.pow(volumes[id], 2);
      playTrack(this.ctx, dest, id, when, velocity);
    }
    const delay = Math.max(0, (when - this.ctx.currentTime) * 1000);
    const timer = window.setTimeout(() => {
      this.onStep?.(step);
      this.uiTimers = this.uiTimers.filter((id) => id !== timer);
    }, delay);
    this.uiTimers.push(timer);
  }

  private advance() {
    const { bpm, swing } = this.getState();
    const sixteenth = 60 / Math.max(40, bpm) / 4;
    const amount = Math.min(0.75, Math.max(0, swing));
    const isEven = this.step % 2 === 0;
    const duration = isEven ? sixteenth * (1 + amount * 0.5) : sixteenth * (1 - amount * 0.5);
    this.nextNoteTime += duration;
    this.step = (this.step + 1) % STEP_COUNT;
  }
}

let engine: SequencerEngine | null = null;

export function getEngine(): SequencerEngine {
  if (!engine) engine = new SequencerEngine();
  return engine;
}

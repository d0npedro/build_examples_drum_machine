import { create } from "zustand";
import { DEFAULT_PRESET, PRESETS, randomPattern, type PresetId } from "./patterns";
import {
  clonePattern,
  defaultMutes,
  defaultVolumes,
  emptyPattern,
  type Pattern,
  type SequencerSnapshot,
  type TrackId,
  type TrackMutes,
  type TrackVolumes,
} from "./types";

const STORAGE_KEY = "pulse-sequencer-v1";

export type SequencerStore = {
  pattern: Pattern;
  bpm: number;
  swing: number;
  volumes: TrackVolumes;
  muted: TrackMutes;
  masterVolume: number;
  playing: boolean;
  currentStep: number;
  activePreset: PresetId | "custom";
  hydrated: boolean;
  toggleStep: (track: TrackId, step: number) => void;
  setStep: (track: TrackId, step: number, on: boolean) => void;
  clear: () => void;
  randomize: () => void;
  loadPreset: (id: PresetId) => void;
  setBpm: (bpm: number) => void;
  setSwing: (swing: number) => void;
  setVolume: (track: TrackId, value: number) => void;
  toggleMute: (track: TrackId) => void;
  setMasterVolume: (value: number) => void;
  setPlaying: (playing: boolean) => void;
  setCurrentStep: (step: number) => void;
  hydrate: () => void;
  persist: () => void;
};

function snapshotFrom(state: SequencerStore): SequencerSnapshot {
  return {
    version: 1,
    pattern: clonePattern(state.pattern),
    bpm: state.bpm,
    swing: state.swing,
    volumes: { ...state.volumes },
    muted: { ...state.muted },
    masterVolume: state.masterVolume,
  };
}

export const useSequencer = create<SequencerStore>((set, get) => ({
  pattern: clonePattern(DEFAULT_PRESET.pattern),
  bpm: DEFAULT_PRESET.bpm,
  swing: DEFAULT_PRESET.swing,
  volumes: defaultVolumes(),
  muted: defaultMutes(),
  masterVolume: 0.85,
  playing: false,
  currentStep: -1,
  activePreset: DEFAULT_PRESET.id,
  hydrated: false,

  toggleStep: (track, step) => {
    set((s) => {
      const row = [...s.pattern[track]];
      row[step] = !row[step];
      return { pattern: { ...s.pattern, [track]: row }, activePreset: "custom" };
    });
    get().persist();
  },

  setStep: (track, step, on) => {
    set((s) => {
      if (s.pattern[track][step] === on) return s;
      const row = [...s.pattern[track]];
      row[step] = on;
      return { pattern: { ...s.pattern, [track]: row }, activePreset: "custom" };
    });
    get().persist();
  },

  clear: () => {
    set({ pattern: emptyPattern(), activePreset: "custom" });
    get().persist();
  },

  randomize: () => {
    set({ pattern: randomPattern(), activePreset: "custom" });
    get().persist();
  },

  loadPreset: (id) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    set({
      pattern: clonePattern(preset.pattern),
      bpm: preset.bpm,
      swing: preset.swing,
      activePreset: preset.id,
    });
    get().persist();
  },

  setBpm: (bpm) => {
    set({ bpm: Math.min(180, Math.max(60, Math.round(bpm))) });
    get().persist();
  },

  setSwing: (swing) => {
    set({ swing: Math.min(0.75, Math.max(0, swing)) });
    get().persist();
  },

  setVolume: (track, value) => {
    set((s) => ({ volumes: { ...s.volumes, [track]: Math.min(1, Math.max(0, value)) } }));
    get().persist();
  },

  toggleMute: (track) => {
    set((s) => ({ muted: { ...s.muted, [track]: !s.muted[track] } }));
    get().persist();
  },

  setMasterVolume: (value) => {
    set({ masterVolume: Math.min(1, Math.max(0, value)) });
    get().persist();
  },

  setPlaying: (playing) => set({ playing, currentStep: playing ? get().currentStep : -1 }),
  setCurrentStep: (step) => set({ currentStep: step }),

  hydrate: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        set({ hydrated: true });
        return;
      }
      const parsed = JSON.parse(raw) as SequencerSnapshot;
      if (parsed.version !== 1 || !parsed.pattern) {
        set({ hydrated: true });
        return;
      }
      set({
        pattern: clonePattern(parsed.pattern),
        bpm: parsed.bpm,
        swing: parsed.swing,
        volumes: { ...defaultVolumes(), ...parsed.volumes },
        muted: { ...defaultMutes(), ...parsed.muted },
        masterVolume: parsed.masterVolume ?? 0.85,
        activePreset: "custom",
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  persist: () => {
    if (typeof window === "undefined" || !get().hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshotFrom(get())));
    } catch {
      /* quota / private mode */
    }
  },
}));

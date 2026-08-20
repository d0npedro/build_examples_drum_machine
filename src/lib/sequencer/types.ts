export const STEP_COUNT = 16;

export const TRACK_IDS = ["kick", "snare", "hats", "perc"] as const;

export type TrackId = (typeof TRACK_IDS)[number];

export type Pattern = Record<TrackId, boolean[]>;

export type TrackVolumes = Record<TrackId, number>;

export type TrackMutes = Record<TrackId, boolean>;

export type SequencerSnapshot = {
  version: 1;
  pattern: Pattern;
  bpm: number;
  swing: number;
  volumes: TrackVolumes;
  muted: TrackMutes;
  masterVolume: number;
};

export type TrackDef = {
  id: TrackId;
  label: string;
  short: string;
};

export const TRACKS: TrackDef[] = [
  { id: "kick", label: "Kick", short: "BD" },
  { id: "snare", label: "Snare", short: "SD" },
  { id: "hats", label: "Hats", short: "HH" },
  { id: "perc", label: "Perc", short: "PC" },
];

export function emptyPattern(): Pattern {
  return {
    kick: Array.from({ length: STEP_COUNT }, () => false),
    snare: Array.from({ length: STEP_COUNT }, () => false),
    hats: Array.from({ length: STEP_COUNT }, () => false),
    perc: Array.from({ length: STEP_COUNT }, () => false),
  };
}

export function clonePattern(pattern: Pattern): Pattern {
  return {
    kick: [...pattern.kick],
    snare: [...pattern.snare],
    hats: [...pattern.hats],
    perc: [...pattern.perc],
  };
}

export function defaultVolumes(): TrackVolumes {
  return { kick: 0.9, snare: 0.78, hats: 0.55, perc: 0.62 };
}

export function defaultMutes(): TrackMutes {
  return { kick: false, snare: false, hats: false, perc: false };
}

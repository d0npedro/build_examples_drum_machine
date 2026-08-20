import { emptyPattern, type Pattern } from "./types";

function steps(...hits: number[]): boolean[] {
  const row = emptyPattern().kick;
  for (const n of hits) {
    if (n >= 1 && n <= 16) row[n - 1] = true;
  }
  return row;
}

export type PresetId = "house" | "boom" | "break" | "disco";

export type Preset = {
  id: PresetId;
  label: string;
  bpm: number;
  swing: number;
  pattern: Pattern;
};

export const PRESETS: Preset[] = [
  {
    id: "house",
    label: "House",
    bpm: 124,
    swing: 0.08,
    pattern: {
      kick: steps(1, 5, 9, 13),
      snare: steps(5, 13),
      hats: steps(1, 3, 5, 7, 9, 11, 13, 15),
      perc: steps(3, 7, 11, 16),
    },
  },
  {
    id: "boom",
    label: "Boom Bap",
    bpm: 92,
    swing: 0.42,
    pattern: {
      kick: steps(1, 8, 11),
      snare: steps(5, 13, 16),
      hats: steps(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      perc: steps(4, 10, 14),
    },
  },
  {
    id: "break",
    label: "Break",
    bpm: 136,
    swing: 0.12,
    pattern: {
      kick: steps(1, 3, 8, 10, 11),
      snare: steps(5, 7, 13, 15),
      hats: steps(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16),
      perc: steps(6, 12, 16),
    },
  },
  {
    id: "disco",
    label: "Disco",
    bpm: 118,
    swing: 0,
    pattern: {
      kick: steps(1, 5, 9, 13),
      snare: steps(5, 13),
      hats: steps(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16),
      perc: steps(3, 7, 11, 15),
    },
  },
];

export const DEFAULT_PRESET = PRESETS[0]!;

const DENSITY: Record<keyof Pattern, number> = {
  kick: 0.28,
  snare: 0.2,
  hats: 0.58,
  perc: 0.18,
};

export function randomPattern(): Pattern {
  const next = emptyPattern();
  (Object.keys(DENSITY) as (keyof Pattern)[]).forEach((id) => {
    const density = DENSITY[id];
    next[id] = next[id].map((_, i) => {
      if (id === "kick" && i === 0) return true;
      if (id === "hats" && i % 2 === 0) return Math.random() < 0.85;
      return Math.random() < density;
    });
  });
  return next;
}

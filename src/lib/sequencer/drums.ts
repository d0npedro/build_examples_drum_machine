import type { TrackId } from "./types";

let noiseBuffer: AudioBuffer | null = null;

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function disconnectLater(nodes: AudioNode[], when: number, ctx: AudioContext) {
  const ms = Math.max(50, (when - ctx.currentTime) * 1000 + 80);
  window.setTimeout(() => {
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        /* already gone */
      }
    }
  }, ms);
}

function envGain(
  ctx: AudioContext,
  when: number,
  peak: number,
  attack: number,
  decay: number,
): GainNode {
  const gain = ctx.createGain();
  const safePeak = Math.max(0.0001, peak);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(safePeak, when + Math.max(0.001, attack));
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
  return gain;
}

export function playKick(ctx: AudioContext, dest: AudioNode, when: number, velocity: number) {
  const osc = ctx.createOscillator();
  const click = ctx.createOscillator();
  const body = envGain(ctx, when, 0.95 * velocity, 0.004, 0.42);
  const clickGain = envGain(ctx, when, 0.28 * velocity, 0.001, 0.028);

  osc.type = "sine";
  osc.frequency.setValueAtTime(168, when);
  osc.frequency.exponentialRampToValueAtTime(48, when + 0.07);
  osc.frequency.exponentialRampToValueAtTime(32, when + 0.28);

  click.type = "square";
  click.frequency.setValueAtTime(86, when);
  click.frequency.exponentialRampToValueAtTime(28, when + 0.02);

  osc.connect(body).connect(dest);
  click.connect(clickGain).connect(dest);
  osc.start(when);
  click.start(when);
  osc.stop(when + 0.5);
  click.stop(when + 0.05);
  disconnectLater([osc, click, body, clickGain], when + 0.55, ctx);
}

export function playSnare(ctx: AudioContext, dest: AudioNode, when: number, velocity: number) {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(1800, when);
  band.Q.setValueAtTime(0.9, when);
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.setValueAtTime(700, when);
  const noiseGain = envGain(ctx, when, 0.55 * velocity, 0.002, 0.18);

  const tone = ctx.createOscillator();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(196, when);
  tone.frequency.exponentialRampToValueAtTime(140, when + 0.08);
  const toneGain = envGain(ctx, when, 0.32 * velocity, 0.002, 0.12);

  noise.connect(band).connect(high).connect(noiseGain).connect(dest);
  tone.connect(toneGain).connect(dest);
  noise.start(when);
  noise.stop(when + 0.25);
  tone.start(when);
  tone.stop(when + 0.18);
  disconnectLater([noise, band, high, noiseGain, tone, toneGain], when + 0.3, ctx);
}

export function playHats(ctx: AudioContext, dest: AudioNode, when: number, velocity: number) {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  const hipass = ctx.createBiquadFilter();
  hipass.type = "highpass";
  hipass.frequency.setValueAtTime(7200, when);
  hipass.Q.setValueAtTime(0.7, when);
  const peak = ctx.createBiquadFilter();
  peak.type = "peaking";
  peak.frequency.setValueAtTime(9800, when);
  peak.gain.setValueAtTime(6, when);
  const gain = envGain(ctx, when, 0.28 * velocity, 0.001, 0.045);

  noise.connect(hipass).connect(peak).connect(gain).connect(dest);
  noise.start(when);
  noise.stop(when + 0.08);
  disconnectLater([noise, hipass, peak, gain], when + 0.12, ctx);
}

export function playPerc(ctx: AudioContext, dest: AudioNode, when: number, velocity: number) {
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = "square";
  b.type = "square";
  a.frequency.setValueAtTime(845, when);
  b.frequency.setValueAtTime(557, when);
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(720, when);
  band.Q.setValueAtTime(4.2, when);
  const gain = envGain(ctx, when, 0.34 * velocity, 0.001, 0.16);

  const mix = ctx.createGain();
  mix.gain.value = 0.5;
  a.connect(mix);
  b.connect(mix);
  mix.connect(band).connect(gain).connect(dest);
  a.start(when);
  b.start(when);
  a.stop(when + 0.22);
  b.stop(when + 0.22);
  disconnectLater([a, b, mix, band, gain], when + 0.28, ctx);
}

const VOICES: Record<TrackId, typeof playKick> = {
  kick: playKick,
  snare: playSnare,
  hats: playHats,
  perc: playPerc,
};

export function playTrack(
  ctx: AudioContext,
  dest: AudioNode,
  track: TrackId,
  when: number,
  velocity: number,
) {
  VOICES[track](ctx, dest, when, velocity);
}

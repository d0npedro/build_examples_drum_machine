import { useCallback, useRef } from "react";
import { VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { getEngine } from "@/lib/sequencer/engine";
import { useSequencer } from "@/lib/sequencer/store";
import { STEP_COUNT, TRACKS, type TrackId } from "@/lib/sequencer/types";
import { cn } from "@/lib/utils";

export function StepGrid() {
  const pattern = useSequencer((s) => s.pattern);
  const currentStep = useSequencer((s) => s.currentStep);
  const muted = useSequencer((s) => s.muted);
  const volumes = useSequencer((s) => s.volumes);
  const playing = useSequencer((s) => s.playing);
  const setStep = useSequencer((s) => s.setStep);
  const toggleMute = useSequencer((s) => s.toggleMute);
  const setVolume = useSequencer((s) => s.setVolume);

  const paint = useRef<{ on: boolean } | null>(null);

  const onPointerDown = useCallback(
    (track: TrackId, step: number) => {
      const next = !pattern[track][step];
      paint.current = { on: next };
      setStep(track, step, next);
      if (next && !muted[track]) {
        getEngine().preview(track);
      }
    },
    [muted, pattern, setStep],
  );

  const onPointerEnter = useCallback(
    (track: TrackId, step: number, buttons: number) => {
      if (!paint.current || buttons === 0) return;
      setStep(track, step, paint.current.on);
    },
    [setStep],
  );

  const endPaint = useCallback(() => {
    paint.current = null;
  }, []);

  return (
    <div className="relative">
      <div
        className="overflow-x-auto overscroll-x-contain rounded-xl bg-surface p-3 md:p-5"
        onPointerUp={endPaint}
        onPointerCancel={endPaint}
        onPointerLeave={endPaint}
      >
        <div className="grid min-w-steps grid-cols-sequencer gap-x-1 gap-y-2">
          <div className="track-label" />
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <div
              key={`n-${i}`}
              className={cn(
                "pb-1 text-center font-mono text-xs tabular-nums tracking-wide",
                i % 4 === 0 ? "text-muted" : "text-muted/50",
                playing && currentStep === i && "text-fg",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </div>
          ))}

          {TRACKS.map((track) => (
            <TrackRow
              key={track.id}
              id={track.id}
              label={track.label}
              short={track.short}
              row={pattern[track.id]}
              currentStep={currentStep}
              playing={playing}
              muted={muted[track.id]}
              volume={volumes[track.id]}
              onPointerDown={onPointerDown}
              onPointerEnter={onPointerEnter}
              onMute={() => toggleMute(track.id)}
              onVolume={(v) => setVolume(track.id, v)}
              onPreview={() => {
                if (!muted[track.id]) getEngine().preview(track.id);
              }}
            />
          ))}
        </div>
      </div>
      <div
        className="pointer-events-none absolute inset-y-3 right-0 w-8 rounded-r-xl bg-linear-to-l from-surface to-transparent md:hidden"
        aria-hidden="true"
      />
    </div>
  );
}

function TrackRow({
  id,
  label,
  short,
  row,
  currentStep,
  playing,
  muted,
  volume,
  onPointerDown,
  onPointerEnter,
  onMute,
  onVolume,
  onPreview,
}: {
  id: TrackId;
  label: string;
  short: string;
  row: boolean[];
  currentStep: number;
  playing: boolean;
  muted: boolean;
  volume: number;
  onPointerDown: (track: TrackId, step: number) => void;
  onPointerEnter: (track: TrackId, step: number, buttons: number) => void;
  onMute: () => void;
  onVolume: (value: number) => void;
  onPreview: () => void;
}) {
  return (
    <>
      <div className="track-label flex flex-col justify-center gap-1 pr-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onMute}
            aria-pressed={muted}
            aria-label={muted ? `Unmute ${label}` : `Mute ${label}`}
            className={cn(
              "grid size-9 place-items-center rounded-md border text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-press md:size-8",
              muted
                ? "border-fg/25 bg-fg text-bg"
                : "border-border bg-transparent text-muted hover:text-fg",
            )}
          >
            {muted ? <VolumeX className="size-3.5" strokeWidth={2} /> : short}
          </button>
          <button
            type="button"
            onClick={onPreview}
            className="min-h-8 text-left text-sm font-medium tracking-wide text-fg transition-opacity duration-150 hover:opacity-80"
          >
            {label}
          </button>
        </div>
        <Slider
          className="h-6 w-full max-w-24"
          value={volume}
          onValueChange={onVolume}
          aria-label={`${label} volume`}
        />
      </div>
      {row.map((on, step) => {
        const isPlayhead = playing && currentStep === step;
        const isDownbeat = step % 4 === 0;
        return (
          <button
            key={`${id}-${step}`}
            type="button"
            aria-pressed={on}
            aria-label={`${label} step ${step + 1}${on ? " on" : " off"}`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              onPointerDown(id, step);
            }}
            onPointerEnter={(e) => onPointerEnter(id, step, e.buttons)}
            className={cn(
              "step-pad",
              on && "is-on",
              isPlayhead && "is-playhead",
              isDownbeat && !on && "is-downbeat",
              muted && "opacity-40",
            )}
          />
        );
      })}
    </>
  );
}

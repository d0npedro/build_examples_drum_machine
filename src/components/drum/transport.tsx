import { type ReactNode } from "react";
import { Pause, Play, Shuffle, Trash2, Volume2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { PRESETS } from "@/lib/sequencer/patterns";
import { useSequencer } from "@/lib/sequencer/store";
import { cn } from "@/lib/utils";

export function Transport({
  onTogglePlay,
}: {
  onTogglePlay: () => void;
}) {
  const playing = useSequencer((s) => s.playing);
  const bpm = useSequencer((s) => s.bpm);
  const swing = useSequencer((s) => s.swing);
  const masterVolume = useSequencer((s) => s.masterVolume);
  const activePreset = useSequencer((s) => s.activePreset);
  const setBpm = useSequencer((s) => s.setBpm);
  const setSwing = useSequencer((s) => s.setSwing);
  const setMasterVolume = useSequencer((s) => s.setMasterVolume);
  const clear = useSequencer((s) => s.clear);
  const randomize = useSequencer((s) => s.randomize);
  const loadPreset = useSequencer((s) => s.loadPreset);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-pressed={playing}
          className={cn(
            "relative flex h-14 w-full items-center justify-center gap-2.5 rounded-xl px-6 md:w-auto md:min-w-36",
            "bg-fg text-bg font-medium tracking-wide",
            "transition-[transform,opacity] duration-150 ease-out",
            "hover:opacity-90 active:scale-press",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          )}
        >
          <span className="relative size-5">
            <span
              className={cn(
                "absolute inset-0 grid place-items-center transition-[opacity,transform,filter] duration-300 ease-soft",
                playing ? "scale-100 opacity-100 blur-none" : "scale-icon-out opacity-0 blur-sm",
              )}
            >
              <Pause className="size-5" fill="currentColor" strokeWidth={0} />
            </span>
            <span
              className={cn(
                "absolute inset-0 grid place-items-center transition-[opacity,transform,filter] duration-300 ease-soft",
                playing ? "scale-icon-out opacity-0 blur-sm" : "scale-100 opacity-100 blur-none",
              )}
            >
              <Play className="size-5" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
          <span className="tabular-nums">{playing ? "Stop" : "Play"}</span>
        </button>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:flex md:flex-1 md:flex-wrap md:items-end md:gap-6">
          <Control label="Tempo" value={`${bpm}`} unit="BPM">
            <Slider
              className="w-full md:w-52"
              min={60}
              max={180}
              step={1}
              value={bpm}
              onValueChange={setBpm}
              aria-label="Tempo"
            />
          </Control>

          <Control label="Swing" value={`${Math.round(swing * 100)}`} unit="%">
            <Slider
              className="w-full md:w-40"
              min={0}
              max={0.75}
              step={0.01}
              value={swing}
              onValueChange={setSwing}
              aria-label="Swing"
            />
          </Control>

          <Control
            label="Master"
            value={`${Math.round(masterVolume * 100)}`}
            unit="%"
            icon={<Volume2 className="size-3.5 text-muted" strokeWidth={2} />}
          >
            <Slider
              className="w-full md:w-36"
              value={masterVolume}
              onValueChange={setMasterVolume}
              aria-label="Master volume"
            />
          </Control>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <GhostButton onClick={clear} icon={<Trash2 className="size-3.5" strokeWidth={2} />}>
          Clear
        </GhostButton>
        <GhostButton onClick={randomize} icon={<Shuffle className="size-3.5" strokeWidth={2} />}>
          Random
        </GhostButton>
        <span className="mx-1 hidden h-4 w-px bg-border sm:block" />
        {PRESETS.map((preset) => (
          <GhostButton
            key={preset.id}
            onClick={() => loadPreset(preset.id)}
            active={activePreset === preset.id}
          >
            {preset.label}
          </GhostButton>
        ))}
      </div>
    </div>
  );
}

function Control({
  label,
  value,
  unit,
  icon,
  children,
}: {
  label: string;
  value: string;
  unit: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted uppercase">
          {icon}
          {label}
        </span>
        <span className="font-mono text-sm tabular-nums text-fg">
          {value}
          <span className="ml-1 text-muted">{unit}</span>
        </span>
      </div>
      {children}
    </div>
  );
}

function GhostButton({
  children,
  onClick,
  icon,
  active = false,
}: {
  children: ReactNode;
  onClick: () => void;
  icon?: ReactNode;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium",
        "transition-[color,background-color,border-color,transform] duration-150 ease-out",
        "active:scale-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/40",
        active
          ? "border-fg/30 bg-fg text-bg"
          : "border-border bg-transparent text-fg hover:border-fg/25 hover:bg-surface",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

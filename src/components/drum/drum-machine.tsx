import { useCallback, useEffect } from "react";
import { getEngine } from "@/lib/sequencer/engine";
import { useSequencer } from "@/lib/sequencer/store";
import { StepGrid } from "./step-grid";
import { Transport } from "./transport";

export function DrumMachine() {
  const hydrate = useSequencer((s) => s.hydrate);
  const setPlaying = useSequencer((s) => s.setPlaying);
  const setCurrentStep = useSequencer((s) => s.setCurrentStep);
  const setMasterVolume = useSequencer((s) => s.setMasterVolume);
  const playing = useSequencer((s) => s.playing);
  const masterVolume = useSequencer((s) => s.masterVolume);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const engine = getEngine();
    engine.attach(
      () => {
        const s = useSequencer.getState();
        return {
          pattern: s.pattern,
          muted: s.muted,
          volumes: s.volumes,
          masterVolume: s.masterVolume,
          bpm: s.bpm,
          swing: s.swing,
        };
      },
      (step) => setCurrentStep(step),
    );
  }, [setCurrentStep]);

  useEffect(() => {
    getEngine().setMasterVolume(masterVolume);
  }, [masterVolume]);

  const togglePlay = useCallback(() => {
    const engine = getEngine();
    engine.ensure();
    const next = !useSequencer.getState().playing;
    if (next) {
      engine.start();
      setPlaying(true);
    } else {
      engine.stop();
      setPlaying(false);
    }
  }, [setPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.isContentEditable)) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay]);

  useEffect(() => {
    return () => {
      getEngine().stop();
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 md:gap-10 md:px-8 md:py-12">
        <header className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-3 md:gap-4">
            <MoonMark className="size-10 shrink-0 text-fg md:size-12" />
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-3xl font-semibold leading-[0.95] tracking-tight text-fg md:text-5xl">
                Pedda
                <span className="text-muted"> vom Mond</span>
              </h1>
              <p className="text-xs font-medium tracking-[0.22em] text-muted uppercase">
                Pulse · Drum Machine
              </p>
            </div>
          </div>
          <p className="hidden max-w-xs text-right text-sm leading-relaxed text-muted sm:block">
            Sixteen steps. Four voices. From the moon.
          </p>
        </header>

        <Transport onTogglePlay={togglePlay} />
        <StepGrid />

        <footer className="flex flex-wrap items-center justify-between gap-2 pb-[env(safe-area-inset-bottom)] text-xs text-muted">
          <p>
            {playing ? "Running" : "Stopped"}
            <span className="mx-2 text-border">/</span>
            Space to play
            <span className="mx-2 text-border sm:hidden">/</span>
            <span className="sm:hidden">swipe the grid</span>
          </p>
          <p className="hidden sm:block">Pedda vom Mond</p>
        </footer>
      </main>
    </div>
  );
}

function MoonMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M22 8A10 10 0 1 0 22 24 8 8 0 1 1 22 8z"
      />
    </svg>
  );
}

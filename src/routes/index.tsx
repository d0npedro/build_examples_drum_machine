import { createFileRoute } from "@tanstack/react-router";
import { DrumMachine } from "@/components/drum/drum-machine";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <DrumMachine />;
}

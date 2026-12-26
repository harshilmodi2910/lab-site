// Starts the 3D world once, and hands the same one to every page after that.
import { isStepDone, type Step } from "./progress";
import type { World, WorldStop } from "./world";

/** What the page knows about each project, before its ticked steps are looked up. */
export type StopData = Omit<WorldStop, "steps" | "names"> & { steps: Step[]; finished: boolean };

/** Sent when a tower is clicked. A page can cancel it to do something else than open the project. */
export const PICK_EVENT = "world-pick";
export const HOVER_EVENT = "world-hover";
/** Sent when the world opens in its window, and when the window's arrows ask for another stop. */
export const OPEN_EVENT = "world-open";
export const STEP_EVENT = "world-step";

/** What a click hits. The plate is -1 unless one tower is shown alone. */
export type Pick = WorldStop & { plate: number };

/** Below this the world would crowd out the words, so it opens in a window. The roadmap needs more room for its list. */
export const isSmall = () => innerWidth < (document.querySelector("roadmap-model") ? 1000 : 900);

let loading: Promise<World | undefined> | undefined;
let data: StopData[] = [];

const stepsOf = ({ id, steps, finished }: StopData) =>
  steps.length ? steps.map((step) => finished || isStepDone(id, step)) : [finished];

/** Resolves to nothing when the browser has no WebGL. Pages then show their flat drawings. */
export function loadWorld(): Promise<World | undefined> {
  loading ??= start(document.querySelector<HTMLElement>("plan-world")!);
  return loading;
}

async function start(host: HTMLElement): Promise<World | undefined> {
  try {
    data = JSON.parse(host.querySelector(".data")!.textContent!) as StopData[];
    const { createWorld } = await import("./world");
    const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const stage = host.querySelector<HTMLElement>(".stage")!;
    const world = createWorld(stage, {
      stops: data.map((stop) => ({ ...stop, steps: stepsOf(stop), names: stop.steps.map((step) => step.text) })),
      colors: { background: token("--bg"), text: token("--text"), done: token("--signal"), active: token("--amber") },
      sharp: matchMedia("(min-width: 1000px)").matches,
      still: matchMedia("(prefers-reduced-motion: reduce)").matches,
      onPick: (stop, plate) => document.dispatchEvent(new CustomEvent<Pick>(PICK_EVENT, { detail: { ...stop, plate }, cancelable: true })),
      onHover: (stop) => document.dispatchEvent(new CustomEvent(HOVER_EVENT, { detail: stop })),
    });
    world.resize();
    new ResizeObserver(() => world.resize()).observe(stage);
    host.dataset.state = "on";
    return world;
  } catch (error) {
    console.warn("The 3D view isn't available:", error);
    host.dataset.state = "off";
    return undefined;
  }
}

/** Brings the towers up to date after a step is ticked. */
export async function refreshSteps(): Promise<void> {
  const world = await loading;
  for (const stop of data) world?.setSteps(stop.id, stepsOf(stop));
}

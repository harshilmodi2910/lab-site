// Step checkboxes, saved in this browser. The project files stay the source of
// truth, so only the steps that differ from their file are stored.
export interface Step {
  text: string;
  done: boolean;
}

type Saved = Record<string, Record<string, boolean>>; // project id, then step text

const KEY = "hm-labs:steps";
export const PROGRESS_EVENT = "hm-labs:progress";

function read(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved;
  } catch {
    return {}; // storage is blocked or holds something unreadable
  }
}

export function isStepDone(projectId: string, step: Step): boolean {
  return read()[projectId]?.[step.text] ?? step.done;
}

/** Saves one step. Returns false if the browser wouldn't store it. */
export function setStepDone(projectId: string, step: Step, done: boolean): boolean {
  const saved = read();
  const project = (saved[projectId] ??= {});
  if (done === step.done) delete project[step.text];
  else project[step.text] = done;
  if (Object.keys(project).length === 0) delete saved[projectId];

  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
  return true;
}

/** Forgets saved steps that now match their project file. */
export function dropMatching(projects: { id: string; steps: Step[] }[]): void {
  const saved = read();
  for (const { id, steps } of projects) {
    if (!saved[id]) continue;
    for (const step of steps) if (saved[id][step.text] === step.done) delete saved[id][step.text];
    if (Object.keys(saved[id]).length === 0) delete saved[id];
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Nothing to tidy if storage is blocked.
  }
}

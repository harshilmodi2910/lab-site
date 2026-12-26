// Carries a project's tower from one page to the next: from a card into the project
// page, back again, or from one project to its neighbor.
import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from "astro:transitions/client";

const NAME = "tower";
const slugOf = (url: URL) => /^\/projects\/([^/]+)/.exec(url.pathname)?.[1];

let slugs: string[] = [];
let named: HTMLElement | undefined;

function setName(tower?: HTMLElement): void {
  if (named) named.style.viewTransitionName = "";
  named = tower;
  if (tower) tower.style.viewTransitionName = NAME;
}

const towersOf = (root: ParentNode, slug: string) => [...root.querySelectorAll<HTMLElement>(`[data-tower="${CSS.escape(slug)}"]`)];

/** The first tower that's on the screen, so nothing flies in from outside it. */
const visible = () =>
  slugs
    .flatMap((slug) => towersOf(document, slug))
    .find((tower) => {
      const { top, bottom, width } = tower.getBoundingClientRect();
      return width > 0 && bottom > 64 && top < innerHeight;
    });

export function setUpPageMotion(): void {
  document.addEventListener("astro:before-preparation", (event) => {
    const { to, from, sourceElement } = event as TransitionBeforePreparationEvent;
    slugs = [slugOf(to), slugOf(from)].filter((slug) => slug !== undefined);
    if (to.pathname === from.pathname) slugs = [];
    const holder = sourceElement?.closest("article, mission-card, a");
    setName((slugs[0] && holder ? towersOf(holder, slugs[0])[0] : undefined) ?? visible());
  });
  document.addEventListener("astro:before-swap", (event) => {
    void (event as TransitionBeforeSwapEvent).viewTransition.finished.finally(() => setName());
  });
  document.addEventListener("astro:after-swap", () => {
    named = undefined; // it left with the old page
    setName(visible());
  });
}

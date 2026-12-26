// Scroll reveals: anything marked data-reveal fades in and rises 12px, once.
// Only items below the screen are hidden first, so nothing flashes on load and
// the page is complete without JavaScript.
const STAGGER = 40;

export function setUpReveals(): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // The observer reports every item once at the start, with its place. Asking each item
  // for its place instead would hold up the page change on a phone.
  const waiting = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    let shown = 0;
    for (const { target, isIntersecting, boundingClientRect: box } of entries) {
      const item = target as HTMLElement;
      if (!waiting.has(item)) {
        // An item in a part of the page that isn't drawn yet has no size.
        if (!isIntersecting && (box.top >= innerHeight || !box.width)) {
          item.style.opacity = "0";
          waiting.add(item);
        } else {
          observer.unobserve(item);
        }
        continue;
      }
      if (!isIntersecting) continue;
      observer.unobserve(item);
      item.style.opacity = "";
      item.animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 500,
          delay: Math.min(shown++, 8) * STAGGER,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "backwards",
        },
      );
    }
  });

  for (const item of document.querySelectorAll("[data-reveal]")) observer.observe(item);
  document.addEventListener("astro:before-swap", () => observer.disconnect(), { once: true });
}

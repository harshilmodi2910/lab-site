// Scroll reveals: anything marked data-reveal fades in and rises 12px, once.
// Only items below the screen are hidden first, so nothing flashes on load and
// the page is complete without JavaScript.
const STAGGER = 40;

export function setUpReveals(): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries
      .filter((entry) => entry.isIntersecting)
      .forEach((entry, i) => {
        const item = entry.target as HTMLElement;
        observer.unobserve(item);
        item.style.opacity = "";
        item.animate(
          [
            { opacity: 0, transform: "translateY(12px)" },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 500,
            delay: Math.min(i, 8) * STAGGER,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "backwards",
          },
        );
      });
  });

  for (const item of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
    if (item.getBoundingClientRect().top < innerHeight) continue;
    item.style.opacity = "0";
    observer.observe(item);
  }
  document.addEventListener("astro:before-swap", () => observer.disconnect(), { once: true });
}

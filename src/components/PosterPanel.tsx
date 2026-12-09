import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IMAGES } from "../config/images.gen";
import { PANEL_HOLD, type PANELS } from "../config/vice";
import { decodeAhead } from "../lib/decodeAhead";
import { page } from "../state/page";
import { IconCheck } from "./ui/Icons";
import { Picture } from "./ui/Picture";

gsap.registerPlugin(ScrollTrigger);

type Panel = (typeof PANELS)[number];

/**
 * Full-screen painted poster. The section is pulled up 100svh over the previous
 * one, so it wipes in over it while that one is still stuck to the screen;
 * the image counter-moves during the wipe, which reads as a reveal rather than
 * a slide. While stuck: slow Ken Burns zoom and the headline slides in.
 * Transform + opacity only, no GSAP pin (CSS sticky).
 */
export function PosterPanel({ panel, index }: { panel: Panel; index: number }) {
  const root = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const kb = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const reduced = page.reducedMotion;
  const from = panel.side === "left" ? -1 : 1;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      decodeAhead(el);
      if (reduced) {
        gsap.from([title.current, rest.current], {
          opacity: 0,
          duration: 0.8,
          stagger: 0.1,
          scrollTrigger: {
            trigger: el,
            start: "top 40%",
            toggleActions: "play none none reverse",
          },
        });
        return;
      }
      const scrub = page.mobile ? true : 0.5;
      // the wipe: image counter-moves while the panel rises over the previous one
      gsap.fromTo(
        inner.current,
        { yPercent: -45 },
        {
          yPercent: 0,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "top top",
            scrub,
          },
        },
      );
      // Ken Burns: zooms OUT to the full picture (1.06 → 1) as the panel arrives,
      // then stays at exactly 1 while it holds
      gsap.fromTo(
        kb.current,
        { scale: 1.06 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "top top",
            scrub,
          },
        },
      );
      // headline slides in from its side, then the text
      gsap
        .timeline({
          scrollTrigger: {
            trigger: el,
            start: "top 55%",
            end: "top 5%",
            scrub,
          },
        })
        .fromTo(
          title.current,
          { xPercent: from * 60, opacity: 0 },
          { xPercent: 0, opacity: 1, ease: "power3.out", duration: 1 },
        )
        .fromTo(
          rest.current,
          { y: 40, opacity: 0 },
          { y: 0, opacity: 1, ease: "power2.out", duration: 0.6 },
          0.45,
        );
      // darken while the next section wipes over it
      gsap.fromTo(
        dim.current,
        { opacity: 0 },
        {
          opacity: 0.7,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "bottom 200%",
            end: "bottom bottom",
            scrub,
          },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [reduced, from]);

  const img = IMAGES[panel.image];
  const ar = img.width / img.height;
  // portrait: full-bleed cover, the height drives the width; landscape: a card ≤ 46vw wide
  const sizes = "(orientation: portrait) 100vw, 56vw";
  const side = panel.side;
  return (
    <section
      id={panel.id}
      ref={root}
      tabIndex={-1}
      aria-labelledby={`${panel.id}-title`}
      className="relative outline-none"
      style={{
        // 100svh wipe-in + a hold with everything readable + 100svh while the next one wipes over it
        height: reduced ? undefined : `${200 + PANEL_HOLD}svh`,
        marginTop: reduced ? undefined : "-100svh",
        zIndex: 2 + index,
      }}
    >
      <div
        className={`art-stage ${reduced ? "relative min-h-[100svh]" : "sticky top-0 h-[100svh]"} overflow-hidden bg-night`}
        data-side={side === "left" ? "left" : "right"}
        style={{ "--ar": ar } as React.CSSProperties}
      >
        <div ref={inner} className="absolute inset-0 will-change-transform">
          {/* the scene lighting up the page */}
          <div className="art-glow" aria-hidden="true" />
          {/* the whole art, edges faded into the night (see .art-box) */}
          <div className="art-box">
            <div className="art-fade">
              <div ref={kb} className="h-full w-full will-change-transform">
                <Picture img={img} alt={panel.imageAlt} sizes={sizes} />
              </div>
            </div>
          </div>
        </div>

        <div
          // phones: below the art (text may sit on its faded bottom edge); wide: left column
          className="art-copy relative flex h-full min-h-[100svh] flex-col justify-end px-8 pb-[max(2.5rem,6svh)] landscape:justify-center landscape:pb-0"
        >
          <p className="kicker text-orange">{panel.kicker}</p>
          <h2
            ref={title}
            id={`${panel.id}-title`}
            className="display mt-3 text-[min(15vw,4.5rem)] will-change-transform landscape:text-[clamp(3rem,6vw,8rem)]"
          >
            <span className="grad-text">{panel.title}</span>
          </h2>
          <div ref={rest} className="max-w-md">
            <p className="mt-5 text-base leading-7 text-fg [text-shadow:0_1px_14px_rgb(18_10_26/0.9)] sm:text-lg sm:leading-8">
              {panel.body}
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {panel.points.map((p) => (
                <li
                  key={p}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-night/85 px-3.5 py-1.5 text-[0.8125rem] font-medium text-fg"
                >
                  <IconCheck className="h-3.5 w-3.5 text-pink" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          ref={dim}
          className="pointer-events-none absolute inset-0 bg-night opacity-0"
        />
      </div>
    </section>
  );
}

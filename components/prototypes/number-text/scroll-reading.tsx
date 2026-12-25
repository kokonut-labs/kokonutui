"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { clamp } from "./shared";

// Width of the soft edge between lit and unlit text, in em.
const SOFT = 3;

/**
 * A paragraph that lights up along the line, at the height you read at. The
 * edge moves letter by letter, so it reads as light and not as a list of
 * words switching on.
 */
export function ReadingLight({
  children,
  root,
  /** Where the light sits in the viewport at the start and at the end. */
  line = [0.36, 0.66],
  className,
}: {
  children: ReactNode;
  root: React.RefObject<HTMLElement | null>;
  line?: [start: number, end: number];
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [from, to] = line;

  useEffect(() => {
    const el = ref.current;
    const scroller = root.current;
    if (!(el && scroller)) {
      return;
    }
    const parts = Array.from(el.querySelectorAll<HTMLElement>("[data-w]"));
    let rows: {
      top: number;
      height: number;
      items: [HTMLElement, number][];
    }[] = [];
    let width = 0;
    let soft = 0;
    let raf = 0;

    const paint = () => {
      raf = 0;
      const y = scroller.scrollTop;
      const room = scroller.clientHeight;
      const p = clamp(y / Math.max(1, scroller.scrollHeight - room));
      const at = y + room * (from + (to - from) * p);
      for (const row of rows) {
        const lit = clamp((at - row.top) / row.height);
        const edge = lit * (width + soft) - soft;
        for (const [node, x] of row.items) {
          node.style.setProperty("--x", `${(edge - x).toFixed(1)}px`);
        }
      }
    };
    const measure = () => {
      const base = el.getBoundingClientRect();
      const top =
        base.top + scroller.scrollTop - scroller.getBoundingClientRect().top;
      const style = getComputedStyle(el);
      const lineHeight = Number.parseFloat(style.lineHeight);
      width = base.width;
      soft = Number.parseFloat(style.fontSize) * SOFT;
      const byLine = new Map<number, [HTMLElement, number][]>();
      for (const node of parts) {
        const r = node.getBoundingClientRect();
        const index = Math.floor(
          (r.top + r.height / 2 - base.top) / lineHeight
        );
        const items = byLine.get(index) ?? [];
        items.push([node, r.left - base.left]);
        byLine.set(index, items);
      }
      rows = [...byLine].map(([i, items]) => ({
        top: top + i * lineHeight,
        height: lineHeight,
        items,
      }));
      paint();
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(paint);
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scroller.removeEventListener("scroll", onScroll);
    };
  }, [root, from, to]);

  return (
    <p
      className={cn(
        "[--dim:var(--color-zinc-300)] [--lit:var(--color-zinc-900)] dark:[--dim:var(--color-zinc-700)] dark:[--lit:#fff]",
        className
      )}
      ref={ref}
    >
      {children}
    </p>
  );
}

function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the words never reorder
    <span key={i}>
      <span
        className="bg-clip-text text-transparent"
        data-w
        style={{
          backgroundImage: `linear-gradient(90deg, var(--lit) var(--x, 0px), var(--dim) calc(var(--x, 0px) + ${SOFT}em))`,
        }}
      >
        {word}
      </span>{" "}
    </span>
  ));
}

function Picture({ id, alt }: { id: string; alt: string }) {
  return (
    <>
      <span
        className="relative mx-[0.08em] inline-block h-[0.78em] w-[1.75em] overflow-hidden rounded-full bg-(--dim) align-[-0.06em]"
        data-w
      >
        {/* biome-ignore lint/performance/noImgElement: prototype */}
        <img
          alt={alt}
          className="absolute inset-0 size-full object-cover"
          height={120}
          src={`https://images.unsplash.com/${id}?w=240&h=120&fit=crop&q=80`}
          style={{
            maskImage: `linear-gradient(90deg, #000 var(--x, 0px), transparent calc(var(--x, 0px) + ${SOFT}em))`,
          }}
          width={240}
        />
      </span>{" "}
    </>
  );
}

export default function ReadingLightDemo() {
  const root = useRef<HTMLDivElement>(null);
  return (
    <section
      aria-label="Scroll to read"
      className="h-[540px] w-full overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,#000_90px,#000_calc(100%-90px),transparent)]"
      ref={root}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs keyboard focus
      tabIndex={0}
    >
      <div className="mx-auto max-w-[660px] px-5 pt-[145px] pb-[165px]">
        <ReadingLight
          className="font-semibold text-[30px] leading-[1.28] tracking-[-0.03em] sm:text-[42px]"
          root={root}
        >
          <Words>We make bags for people who leave early. One for</Words>
          <Picture alt="Mountains" id="photo-1506905925346-21bda4d32df4" />
          <Words>
            the first train out, one for a week with no plan, and one small
            enough to forget
          </Words>
          <Picture alt="A lake at dawn" id="photo-1501785888041-af3ef285b470" />
          <Words>
            you are carrying it. Every seam is sewn twice, by hand, in one
            workshop. Bring it back in ten years
          </Words>
          <Picture alt="A valley" id="photo-1469474968028-56623f02e42e" />
          <Words>and we will sew it again.</Words>
        </ReadingLight>
      </div>
    </section>
  );
}

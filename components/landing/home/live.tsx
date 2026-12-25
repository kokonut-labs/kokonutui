"use client";

import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * The components that run live on the homepage (and in the OG lab frames),
 * each loaded on demand. Every entry renders the docs demo, so what you try
 * here is what the docs show and what the CLI installs; the few props set
 * here only tune it for the page.
 */
export interface LiveEntry {
  Component: LazyExoticComponent<ComponentType>;
  /** Starts fetching its code now, so it's there by the time it renders. */
  preload: () => void;
}

function live<M extends { default: unknown }>(
  load: () => Promise<M>,
  render: (mod: M) => ReactNode
): LiveEntry {
  let loading: Promise<M> | undefined;
  const get = () => {
    loading ??= load();
    return loading;
  };
  return {
    preload: () => {
      get().catch(() => undefined);
    },
    Component: lazy(async () => {
      const mod = await get();
      return { default: () => render(mod) };
    }),
  };
}

/**
 * Presses a part's main button once, a second after it comes into view, for a
 * part that rests empty. Skipped if the visitor got there first.
 */
function PressOnce({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) {
      return;
    }
    let timer = 0;
    // The part moves focus along as its buttons swap. Nobody pressed this one,
    // so focus goes back to where it was until the visitor does something.
    let before: Element | null = null;
    const keepFocus = () => {
      if (before instanceof HTMLElement && before !== document.body) {
        before.focus({ preventScroll: true });
      } else if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    };
    const release = () => {
      el.removeEventListener("focusin", keepFocus);
      window.removeEventListener("pointerdown", release, true);
      window.removeEventListener("keydown", release, true);
    };
    const press = () => {
      stop();
      before = document.activeElement;
      el.addEventListener("focusin", keepFocus);
      window.addEventListener("pointerdown", release, true);
      window.addEventListener("keydown", release, true);
      Array.from(el.querySelectorAll("button"))
        .find((button) => button.textContent?.trim() === label)
        ?.click();
    };
    const stop = () => {
      clearTimeout(timer);
      observer.disconnect();
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("focusin", stop);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.isIntersecting) {
          timer = window.setTimeout(press, 1000);
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    el.addEventListener("pointerdown", stop);
    el.addEventListener("focusin", stop);
    return () => {
      stop();
      release();
    };
  }, [label]);
  return (
    <div className="flex w-full justify-center" ref={box}>
      {children}
    </div>
  );
}

export const LIVE: Record<string, LiveEntry> = {
  "slide-to-confirm": live(
    () => import("@/components/kokonutui/slide-to-confirm"),
    ({ default: C }) => <C className="w-[320px]" />
  ),
  "ai-loading": live(
    () => import("@/components/kokonutui/ai-loading"),
    ({ default: C }) => <C className="w-full max-w-[400px]" />
  ),
  "ai-tool-calls": live(
    () => import("@/components/kokonutui/ai-tool-calls"),
    ({ default: C }) => <C />
  ),
  "ai-checkout": live(
    () => import("@/components/kokonutui/ai-checkout"),
    ({ default: C }) => <C />
  ),
  "ai-order-status": live(
    () => import("@/components/kokonutui/ai-order-status"),
    // Slower than the docs demo, so the courier is still on the road once
    // you've read the headline.
    ({ default: C }) => <C minuteMs={2400} />
  ),
  "receipt-printer": live(
    () => import("@/components/kokonutui/receipt-printer"),
    // The order AI Checkout takes in the chat, so the receipt adds up to the
    // same $41.04.
    ({ default: C }) => (
      <C
        date="26 Nov 2026 · 09:14"
        items={[{ name: "Ethiopia Guji", quantity: 2, price: 19 }]}
        merchant="Northside Roasters"
        order="#2207"
      />
    )
  ),
  "spending-ring": live(
    () => import("@/components/kokonutui/spending-ring"),
    ({ default: C }) => <C />
  ),
  "boarding-pass": live(
    () => import("@/components/kokonutui/boarding-pass"),
    ({ default: C }) => <C />
  ),
  "stay-picker": live(
    () => import("@/components/kokonutui/stay-picker"),
    ({ default: C }) => <C />
  ),
  "ai-handoff": live(
    () => import("@/components/kokonutui/ai-handoff"),
    ({ default: C }) => <C className="w-full max-w-[360px]" />
  ),
  "amount-pad": live(
    () => import("@/components/kokonutui/amount-pad"),
    ({ default: C }) => <C />
  ),
  "ai-schedule": live(
    () => import("@/components/kokonutui/ai-schedule"),
    ({ default: C }) => <C className="w-full max-w-[360px]" />
  ),
  "ai-connect": live(
    () => import("@/components/kokonutui/ai-connect"),
    ({ default: C }) => <C />
  ),
  "ai-code-run": live(
    () => import("@/components/kokonutui/ai-code-run"),
    ({ default: C }) => <C />
  ),
  "ai-attachment": live(
    () => import("@/components/kokonutui/ai-attachment"),
    ({ default: C }) => <C />
  ),
  "ai-send": live(
    () => import("@/components/kokonutui/ai-send"),
    ({ default: C }) => <C className="w-full max-w-[360px]" />
  ),
  "metric-card": live(
    () => import("@/components/kokonutui/metric-card"),
    ({ default: C }) => <C />
  ),
  "ai-composer": live(
    () => import("@/components/kokonutui/ai-composer"),
    ({ default: C }) => <C className="w-full" />
  ),
  "ai-voice": live(
    () => import("@/components/kokonutui/ai-voice"),
    ({ default: C }) => <C />
  ),
  "uptime-card": live(
    () => import("@/components/kokonutui/uptime-card"),
    ({ default: C }) => <C />
  ),
  "smooth-tab": live(
    () => import("@/components/kokonutui/smooth-tab"),
    ({ default: C }) => <C />
  ),
  "liquid-slider": live(
    () => import("@/components/kokonutui/liquid-slider"),
    ({ default: C }) => <C />
  ),
  "now-playing": live(
    () => import("@/components/kokonutui/now-playing"),
    ({ default: C }) => <C />
  ),
  "ai-token-alternatives": live(
    () => import("@/components/kokonutui/ai-token-alternatives"),
    ({ default: C }) => <C />
  ),
  "ai-image-generator": live(
    () => import("@/components/kokonutui/ai-image-generator"),
    ({ default: C }) => (
      <PressOnce label="Generate">
        <C />
      </PressOnce>
    )
  ),
  "ai-voice-agent": live(
    () => import("@/components/kokonutui/ai-voice-agent"),
    ({ default: C }) => <C />
  ),
  "ai-music": live(
    () => import("@/components/kokonutui/ai-music"),
    ({ default: C }) => <C />
  ),
  "ai-translate": live(
    () => import("@/components/kokonutui/ai-translate"),
    ({ default: C }) => <C />
  ),
  "ai-vision": live(
    () => import("@/components/kokonutui/ai-vision"),
    ({ default: C }) => <C />
  ),
  "product-card": live(
    () => import("@/components/kokonutui/product-card"),
    ({ default: C }) => <C />
  ),
  "scratch-card": live(
    () => import("@/components/kokonutui/scratch-card"),
    ({ default: C }) => <C />
  ),
  "event-card": live(
    () => import("@/components/kokonutui/event-card"),
    ({ default: C }) => <C />
  ),
  "event-calendar": live(
    () => import("@/components/kokonutui/event-calendar"),
    ({ default: C }) => <C />
  ),
  "line-chart": live(
    () => import("@/components/kokonutui/line-chart"),
    ({ default: C }) => <C />
  ),
  "bar-chart": live(
    () => import("@/components/kokonutui/bar-chart"),
    ({ default: C }) => <C />
  ),
  "radar-chart": live(
    () => import("@/components/kokonutui/radar-chart"),
    ({ default: C }) => <C />
  ),
  "sankey-chart": live(
    () => import("@/components/kokonutui/sankey-chart"),
    ({ default: C }) => <C />
  ),
  "data-table": live(
    () => import("@/components/kokonutui/data-table"),
    ({ default: C }) => <C />
  ),
  "kanban-board": live(
    () => import("@/components/kokonutui/kanban-board"),
    ({ default: C }) => <C />
  ),
  "pricing-table": live(
    () => import("@/components/kokonutui/pricing-table"),
    ({ default: C }) => <C />
  ),
  "star-rating": live(
    () => import("@/components/kokonutui/star-rating"),
    ({ default: C }) => <C />
  ),
  "pomodoro-timer": live(
    () => import("@/components/kokonutui/pomodoro-timer"),
    ({ default: C }) => <C />
  ),
  "color-palette": live(
    () => import("@/components/kokonutui/color-palette"),
    ({ default: C }) => <C />
  ),
  "color-picker": live(
    () => import("@/components/kokonutui/color-picker"),
    ({ default: C }) => <C />
  ),
  "toggle-switch": live(
    () => import("@/components/kokonutui/toggle-switch"),
    ({ default: C }) => <C />
  ),
  "radio-group": live(
    () => import("@/components/kokonutui/radio-group"),
    ({ default: C }) => <C />
  ),
  checkbox: live(
    () => import("@/components/kokonutui/checkbox"),
    ({ default: C }) => <C />
  ),
  "tag-picker": live(
    () => import("@/components/kokonutui/tag-picker"),
    ({ default: C }) => <C />
  ),
  "phone-input": live(
    () => import("@/components/kokonutui/phone-input"),
    ({ default: C }) => <C />
  ),
  "download-progress": live(
    () => import("@/components/kokonutui/download-progress"),
    ({ default: C }) => <C />
  ),
  "notification-center": live(
    () => import("@/components/kokonutui/notification-center"),
    ({ default: C }) => <C />
  ),
  "skeleton-loader": live(
    () => import("@/components/kokonutui/skeleton-loader"),
    ({ default: C }) => <C />
  ),
  "product-tour": live(
    () => import("@/components/kokonutui/product-tour"),
    ({ default: C }) => <C />
  ),
  "emoji-reactions": live(
    () => import("@/components/kokonutui/emoji-reactions"),
    ({ default: C }) => <C />
  ),
  "before-after-slider": live(
    () => import("@/components/kokonutui/before-after-slider"),
    ({ default: C }) => <C />
  ),
  globe: live(
    () => import("@/components/kokonutui/globe"),
    ({ default: C }) => <C />
  ),
  "text-marquee": live(
    () => import("@/components/kokonutui/text-marquee"),
    ({ default: C }) => <C />
  ),
  "logo-marquee": live(
    () => import("@/components/kokonutui/logo-marquee"),
    ({ default: C }) => <C />
  ),
  accordion: live(
    () => import("@/components/kokonutui/accordion"),
    ({ default: C }) => <C />
  ),
  "animated-beam": live(
    () => import("@/components/kokonutui/animated-beam"),
    ({ default: C }) => <C />
  ),
  timeline: live(
    () => import("@/components/kokonutui/timeline"),
    ({ default: C }) => <C />
  ),
  "curved-tab-bar": live(
    () => import("@/components/kokonutui/curved-tab-bar"),
    ({ default: C }) => <C />
  ),
  "countdown-timer": live(
    () => import("@/components/mdx/demos/countdown-timer-demo"),
    ({ default: C }) => <C />
  ),
  "curved-text": live(
    () => import("@/components/mdx/demos/curved-text-demo"),
    ({ default: C }) => <C />
  ),
  "video-player": live(
    () => import("@/components/kokonutui/video-player"),
    ({ default: C }) => (
      <C
        duration={48}
        poster="/media/five-days.jpg"
        src="/media/five-days.mp4"
        title="Five days off the map"
      />
    )
  ),
};

/**
 * True once the element comes within a screen of the viewport, and stays
 * true. Plates mount their demo then, so a dozen simulations don't all load
 * and run while the cover is on screen.
 */
export function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);
  return { ref, near };
}

/** Shown for the moment a component's chunk is loading. */
export function LiveFallback() {
  return (
    <span className="text-[12px] text-black/55 dark:text-white/50">
      Loading…
    </span>
  );
}

const ALIGN = {
  center: "items-center",
  start: "items-start",
} as const;

const ORIGIN = {
  center: "center",
  start: "top center",
} as const;

/**
 * Centers a live component in a fixed box and scales it down (never up) when
 * it's taller or wider than the box, so every component fits its frame at
 * its own proportions. The scale is set without a transition: it only changes
 * when the box or the component changes size.
 */
export function Fit({
  children,
  className,
  align = "center",
}: {
  children: ReactNode;
  className?: string;
  /** Where the part sits in the box's height, and the edge it scales from. */
  align?: "center" | "start";
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!(box && content)) {
      return;
    }
    const measure = () => {
      const style = getComputedStyle(box);
      const availableWidth =
        box.clientWidth -
        Number.parseFloat(style.paddingLeft) -
        Number.parseFloat(style.paddingRight);
      const availableHeight =
        box.clientHeight -
        Number.parseFloat(style.paddingTop) -
        Number.parseFloat(style.paddingBottom);
      // Layout sizes ignore the transform, so this is the natural size.
      let width = 0;
      for (const child of content.children) {
        width = Math.max(width, (child as HTMLElement).offsetWidth);
      }
      const height = content.offsetHeight;
      if (width === 0 || height === 0) {
        return;
      }
      const next = Math.min(
        1,
        availableWidth / width,
        availableHeight / height
      );
      setScale(Math.floor(next * 100) / 100);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "absolute inset-0 flex justify-center overflow-hidden",
        ALIGN[align],
        className
      )}
      ref={outer}
    >
      <div
        className="flex w-full shrink-0 justify-center"
        ref={inner}
        style={
          scale < 1
            ? { transform: `scale(${scale})`, transformOrigin: ORIGIN[align] }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}

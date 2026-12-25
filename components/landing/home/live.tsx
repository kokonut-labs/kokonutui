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

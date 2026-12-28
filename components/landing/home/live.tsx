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
export function PressOnce({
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
  "ai-checkout": live(
    () => import("@/components/kokonutui/ai-checkout"),
    ({ default: C }) => <C />
  ),
  "boarding-pass": live(
    () => import("@/components/kokonutui/boarding-pass"),
    ({ default: C }) => <C />
  ),
  "ai-handoff": live(
    () => import("@/components/kokonutui/ai-handoff"),
    ({ default: C }) => <C className="w-full max-w-[360px]" />
  ),
  "ai-schedule": live(
    () => import("@/components/kokonutui/ai-schedule"),
    ({ default: C }) => <C className="w-full max-w-[360px]" />
  ),
  "ai-connect": live(
    () => import("@/components/kokonutui/ai-connect"),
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
  "toggle-switch": live(
    () => import("@/components/kokonutui/toggle-switch"),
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
  "before-after-slider": live(
    () => import("@/components/kokonutui/before-after-slider"),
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

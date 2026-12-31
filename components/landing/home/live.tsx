"use client";

import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

/**
 * The components that run live on the homepage, each loaded
 * on demand. Every entry renders the docs demo, so what you try
 * here is what the docs show and what the CLI installs; the few props set
 * here only tune it for the page.
 */
interface LiveEntry {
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
  "ai-vision": live(
    () => import("@/components/kokonutui/ai-vision"),
    ({ default: C }) => (
      // A two-line answer, so little room waits empty while it looks.
      <C reply="Green shakshuka. Wilt the {spinach}, then crack in both {eggs}." />
    )
  ),
  "ai-translate": live(
    () => import("@/components/kokonutui/ai-translate"),
    ({ default: C }) => <C />
  ),
  "ai-image-generator": live(
    () => import("@/components/kokonutui/ai-image-generator"),
    ({ default: C }) => (
      <PressOnce label="Generate">
        <C suggestions={[]} />
      </PressOnce>
    )
  ),
  "ai-checkout": live(
    () => import("@/components/kokonutui/ai-checkout"),
    ({ default: C }) => <C />
  ),
  "ai-composer": live(
    () => import("@/components/kokonutui/ai-composer"),
    ({ default: C }) => <C className="w-full" />
  ),
  "ai-product-picks": live(
    () => import("@/components/kokonutui/ai-product-picks"),
    ({ default: C }) => <C />
  ),
  "ai-voice-agent": live(
    () => import("@/components/kokonutui/ai-voice-agent"),
    ({ default: C }) => <C />
  ),
  "ai-music": live(
    () => import("@/components/kokonutui/ai-music"),
    ({ default: C }) => <C />
  ),
  "product-card": live(
    () => import("@/components/kokonutui/product-card"),
    ({ default: C }) => <C />
  ),
  "color-picker": live(
    () => import("@/components/kokonutui/color-picker"),
    ({ default: C }) => <C />
  ),
  "bar-chart": live(
    () => import("@/components/kokonutui/bar-chart"),
    ({ default: C }) => <C />
  ),
  "event-calendar": live(
    () => import("@/components/kokonutui/event-calendar"),
    ({ default: C }) => <C />
  ),
  "weather-card": live(
    () => import("@/components/kokonutui/weather-card"),
    ({ default: C }) => <C />
  ),
  "spending-ring": live(
    () => import("@/components/kokonutui/spending-ring"),
    ({ default: C }) => <C />
  ),
  "notification-center": live(
    () => import("@/components/kokonutui/notification-center"),
    ({ default: C }) => <C />
  ),
  "pomodoro-timer": live(
    () => import("@/components/kokonutui/pomodoro-timer"),
    ({ default: C }) => <C />
  ),
  "photo-filters": live(
    () => import("@/components/kokonutui/photo-filters"),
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

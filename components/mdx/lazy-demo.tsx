"use client";

import { type ComponentType, Suspense, use } from "react";

interface DemoModule {
  default: ComponentType<Record<string, unknown>>;
}

/**
 * The fields `use()` reads a promise by: set on the load as it settles, a
 * page that renders after it reads the module without suspending.
 */
interface Tracked {
  status?: "pending" | "fulfilled" | "rejected";
  value?: DemoModule;
  reason?: unknown;
}

const KOKONUTUI = "kokonutui/";
const DEMOS = "mdx/demos/";

// One import per demo, so each loads once however often it renders.
const modules = new Map<string, Promise<DemoModule>>();

/**
 * Starts loading a demo's component, or returns the load already started.
 * Links call it on hover so the demo is ready when its page renders; the
 * page itself calls it on render.
 */
export function preloadDemo(path: string): Promise<DemoModule> {
  let loading = modules.get(path);
  if (!loading) {
    // Template imports give every file in the folder its own chunk, loaded
    // on first use instead of shipping with the page.
    const started: Promise<DemoModule> & Tracked = path.startsWith(DEMOS)
      ? import(`@/components/mdx/demos/${path.slice(DEMOS.length)}`)
      : import(`@/components/kokonutui/${path.slice(KOKONUTUI.length)}`);
    started.status = "pending";
    started.then(
      (value) => {
        started.status = "fulfilled";
        started.value = value;
      },
      (reason) => {
        started.status = "rejected";
        started.reason = reason;
      }
    );
    modules.set(path, started);
    loading = started;
  }
  return loading;
}

function Demo({ demo, ...props }: { demo: string } & Record<string, unknown>) {
  // A demo preloaded from a link is already fulfilled, so this renders in
  // the same pass as the page instead of popping in a round trip later.
  const { default: Component } = use(preloadDemo(demo));
  return <Component {...props} />;
}

/** A docs demo's component, loaded where it renders. See `lib/demo.tsx`. */
export function LazyDemo(props: { demo: string } & Record<string, unknown>) {
  return (
    <Suspense fallback={null}>
      <Demo {...props} />
    </Suspense>
  );
}

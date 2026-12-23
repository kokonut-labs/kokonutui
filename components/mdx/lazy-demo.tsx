"use client";

import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  memo,
  type ReactNode,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

interface DemoModule {
  default: ComponentType<Record<string, unknown>>;
}
type Demo = LazyExoticComponent<ComponentType<Record<string, unknown>>>;

const KOKONUTUI = "kokonutui/";
const DEMOS = "mdx/demos/";

// One import and one lazy component per demo, so each loads once however
// often it renders.
const imports = new Map<string, Promise<DemoModule>>();
const loaded = new Map<string, Demo>();
// Demos whose code is in, to render without suspending.
const ready = new Map<string, DemoModule>();

function importDemo(path: string) {
  let started = imports.get(path);
  if (!started) {
    // Template imports give every file in the folder its own chunk, loaded
    // on first render instead of shipping with the page.
    started = (
      path.startsWith(DEMOS)
        ? import(`@/components/mdx/demos/${path.slice(DEMOS.length)}`)
        : import(`@/components/kokonutui/${path.slice(KOKONUTUI.length)}`)
    ) as Promise<DemoModule>;
    started.then((module) => ready.set(path, module)).catch(() => undefined);
    imports.set(path, started);
  }
  return started;
}

function load(path: string): Demo {
  let Component = loaded.get(path);
  if (!Component) {
    Component = lazy(() => importDemo(path));
    loaded.set(path, Component);
  }
  return Component;
}

const subscribe = () => () => undefined;

interface LazyDemoProps extends Record<string, unknown> {
  demo: string;
}

/** A docs demo's component, loaded where it renders. See `lib/demo.tsx`. */
export function LazyDemo(props: LazyDemoProps) {
  // False while hydrating the server HTML, true in a client navigation.
  const navigated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  // While hydrating, a demo suspends so React keeps the server HTML until its
  // code arrives. Mounted by a navigation, it renders empty until its code
  // is in, then fills in: suspending there made React hold the whole page
  // back about 300ms and keep the old page on screen.
  const [canSuspend] = useState(!navigated);
  return <DemoSlot {...props} canSuspend={canSuspend} />;
}

/**
 * Memoized because `navigated` flips right after hydration: rendering the
 * boundary again while it still waits for its code makes React drop the
 * server HTML, so the demo blinked and the page under it jumped.
 */
const DemoSlot = memo(function DemoSlot({
  demo,
  canSuspend,
  ...props
}: LazyDemoProps & { canSuspend: boolean }) {
  const Component = load(demo);
  const [isReady, setReady] = useState(() => ready.has(demo));

  useEffect(() => {
    if (!(canSuspend || isReady)) {
      const done = () => setReady(true);
      importDemo(demo).then(done, done);
    }
  }, [canSuspend, demo, isReady]);

  const loadedModule = ready.get(demo);
  let content: ReactNode = null;
  if (loadedModule) {
    content = <loadedModule.default {...props} />;
  } else if (canSuspend || isReady) {
    // Hydrating, or the import failed and the lazy component rethrows it.
    content = <Component {...props} />;
  }
  // The boundary is always there so the server HTML and the hydrating tree
  // have the same shape, whichever of the three renders.
  return <Suspense fallback={null}>{content}</Suspense>;
});

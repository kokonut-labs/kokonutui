import type { ReactNode } from "react";

/** A quiet page under the bar, so a banner is judged where it lives. */
export function PageSketch({
  bar,
  nav,
  children,
}: {
  bar: ReactNode;
  nav?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="w-full max-w-[760px] overflow-hidden rounded-[22px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
      {bar}
      <div className="flex h-14 items-center gap-6 px-5 text-[13.5px]">
        <span className="font-semibold tracking-[-0.01em]">Tandem</span>
        <span className="flex gap-5 text-zinc-500 max-sm:hidden dark:text-zinc-400">
          <span>Product</span>
          <span>Pricing</span>
          <span>Help</span>
        </span>
        <span className="ml-auto flex h-8 items-center gap-3">{nav}</span>
      </div>
      {children ?? (
        <div aria-hidden="true" className="px-5 pt-8 pb-12 sm:px-10">
          <div className="h-7 w-3/5 rounded-lg bg-zinc-100 dark:bg-zinc-800" />
          <div className="mt-3 h-7 w-2/5 rounded-lg bg-zinc-100 dark:bg-zinc-800" />
          <div className="mt-6 h-3 w-4/5 max-w-md rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="mt-2.5 h-3 w-3/5 max-w-sm rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="mt-8 h-28 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50" />
        </div>
      )}
    </div>
  );
}

import BellButton from "./bell-button";

const FACE =
  "https://api.dicebear.com/9.x/notionists/png?seed=Maya%20Lin&size=96&backgroundColor=e5e5e5";

/** Where it lives: next to the person you follow. */
export default function BellButtonDemo() {
  return (
    <div className="@container w-full max-w-[420px]">
      <div className="flex w-full items-center gap-3">
        <span
          aria-hidden="true"
          className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          M
          <span
            className="absolute inset-0 bg-center bg-cover"
            style={{ backgroundImage: `url(${FACE})` }}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-[15px] text-zinc-900 dark:text-zinc-100">
            Maya Lin
          </p>
          <p className="truncate text-[13px] text-zinc-500 dark:text-zinc-400">
            Films about kitchens
          </p>
        </div>
        <BellButton
          className="@max-[340px]:[&_[data-slot=count]]:hidden"
          defaultValue="highlights"
        />
      </div>
    </div>
  );
}

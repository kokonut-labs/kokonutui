import AvatarGroup from "@/components/kokonutui/avatar-group";

const LINES = ["w-11/12", "w-full", "w-4/5", "w-2/3"];

/** Docs demo only: the header of a shared page, where the stack usually sits. */
export default function AvatarGroupDemo() {
  return (
    <div className="flex h-[380px] w-full max-w-[440px] flex-col">
      <div className="flex h-11 items-center justify-between gap-4">
        <p className="truncate font-semibold text-[15px] text-zinc-900 dark:text-zinc-100">
          Spring dinner plan
        </p>
        <AvatarGroup />
      </div>
      <div aria-hidden className="mt-8 space-y-4">
        {LINES.map((width) => (
          <div
            className={`h-2.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] ${width}`}
            key={width}
          />
        ))}
      </div>
    </div>
  );
}

import DynamicText from "@/components/kokonutui/dynamic-text";

/** Docs demo only: the word at work at the end of a full headline. */
export default function DynamicTextDemo() {
  return (
    <div className="flex min-h-[320px] w-full flex-col items-center justify-center gap-6 p-6 text-center">
      <h2 className="font-semibold text-4xl text-zinc-900 leading-[1.08] tracking-[-0.04em] sm:text-6xl dark:text-zinc-100">
        Turn a meeting into
        <br />
        <DynamicText
          className="text-violet-600 dark:text-violet-400"
          words={["a plan", "a task list", "a timeline", "an email", "a demo"]}
        />
      </h2>
      <p className="max-w-sm text-balance text-base text-zinc-600 leading-relaxed dark:text-zinc-400">
        Record it once. Your notes come back as whatever you need next.
      </p>
    </div>
  );
}

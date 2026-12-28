import TypeWriter from "@/components/kokonutui/type-writer";

/** Docs demo only: the typed words finish a headline. */
export default function TypeWriterDemo() {
  return (
    <div className="@container flex w-full justify-center px-2 py-8">
      <h2 className="w-[10.4em] max-w-full font-semibold @lg:text-5xl text-3xl text-zinc-900 leading-[1.15] tracking-[-0.04em] dark:text-zinc-100">
        Ask your inbox to
        <TypeWriter
          as="span"
          className="justify-start text-sky-600 tracking-[-0.04em] dark:text-sky-400"
          deleteMode="select"
          textClassName="@2xl:text-[1em] @lg:text-[1em] text-[1em] leading-[1.15]"
          typos={0.06}
        />
      </h2>
    </div>
  );
}

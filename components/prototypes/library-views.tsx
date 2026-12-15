import { LockIcon } from "lucide-react";
import Image from "next/image";
import type { Part } from "@/components/landing/home/parts";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import {
  categoryUrl,
  type LibraryCategory,
  type ProPart,
  proUrl,
  type Variant,
} from "@/lib/prototype-library";
import { cn } from "@/lib/utils";

const PRO_RED = "text-[#FF2D55]";

/** The still fades out the way the Pro docs draw locked parts. */
const FADE = {
  maskImage: "linear-gradient(to bottom, #000 60%, transparent 98%)",
  WebkitMaskImage: "linear-gradient(to bottom, #000 60%, transparent 98%)",
};

/** Prototype only: no checkout from a preview. */
const GET_PRO = "#get-pro";

export function ProLink({ className }: { className?: string }) {
  return (
    <a
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-black px-3 py-1 font-medium text-[12.5px] text-white dark:bg-white dark:text-black",
        className
      )}
      href={GET_PRO}
    >
      Get Pro
    </a>
  );
}

function Still({
  part,
  className,
  sizes,
}: {
  part: ProPart;
  className?: string;
  sizes: string;
}) {
  return (
    <div className={cn("relative overflow-clip", className)} style={FADE}>
      <Image
        alt={`${part.title}, a Kokonut UI Pro component`}
        className="object-cover object-top dark:hidden"
        fill
        sizes={sizes}
        src={part.still("light")}
        unoptimized
      />
      <Image
        alt=""
        className="hidden object-cover object-top dark:block"
        fill
        sizes={sizes}
        src={part.still("dark")}
        unoptimized
      />
    </div>
  );
}

/** Pro parts as a grid of stills, each opening its page. */
export function ProShelf({
  parts,
  variant,
}: {
  parts: ProPart[];
  variant: Variant;
}) {
  return (
    <ul className={cn("not-prose mt-6 grid border sm:grid-cols-2", GRID, LINE)}>
      {parts.map((part) => (
        <li className={CELL} key={part.name}>
          <a
            className={cn(
              "group flex h-full flex-col hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
              EASE_COLORS,
              FOCUS_INSET
            )}
            href={proUrl(variant, part.name)}
          >
            <Still
              className={cn("aspect-[4/3] border-b", LINE)}
              part={part}
              sizes="(min-width: 640px) 420px, 100vw"
            />
            <span className="flex flex-1 flex-col gap-1.5 px-3.5 pt-3 pb-4">
              <span className="flex items-baseline justify-between gap-3">
                <span
                  className={cn(
                    "font-medium text-[15px] tracking-[-0.01em] underline-offset-4 group-hover:underline",
                    INK
                  )}
                >
                  {part.title}
                </span>
                <span className={cn(MONO, "text-[11px]", PRO_RED)}>PRO</span>
              </span>
              <span className={cn("text-[13px] leading-snug", SOFT)}>
                {part.line}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

type Row = { kind: "free"; part: Part } | { kind: "pro"; part: ProPart };

/** Catalog rows, the way the docs list a category today. */
export function RowList({ rows, variant }: { rows: Row[]; variant: Variant }) {
  return (
    <ul className={cn("not-prose my-6 grid grid-cols-1 border", GRID, LINE)}>
      {rows.map((row) => (
        <li className={CELL} key={`${row.kind}-${row.part.name}`}>
          <a
            className={cn(
              "group flex gap-4 px-4 py-3.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
              EASE_COLORS,
              FOCUS_INSET
            )}
            href={
              row.kind === "free"
                ? row.part.url
                : proUrl(variant, row.part.name)
            }
          >
            <span
              className={cn(
                MONO,
                "w-[5ch] shrink-0 pt-[3px] text-[11.5px]",
                row.kind === "free" ? LEAF : PRO_RED
              )}
            >
              {row.kind === "free" ? row.part.code : "PRO"}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span
                className={cn(
                  "font-medium text-[15px] tracking-[-0.01em] underline-offset-4 group-hover:underline",
                  INK
                )}
              >
                {row.part.title}
              </span>
              <span className={cn("text-[14px] leading-relaxed", SOFT)}>
                {row.kind === "free" ? row.part.description : row.part.line}
              </span>
            </span>
            {row.kind === "pro" ? (
              <LockIcon
                aria-label="Pro"
                className={cn("mt-1 size-3.5 shrink-0", SOFT)}
              />
            ) : null}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * A Pro component's page in the shared docs: the same frame as a free one,
 * the install row on top, then the still where members get the live demo.
 */
export function ProPage({
  part,
  category,
  variant,
}: {
  part: ProPart;
  category?: LibraryCategory;
  variant: Variant;
}) {
  const siblings = (category?.pro ?? [])
    .filter((p) => p.name !== part.name)
    .slice(0, 2);
  const free = (category?.free ?? []).slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <p className={cn(META, "flex items-baseline gap-3")}>
        <span className={cn(MONO, "font-medium text-[12px]", PRO_RED)}>
          PRO
        </span>
        {category ? (
          <a
            className="underline-offset-4 hover:underline"
            href={categoryUrl(variant, category.slug)}
          >
            {category.title}
          </a>
        ) : null}
      </p>
      <div className="flex flex-col gap-2">
        <h1 className={cn("font-semibold text-3xl tracking-tight", INK)}>
          {part.title}
        </h1>
        <p className={cn("text-[16px] leading-relaxed", SOFT)}>{part.line}</p>
      </div>

      <figure className={cn("not-prose border", LINE, CELL)}>
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3",
            LINE
          )}
        >
          <code className={cn(MONO, "truncate text-[12.5px]", INK)}>
            npx shadcn@latest add @kokonutui-pro/{part.name}
          </code>
          <span className={cn(MONO, "text-[11px]", PRO_RED)}>Pro key</span>
        </div>
        <div className="p-2 md:p-4">
          <div style={FADE}>
            <Image
              alt={`${part.title}, a Kokonut UI Pro component`}
              className="block h-auto w-full dark:hidden"
              height={750}
              src={part.still("light")}
              unoptimized
              width={1000}
            />
            <Image
              alt=""
              className="hidden h-auto w-full dark:block"
              height={750}
              src={part.still("dark")}
              unoptimized
              width={1000}
            />
          </div>
        </div>
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-3 border-t px-4 py-4",
            LINE
          )}
        >
          <span className={cn(META, "inline-flex items-center gap-1.5")}>
            <LockIcon aria-hidden className="size-3" />
            Live demo in Pro
          </span>
          <ProLink />
          <a
            className={cn(
              "text-[12.5px] underline-offset-4 hover:underline",
              SOFT
            )}
            href="#sign-in"
          >
            Sign in
          </a>
        </div>
      </figure>
      <p className={cn("text-[13px]", SOFT)}>
        Signed-in members see the live demo here and copy the source, on the
        same page.
      </p>

      {siblings.length > 0 ? (
        <section className="not-prose">
          <h2 className={cn("font-medium text-[15px] tracking-[-0.01em]", INK)}>
            More {category?.title.toLowerCase()} in Pro
          </h2>
          <ProShelf parts={siblings} variant={variant} />
        </section>
      ) : null}
      {free.length > 0 ? (
        <section className="not-prose">
          <h2 className={cn("font-medium text-[15px] tracking-[-0.01em]", INK)}>
            Free {category?.title.toLowerCase()}
          </h2>
          <RowList
            rows={free.map((p) => ({ kind: "free" as const, part: p }))}
            variant={variant}
          />
        </section>
      ) : null}
    </div>
  );
}

import { type CSSProperties, type ReactNode, Suspense } from "react";
import Loader from "@/components/kokonutui/loader";
import { CELL, LINE } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import { InstallBar } from "./install-bar";

/** What the page knows about the part it documents, from the catalog. */
export interface PreviewPart {
  dependencies: string[];
  /** The component's source, so Copy code needs no round trip. */
  source?: string;
  /** Its docs page, when the demo is on another one. */
  url?: string;
}

export interface PreviewProps {
  children: ReactNode;
  link: string;
  /**
   * Room in px for a demo that grows while it plays, on phones and from `md`
   * up, so it never pushes the text below it down the page.
   */
  room?: [phone: number, desktop: number];
  /** Filled in by the docs page from the registry entry. */
  part?: PreviewPart;
  /** Controls for the demo's head row, such as Replay. */
  actions?: ReactNode;
}

/**
 * A component page's plate, drawn like the homepage's: one hairline frame
 * with the install bar on top, then the live demo.
 */
export function Preview({ children, link, part, actions, room }: PreviewProps) {
  return (
    <figure className={cn("not-prose my-6 w-full border", LINE, CELL)}>
      <InstallBar
        dependencies={part?.dependencies}
        docsUrl={part?.url}
        name={link}
        source={part?.source}
      />
      {actions ? (
        <div className="flex justify-end px-4 pt-3.5">{actions}</div>
      ) : null}
      <div
        className={cn(
          // `preview-surface` is the hook `globals.css` uses to let the
          // preview fill the page on `full: true` docs pages.
          "preview-surface relative flex min-h-[400px] items-center justify-center p-2 md:p-8",
          room && "min-h-(--room) md:min-h-(--room-md)"
        )}
        style={
          room &&
          ({
            "--room": `${room[0]}px`,
            "--room-md": `${room[1]}px`,
          } as CSSProperties)
        }
      >
        <Suspense fallback={<Loader />}>{children}</Suspense>
      </div>
    </figure>
  );
}

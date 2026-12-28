"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { FOCUS } from "@/components/landing/home/styles";
import { getProPeek, PRO_URL, peekStill, proPeekUrl } from "@/lib/pro-peeks";
import { cn } from "@/lib/utils";

/** Where Pro runs beside this site on a developer's machine. */
const LOCAL_PRO = "http://localhost:3740";

const proOrigin = () =>
  window.location.hostname === "localhost" ? LOCAL_PRO : PRO_URL;

/**
 * A Pro component you can use here. It runs on kokonutui.pro in a frame, so
 * none of its code is on this site. The still shows first, and stays if Pro
 * can't be reached.
 */
export function LivePeek({ name }: { name: string }) {
  const peek = getProPeek(name);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // The frame opens in the theme of the moment; later changes are sent to it.
  const opening = useRef(theme);
  opening.current = theme;
  useEffect(() => {
    const origin = proOrigin();
    setSrc(`${origin}/preview/input/${name}?theme=${opening.current}`);
    const onMessage = (event: MessageEvent) => {
      if (
        event.source === frameRef.current?.contentWindow &&
        event.origin === origin &&
        event.data?.type === "kokonut:ready"
      ) {
        setReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [name]);

  useEffect(() => {
    if (ready) {
      frameRef.current?.contentWindow?.postMessage(
        { type: "kokonut:theme", theme },
        proOrigin()
      );
    }
  }, [ready, theme]);

  if (!peek) {
    return null;
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative h-[440px] w-full">
        <div
          className={cn(
            "absolute inset-0 flex items-center transition-opacity duration-300 ease-out",
            ready && "opacity-0"
          )}
        >
          {(["light", "dark"] as const).map((shade) => (
            <Image
              alt=""
              className={cn(
                "h-auto w-full",
                shade === "light" ? "dark:hidden" : "hidden dark:block"
              )}
              height={peek.still.height}
              key={shade}
              sizes="(min-width: 1024px) 600px, 100vw"
              src={peekStill(name, shade)}
              width={peek.still.width}
            />
          ))}
        </div>
        {src && (
          <iframe
            className={cn(
              "absolute inset-0 size-full rounded-[20px] border-0 transition-opacity duration-300 ease-out",
              !ready && "pointer-events-none opacity-0"
            )}
            loading="lazy"
            ref={frameRef}
            sandbox="allow-scripts allow-same-origin"
            src={src}
            // Same colour scheme on both sides, or the frame gets a white back.
            style={{ colorScheme: theme }}
            tabIndex={ready ? undefined : -1}
            title={`${name.replace("-", " ")}, live from Kokonut UI Pro`}
          />
        )}
      </div>
      <a
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-full bg-zinc-100 px-4 font-medium text-black text-sm transition-colors duration-150 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700",
          FOCUS
        )}
        href={proPeekUrl(peek)}
        rel="noopener"
        target="_blank"
      >
        Get the code with Pro
        <ArrowUpRight aria-hidden="true" className="size-4" />
      </a>
    </div>
  );
}

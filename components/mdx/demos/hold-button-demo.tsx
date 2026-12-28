"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useRef, useState } from "react";
import HoldButton from "@/components/kokonutui/hold-button";

interface Album {
  name: string;
  detail: string;
  photo: string;
}

const ALBUMS: Album[] = [
  {
    name: "Kyoto in May",
    detail: "248 photos",
    photo: "1478436127897-769e1b3f0f36",
  },
  {
    name: "Shinjuku nights",
    detail: "96 photos",
    photo: "1503899036084-c55cdd92da26",
  },
  {
    name: "Lake in July",
    detail: "131 photos",
    photo: "1501785888041-af3ef285b470",
  },
];

const EASE = [0.23, 1, 0.32, 1] as const;

function AlbumRow({ album, onDelete }: { album: Album; onDelete: () => void }) {
  const progress = useMotionValue(0);
  const fade = useTransform(progress, [0, 1], [1, 0.45]);
  const grey = useTransform(progress, (p) => `grayscale(${p})`);

  return (
    <motion.li
      className="overflow-hidden"
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.32, ease: EASE }}
    >
      <div className="flex items-center gap-3 p-2">
        <motion.span
          aria-hidden="true"
          className="size-12 shrink-0 rounded-xl bg-center bg-cover bg-zinc-200 dark:bg-zinc-800"
          style={{
            backgroundImage: `url(https://images.unsplash.com/photo-${album.photo}?w=160&h=160&fit=crop&fm=jpg&q=75)`,
            filter: grey,
          }}
        />
        <motion.div className="min-w-0 flex-1" style={{ opacity: fade }}>
          <p className="truncate font-medium text-sm text-zinc-900 dark:text-zinc-100">
            {/* The line is drawn through the name as the hold goes on. */}
            <span className="relative">
              {album.name}
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-0 top-[55%] h-px origin-left bg-current"
                style={{ scaleX: progress }}
              />
            </span>
          </p>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
            {album.detail}
          </p>
        </motion.div>
        <HoldButton
          aria-label={`Hold to delete ${album.name}`}
          onHoldComplete={() => setTimeout(onDelete, 650)}
          progress={progress}
          resetAfter={0}
        >
          <span>
            Hold<span className="@max-[380px]:hidden"> to delete</span>
          </span>
        </HoldButton>
      </div>
    </motion.li>
  );
}

/**
 * Docs demo only: hold a button and its album goes, and the other four actions
 * wait underneath.
 */
export default function HoldButtonDemo() {
  const [albums, setAlbums] = useState(ALBUMS);
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full max-w-[420px] flex-col gap-4">
        <div
          className="@container flex min-h-[208px] w-full flex-col justify-center rounded-3xl bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_32px_-16px_rgb(0_0_0/0.2)] outline-none dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          ref={listRef}
          tabIndex={-1}
        >
          <ul className="mb-auto">
            <AnimatePresence initial={false}>
              {albums.map((album) => (
                <AlbumRow
                  album={album}
                  key={album.name}
                  onDelete={() => {
                    setAlbums((all) => all.filter((a) => a !== album));
                    listRef.current?.focus({ preventScroll: true });
                  }}
                />
              ))}
            </AnimatePresence>
          </ul>
          {albums.length < ALBUMS.length ? (
            <button
              className="h-10 shrink-0 rounded-xl font-medium text-sm text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              onClick={() => setAlbums(ALBUMS)}
              type="button"
            >
              Put them back
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <HoldButton variant="green" />
          <HoldButton variant="blue" />
          <HoldButton variant="orange" />
          <HoldButton variant="grey" />
        </div>
      </div>
    </MotionConfig>
  );
}

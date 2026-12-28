"use client";

/**
 * @author: @dorianbaffier
 * @description: File Upload
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Plus, RotateCw, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface FileError {
  message: string;
  code: string;
}

export interface UploadHelpers {
  /** Report upload progress from 0 to 100. */
  onProgress: (percent: number) => void;
  /** Aborted when the row is removed or the component unmounts. */
  signal: AbortSignal;
}

/** A file that is already on your server, shown as uploaded. */
export interface AttachedFile {
  name: string;
  /** Size in bytes. */
  size: number;
  /** Picture to show for it. Without one, the file type is shown. */
  previewUrl?: string;
}

export interface FileUploadProps
  extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Uploads one file. Called once per file, a few at a time. Resolve to mark
   * the row done, reject to show the error with a Retry button. When omitted,
   * uploads are simulated over `uploadDelay`.
   */
  onUpload?: (file: File, helpers: UploadHelpers) => Promise<void>;
  /** Files that are already uploaded. Without this or `onUpload`, a few example files show. */
  defaultFiles?: AttachedFile[];
  /** Called when one of `defaultFiles` is removed. */
  onDefaultFileRemove?: (file: AttachedFile) => void;
  onUploadSuccess?: (file: File) => void;
  /** Called for validation errors and failed uploads. */
  onUploadError?: (error: FileError, file: File) => void;
  /** Called with every uploaded file once nothing is queued or in flight. */
  onComplete?: (files: File[]) => void;
  /** Called when a row is removed (cancelling its upload if needed). */
  onFileRemove?: (file: File) => void;
  /** MIME types ("image/png"), wildcards ("image/*") or extensions (".pdf"). */
  acceptedFileTypes?: string[];
  /** Maximum size of each file in bytes. Defaults to 5 MB. */
  maxFileSize?: number;
  /** Accept several files at once. Defaults to true. */
  multiple?: boolean;
  /** Maximum number of files in the list. Defaults to 5. */
  maxFiles?: number;
  /** Simulated upload duration per file in ms, used without `onUpload`. */
  uploadDelay?: number;
  /** Simulated uploads only: the first attempt of every third file fails. */
  simulateFailure?: boolean;
  validateFile?: (file: File) => FileError | null;
  className?: string;
}

type ItemStatus = "queued" | "uploading" | "done" | "error" | "rejected";

interface QueueItem {
  id: string;
  name: string;
  size: number;
  /** Missing for files that were there from the start. */
  file?: File;
  index: number;
  status: ItemStatus;
  progress: number;
  attempts: number;
  error?: FileError;
  previewUrl?: string;
}

const DEFAULT_MAX_FILE_SIZE = 5 * 1024 * 1024;
const CONCURRENCY = 3;
const SIMULATED_TICK = 80;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FILE_SIZES = ["B", "KB", "MB", "GB", "TB"] as const;
// Module constant, so the default does not change identity every render.
const NO_ACCEPTED_TYPES: string[] = [];

const EXAMPLE_PHOTO =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=160&h=160&fit=crop&q=80";

const exampleItems = (baseId: string): QueueItem[] => [
  {
    id: `${baseId}-example-0`,
    name: "Lake at sunrise.jpg",
    size: 2_411_724,
    index: 0,
    status: "done",
    progress: 100,
    attempts: 1,
    previewUrl: EXAMPLE_PHOTO,
  },
  {
    id: `${baseId}-example-1`,
    name: "Travel budget.xlsx",
    size: 86_016,
    index: 1,
    status: "queued",
    progress: 0,
    attempts: 0,
  },
  {
    id: `${baseId}-example-2`,
    name: "Train tickets.pdf",
    size: 1_258_291,
    index: 2,
    status: "error",
    progress: 62,
    attempts: 1,
    error: { message: "Connection lost", code: "UPLOAD_FAILED" },
  },
];

const attachedItems = (baseId: string, files: AttachedFile[]): QueueItem[] =>
  files.map((file, index) => ({
    id: `${baseId}-attached-${index}`,
    ...file,
    index,
    status: "done",
    progress: 100,
    attempts: 1,
  }));

const formatBytes = (bytes: number): string => {
  if (!bytes) {
    return "0 B";
  }
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    FILE_SIZES.length - 1
  );
  const value = bytes / 1024 ** i;
  return `${value >= 10 || i === 0 ? Math.round(value) : Number(value.toFixed(1))} ${FILE_SIZES[i]}`;
};

// Accepts exact MIME types ("image/png"), wildcards ("image/*") and
// extensions (".pdf"), like the input's `accept` attribute.
const matchesAcceptedType = (file: File, acceptedType: string): boolean => {
  const accepted = acceptedType.trim().toLowerCase();
  if (!accepted) {
    return false;
  }
  if (accepted === "*/*" || accepted === "*") {
    return true;
  }
  if (accepted.startsWith(".")) {
    return file.name.toLowerCase().endsWith(accepted);
  }
  const fileType = file.type.toLowerCase();
  if (accepted.endsWith("/*")) {
    return fileType.startsWith(accepted.slice(0, -1));
  }
  return fileType === accepted;
};

// ".pdf" -> "PDF", "image/svg+xml" -> "SVG", "image/*" -> "images".
const describeAcceptedType = (acceptedType: string): string => {
  const accepted = acceptedType.trim();
  if (accepted === "*/*" || accepted === "*") {
    return "";
  }
  if (accepted.startsWith(".")) {
    return accepted.slice(1).toUpperCase();
  }
  const [kind = "", subtype = ""] = accepted.split("/");
  if (subtype === "*") {
    return `${kind.toLowerCase()}s`;
  }
  return subtype.split("+")[0].toUpperCase();
};

const describeAcceptedTypes = (acceptedTypes: string[]): string => {
  const labels = acceptedTypes.map(describeAcceptedType).filter(Boolean);
  if (!labels.length) {
    return "Any file";
  }
  const text =
    labels.length > 1
      ? `${labels.slice(0, -1).join(", ")} or ${labels.at(-1)}`
      : labels[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) {
    return "FILE";
  }
  return name
    .slice(dot + 1)
    .slice(0, 4)
    .toUpperCase();
};

const clampProgress = (value: number) => Math.min(Math.max(value, 0), 100);

const isFileDrag = (e: { dataTransfer: DataTransfer | null }) =>
  Boolean(e.dataTransfer?.types.includes("Files"));

const countDraggedFiles = (dataTransfer: DataTransfer): number => {
  let count = 0;
  for (const item of dataTransfer.items) {
    if (item.kind === "file") {
      count += 1;
    }
  }
  return count;
};

// Default upload: advances in uneven steps, like a real network would.
const simulateUpload = (
  { onProgress, signal }: UploadHelpers,
  duration: number,
  shouldFail: boolean
): Promise<void> =>
  new Promise((resolve, reject) => {
    if (duration <= 0) {
      resolve();
      return;
    }
    let progress = 0;
    const interval = setInterval(() => {
      progress = Math.min(
        progress +
          (100 * SIMULATED_TICK * (0.4 + Math.random() * 1.2)) / duration,
        100
      );
      if (shouldFail && progress >= 58) {
        clearInterval(interval);
        reject(new Error("Connection lost"));
        return;
      }
      onProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        resolve();
      }
    }, SIMULATED_TICK);
    signal.addEventListener(
      "abort",
      () => {
        clearInterval(interval);
        reject(new DOMException("Upload cancelled", "AbortError"));
      },
      { once: true }
    );
  });

const buildItems = (
  files: File[],
  {
    room,
    validate,
    nextId,
  }: {
    room: number;
    validate: (file: File) => FileError | null;
    nextId: () => { id: string; index: number };
  }
) => {
  const added: QueueItem[] = [];
  let accepted = 0;
  let skipped = 0;
  for (const file of files) {
    const error = validate(file) ?? undefined;
    if (!error && accepted >= room) {
      skipped += 1;
      continue;
    }
    if (!error) {
      accepted += 1;
    }
    const { id, index } = nextId();
    added.push({
      id,
      name: file.name,
      size: file.size,
      file,
      index,
      status: error ? "rejected" : "queued",
      progress: 0,
      attempts: 0,
      error,
      previewUrl:
        !error && file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined,
    });
  }
  return { added, skipped };
};

const summarize = (items: QueueItem[]) => {
  let done = 0;
  let failed = 0;
  let busy = false;
  for (const item of items) {
    if (item.status === "done") {
      done += 1;
    } else if (item.status === "error" || item.status === "rejected") {
      failed += 1;
    } else {
      busy = true;
    }
  }
  return { done, failed, busy };
};

const zoneCopy = ({
  isFull,
  overZone,
  windowDrag,
  multiple,
  limit,
  maxFileSize,
  acceptedFileTypes,
}: {
  isFull: boolean;
  overZone: number;
  windowDrag: boolean;
  multiple: boolean;
  limit: number;
  maxFileSize: number;
  acceptedFileTypes: string[];
}) => {
  const noun = multiple ? "files" : "a file";
  if (isFull) {
    return {
      title: "File limit reached",
      showBrowse: false,
      hint: "Remove a file to add another",
    };
  }
  const sizeHint =
    maxFileSize > 0 && Number.isFinite(maxFileSize)
      ? ` up to ${formatBytes(maxFileSize)}`
      : "";
  const hint = `${describeAcceptedTypes(acceptedFileTypes)}${sizeHint}${multiple ? ` · ${limit} max` : ""}`;
  if (overZone) {
    return {
      title: `Release to add ${overZone} ${overZone === 1 ? "file" : "files"}`,
      showBrowse: false,
      hint,
    };
  }
  if (windowDrag) {
    return { title: `Drop ${noun} here`, showBrowse: false, hint };
  }
  return { title: `Drop ${noun} here or `, showBrowse: true, hint };
};

// One colour per kind of file, so a list can be scanned without reading.
const FILE_COLORS: Record<string, string> = {
  PDF: "#e5484d",
  DOC: "#3e63dd",
  DOCX: "#3e63dd",
  TXT: "#3e63dd",
  XLS: "#218358",
  XLSX: "#218358",
  CSV: "#218358",
  PPT: "#d9480f",
  PPTX: "#d9480f",
  KEY: "#d9480f",
  ZIP: "#8145b5",
  RAR: "#8145b5",
  MP4: "#c2298a",
  MOV: "#c2298a",
  MP3: "#0d7a86",
  WAV: "#0d7a86",
};
const OTHER_COLOR = "#60646c";

/**
 * The thumbnail is the progress bar: a photo comes back in colour from the
 * bottom up, any other file fills with the colour of its type.
 */
const FileThumb = ({ item }: { item: QueueItem }) => {
  const extension = extensionOf(item.name);
  const color = FILE_COLORS[extension] ?? OTHER_COLOR;
  const waiting = item.status === "queued" || item.status === "uploading";
  const failed = item.status === "error" || item.status === "rejected";
  const uncovered = {
    clipPath: `inset(${100 - item.progress}% 0 0 0)`,
  };
  const reveal = cn(
    "absolute inset-0 transition-[clip-path] duration-200 ease-linear",
    // A retry starts from zero at once instead of rewinding.
    item.progress === 0 && "transition-none"
  );

  return (
    <span
      className={cn(
        "relative size-12 shrink-0 overflow-hidden rounded-[14px] bg-zinc-100 transition-[filter,opacity] duration-300 ease-out dark:bg-zinc-800",
        failed && "opacity-60 grayscale"
      )}
      // Only a progress bar while there is progress to hear.
      {...(waiting
        ? {
            role: "progressbar",
            "aria-label": `Uploading ${item.name}`,
            "aria-valuemax": 100,
            "aria-valuemin": 0,
            "aria-valuenow": Math.round(item.progress),
          }
        : { "aria-hidden": true })}
    >
      {item.previewUrl ? (
        <>
          <span
            className="absolute inset-0 bg-center bg-cover opacity-30 grayscale"
            style={{ backgroundImage: `url("${item.previewUrl}")` }}
          />
          <span
            className={cn(reveal, "bg-center bg-cover")}
            style={{
              ...uncovered,
              backgroundImage: `url("${item.previewUrl}")`,
            }}
          />
          <span className="absolute inset-0 rounded-[inherit] ring-1 ring-black/8 ring-inset dark:ring-white/12" />
        </>
      ) : (
        <>
          <span className="absolute inset-0 flex items-center justify-center font-semibold text-[11px] text-zinc-500 tracking-tight dark:text-zinc-400">
            {extension}
          </span>
          <span
            className={cn(
              reveal,
              "flex items-center justify-center font-semibold text-[11px] text-white tracking-tight"
            )}
            style={{ ...uncovered, backgroundColor: color }}
          >
            {extension}
          </span>
        </>
      )}
    </span>
  );
};

// Three sheets in a pile. They fan out when you point at the drop zone, and
// further when files are held over it.
const SHEETS = [
  {
    color: "bg-[#3e63dd]",
    rest: "-rotate-6 -translate-x-1",
    hover: "group-hover/zone:-rotate-14 group-hover/zone:-translate-x-4",
    open: "-rotate-20 -translate-x-6",
  },
  {
    color: "bg-[#e5484d]",
    rest: "rotate-6 translate-x-1",
    hover: "group-hover/zone:rotate-14 group-hover/zone:translate-x-4",
    open: "rotate-20 translate-x-6",
  },
];

const SheetPile = ({ open }: { open: boolean }) => (
  <span aria-hidden="true" className="relative block h-12 w-20">
    {SHEETS.map((sheet) => (
      <span
        className={cn(
          "absolute top-1 left-1/2 -ml-[17px] h-10 w-[34px] origin-bottom rounded-[9px] transition-[translate,rotate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          sheet.color,
          open ? sheet.open : cn(sheet.rest, sheet.hover)
        )}
        key={sheet.color}
      />
    ))}
    <span
      className={cn(
        "absolute top-0.5 left-1/2 -ml-[18px] flex h-11 w-9 items-center justify-center rounded-[10px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_6px_rgb(0_0_0/0.1)] transition-[translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-zinc-700 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
        open
          ? "motion-safe:-translate-y-1.5"
          : "motion-safe:group-hover/zone:-translate-y-0.5"
      )}
    >
      <Plus className="size-4" strokeWidth={2.25} />
    </span>
  </span>
);

const DoneCheck = ({ reduceMotion }: { reduceMotion: boolean | null }) => (
  <svg
    aria-hidden="true"
    className="size-4 text-emerald-700 dark:text-emerald-400"
    fill="none"
    viewBox="0 0 16 16"
  >
    <motion.path
      animate={{ pathLength: 1 }}
      d="M3.5 8.5 6.5 11.5 12.5 4.5"
      initial={{ pathLength: reduceMotion ? 1 : 0 }}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      transition={{ duration: 0.32, ease: EASE_OUT, delay: 0.05 }}
    />
  </svg>
);

const statusLine = (item: QueueItem): string => {
  switch (item.status) {
    case "queued":
      return "Waiting";
    case "uploading":
      return `${Math.round(item.progress)}%`;
    case "done":
      return "Uploaded";
    case "error":
    case "rejected":
      return item.error?.message ?? "Upload failed";
    default:
      return "";
  }
};

const iconButton =
  "flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/20 active:bg-zinc-200 dark:text-zinc-400 dark:active:bg-zinc-700 dark:focus-visible:ring-white/25 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

const QueueRow = ({
  item,
  reduceMotion,
  onRemove,
  onRetry,
}: {
  item: QueueItem;
  reduceMotion: boolean | null;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}) => {
  const failed = item.status === "error" || item.status === "rejected";
  const inFlight = item.status === "uploading" || item.status === "queued";
  const { name } = item;

  return (
    <motion.li
      animate={{ height: "auto", opacity: 1 }}
      className="overflow-hidden"
      exit={{
        height: 0,
        opacity: 0,
        transition: {
          height: { duration: reduceMotion ? 0 : 0.2, ease: EASE_OUT },
          opacity: { duration: 0.12, ease: EASE_OUT },
        },
      }}
      initial={{ height: 0, opacity: 0 }}
      transition={{
        height: reduceMotion
          ? { duration: 0 }
          : { type: "spring", duration: 0.35, bounce: 0 },
        opacity: {
          duration: 0.2,
          ease: EASE_OUT,
          delay: reduceMotion ? 0 : 0.05,
        },
      }}
    >
      <div className="group/row relative flex items-center gap-3 py-1.5 pr-1 pl-1.5">
        <FileThumb item={item} />

        <div className="min-w-0 flex-1">
          <p
            className="truncate font-medium text-sm text-zinc-900 leading-5 dark:text-zinc-100"
            title={name}
          >
            {name}
          </p>
          <p
            className={cn(
              "truncate text-[13px] tabular-nums leading-5",
              failed
                ? "text-red-600 dark:text-red-400"
                : "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {/* A reason needs the room more than the size does. */}
            {!failed && (
              <>
                {formatBytes(item.size)}
                <span
                  aria-hidden="true"
                  className="px-1 text-zinc-300 dark:text-zinc-600"
                >
                  ·
                </span>
              </>
            )}
            {statusLine(item)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {item.status === "done" && (
            <span className="flex size-8 items-center justify-center">
              <DoneCheck reduceMotion={reduceMotion} />
            </span>
          )}
          {item.status === "error" && (
            <button
              aria-label={`Retry ${name}`}
              className={cn(
                iconButton,
                "w-auto gap-1.5 bg-zinc-100 px-3 font-medium text-[13px] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              )}
              onClick={() => onRetry(item.id)}
              type="button"
            >
              <RotateCw aria-hidden="true" className="size-3" />
              <span className="max-[380px]:hidden">Retry</span>
            </button>
          )}
          <button
            aria-label={inFlight ? `Cancel ${name}` : `Remove ${name}`}
            className={iconButton}
            onClick={() => onRemove(item.id)}
            type="button"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      </div>
    </motion.li>
  );
};

/** What the drop zone shows: the pile of sheets, or one row once files exist. */
const DropZoneFace = ({
  compact,
  dragging,
  hint,
  hintId,
  isFull,
  showBrowse,
  title,
}: {
  compact: boolean;
  dragging: boolean;
  hint: string;
  hintId: string;
  isFull: boolean;
  showBrowse: boolean;
  title: string;
}) => (
  <>
    {/* Dashes only while files are in the air: they mark where to let go. */}
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full text-zinc-400 transition-opacity duration-150 dark:text-zinc-500",
        dragging ? "opacity-100" : "opacity-0"
      )}
    >
      <rect
        fill="none"
        height="calc(100% - 9px)"
        rx="16"
        stroke="currentColor"
        strokeDasharray="5 5"
        strokeLinecap="round"
        strokeWidth="1.5"
        width="calc(100% - 9px)"
        x="4.5"
        y="4.5"
      />
    </svg>

    <span
      aria-hidden={compact || undefined}
      className={cn(
        "absolute inset-x-4 top-0 flex h-[168px] flex-col items-center justify-center gap-4 transition-[opacity,filter] duration-200 ease-out",
        compact && "opacity-0 blur-[3px]"
      )}
    >
      <SheetPile open={dragging} />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100">
          {title}
          {showBrowse && (
            <span className="underline decoration-zinc-400 underline-offset-[3px] transition-colors duration-150 group-hover/zone:decoration-zinc-900 dark:decoration-zinc-500 dark:group-hover/zone:decoration-zinc-100">
              browse
            </span>
          )}
        </span>
        <span
          className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400"
          id={hintId}
        >
          {hint}
        </span>
      </span>
    </span>

    {/* With files in the list, the zone folds down to one row. */}
    <span
      aria-hidden={!compact || undefined}
      className={cn(
        "absolute inset-x-0 top-0 flex h-[60px] items-center gap-3 px-1.5 text-left transition-[opacity,filter] duration-200 ease-out",
        !compact && "opacity-0 blur-[3px]"
      )}
    >
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-zinc-700/70 dark:shadow-none",
          isFull
            ? "text-zinc-400 dark:text-zinc-500"
            : "text-zinc-900 dark:text-zinc-100"
        )}
      >
        <Plus className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate font-medium text-sm leading-5",
            isFull
              ? "text-zinc-500 dark:text-zinc-400"
              : "text-zinc-900 dark:text-zinc-100"
          )}
        >
          {isFull ? title : "Add more files"}
        </span>
        <span className="block truncate text-[13px] text-zinc-500 tabular-nums leading-5 dark:text-zinc-400">
          {hint}
        </span>
      </span>
    </span>
  </>
);

export default function FileUpload({
  onUpload,
  defaultFiles,
  onDefaultFileRemove,
  onUploadSuccess,
  onUploadError,
  onComplete,
  onFileRemove,
  acceptedFileTypes = NO_ACCEPTED_TYPES,
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  multiple = true,
  maxFiles = 5,
  uploadDelay = 2000,
  simulateFailure = false,
  validateFile,
  className,
  ...props
}: FileUploadProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [windowDrag, setWindowDrag] = useState(false);
  const [overZone, setOverZone] = useState(0);
  const reduceMotion = useReducedMotion();
  const baseId = useId();
  const [items, setItems] = useState<QueueItem[]>(() => {
    if (defaultFiles) {
      return attachedItems(baseId, defaultFiles);
    }
    return onUpload ? [] : exampleItems(baseId);
  });
  const hintId = `${baseId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLButtonElement>(null);
  const nextIndex = useRef(0);
  const controllers = useRef(new Map<string, AbortController>());
  const previewUrls = useRef(new Map<string, string>());
  const wasBusy = useRef(false);

  // Latest callbacks, read from async upload code without re-running effects.
  const latest = useRef({
    onUpload,
    onUploadSuccess,
    onUploadError,
    onComplete,
    uploadDelay,
    simulateFailure,
  });
  useEffect(() => {
    latest.current = {
      onUpload,
      onUploadSuccess,
      onUploadError,
      onComplete,
      uploadDelay,
      simulateFailure,
    };
  });

  const limit = multiple ? Math.max(1, maxFiles) : 1;
  const counted = items.filter((item) => item.status !== "rejected").length;
  const isFull = counted >= limit;

  const updateItem = useCallback(
    (id: string, patch: Partial<QueueItem>) =>
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      ),
    []
  );

  const runUpload = useCallback(
    (item: QueueItem) => {
      const controller = new AbortController();
      controllers.current.set(item.id, controller);
      const { signal } = controller;
      const cb = latest.current;

      const onProgress = (percent: number) => {
        if (!signal.aborted) {
          updateItem(item.id, { progress: clampProgress(percent) });
        }
      };
      const succeed = () => {
        if (signal.aborted) {
          return;
        }
        controllers.current.delete(item.id);
        updateItem(item.id, { status: "done", progress: 100 });
        if (item.file) {
          latest.current.onUploadSuccess?.(item.file);
        }
      };
      const fail = (reason: unknown) => {
        if (signal.aborted) {
          return;
        }
        controllers.current.delete(item.id);
        const error = {
          message:
            reason instanceof Error && reason.message
              ? reason.message
              : "Upload failed",
          code: "UPLOAD_FAILED",
        };
        updateItem(item.id, { status: "error", error });
        if (item.file) {
          latest.current.onUploadError?.(error, item.file);
        }
      };

      const { file } = item;
      if (cb.onUpload && file) {
        const upload = cb.onUpload;
        Promise.resolve()
          .then(() => upload(file, { onProgress, signal }))
          .then(succeed, fail);
        return;
      }
      const shouldFail =
        cb.simulateFailure && item.attempts === 1 && item.index % 3 === 1;
      simulateUpload({ onProgress, signal }, cb.uploadDelay, shouldFail).then(
        succeed,
        fail
      );
    },
    [updateItem]
  );

  // Scheduler: keep up to CONCURRENCY uploads in flight.
  useEffect(() => {
    const active = items.filter((item) => item.status === "uploading").length;
    const toStart = items
      .filter((item) => item.status === "queued")
      .slice(0, Math.max(0, CONCURRENCY - active))
      .filter((item) => !controllers.current.has(item.id))
      .map((item) => ({ ...item, attempts: item.attempts + 1 }));
    if (!toStart.length) {
      return;
    }
    const started = new Map(toStart.map((item) => [item.id, item]));
    setItems((prev) =>
      prev.map((item) => {
        const next = started.get(item.id);
        return next ? { ...next, status: "uploading", progress: 0 } : item;
      })
    );
    for (const item of toStart) {
      runUpload(item);
    }
  }, [items, runUpload]);

  // Settle: report once nothing is queued or in flight.
  useEffect(() => {
    const busy = items.some(
      (item) => item.status === "queued" || item.status === "uploading"
    );
    // Cancelling everything clears the list; that is not a completion.
    if (wasBusy.current && !busy && items.length > 0) {
      latest.current.onComplete?.(
        items.flatMap((item) =>
          item.status === "done" && item.file ? [item.file] : []
        )
      );
    }
    wasBusy.current = busy;
  }, [items]);

  // Abort uploads and free previews on unmount.
  useEffect(() => {
    const ctrl = controllers.current;
    const urls = previewUrls.current;
    return () => {
      for (const controller of ctrl.values()) {
        controller.abort();
      }
      ctrl.clear();
      for (const url of urls.values()) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  // A file dragged anywhere over the window wakes the drop zone, and a drop
  // that misses it does not make the browser navigate away to the file.
  useEffect(() => {
    let depth = 0;
    const onEnter = (e: globalThis.DragEvent) => {
      if (!isFileDrag(e)) {
        return;
      }
      depth += 1;
      setWindowDrag(true);
    };
    const onLeave = (e: globalThis.DragEvent) => {
      if (!isFileDrag(e)) {
        return;
      }
      depth = Math.max(0, depth - 1);
      if (depth === 0) {
        setWindowDrag(false);
      }
    };
    const onOver = (e: globalThis.DragEvent) => {
      if (isFileDrag(e)) {
        e.preventDefault();
      }
    };
    const onEnd = (e: globalThis.DragEvent) => {
      if (isFileDrag(e)) {
        e.preventDefault();
      }
      depth = 0;
      setWindowDrag(false);
      setOverZone(0);
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onEnd);
    window.addEventListener("dragend", onEnd);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onEnd);
      window.removeEventListener("dragend", onEnd);
    };
  }, []);

  const validate = useCallback(
    (file: File): FileError | null => {
      if (
        acceptedFileTypes.length &&
        !acceptedFileTypes.some((type) => matchesAcceptedType(file, type))
      ) {
        return {
          message: `Not ${describeAcceptedTypes(acceptedFileTypes)}`,
          code: "INVALID_FILE_TYPE",
        };
      }
      if (file.size > maxFileSize) {
        return {
          message: `Larger than ${formatBytes(maxFileSize)}`,
          code: "FILE_TOO_LARGE",
        };
      }
      return validateFile?.(file) ?? null;
    },
    [acceptedFileTypes, maxFileSize, validateFile]
  );

  const addFiles = useCallback(
    (fileList: FileList | File[] | null) => {
      const files = Array.from(fileList ?? []);
      if (!files.length) {
        return;
      }
      const { added, skipped } = buildItems(files, {
        room: Math.max(0, limit - counted),
        validate,
        nextId: () => {
          const index = nextIndex.current;
          nextIndex.current += 1;
          return { id: `${baseId}-${index}`, index };
        },
      });
      for (const item of added) {
        if (item.previewUrl) {
          previewUrls.current.set(item.id, item.previewUrl);
        }
        if (item.error && item.file) {
          onUploadError?.(item.error, item.file);
        }
      }
      setNotice(
        skipped
          ? `${skipped} ${skipped === 1 ? "file was" : "files were"} not added. The limit is ${limit}.`
          : null
      );
      if (added.length) {
        setItems((prev) => [...prev, ...added]);
      }
    },
    [baseId, counted, limit, onUploadError, validate]
  );

  const removeItem = useCallback(
    (id: string) => {
      controllers.current.get(id)?.abort();
      controllers.current.delete(id);
      const url = previewUrls.current.get(id);
      if (url) {
        URL.revokeObjectURL(url);
        previewUrls.current.delete(id);
      }
      const item = items.find((i) => i.id === id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setNotice(null);
      if (item?.file) {
        onFileRemove?.(item.file);
      } else if (item) {
        onDefaultFileRemove?.({
          name: item.name,
          size: item.size,
          previewUrl: item.previewUrl,
        });
      }
    },
    [items, onDefaultFileRemove, onFileRemove]
  );

  // The clicked button leaves with its row, so focus returns to the drop
  // zone instead of falling back to the page.
  const removeAndRefocus = useCallback(
    (id: string) => {
      removeItem(id);
      zoneRef.current?.focus({ preventScroll: true });
    },
    [removeItem]
  );

  const clearAll = useCallback(() => {
    for (const item of items) {
      removeItem(item.id);
    }
    zoneRef.current?.focus({ preventScroll: true });
  }, [items, removeItem]);

  const retryItem = useCallback(
    (id: string) =>
      updateItem(id, { status: "queued", progress: 0, error: undefined }),
    [updateItem]
  );

  const openPicker = () => {
    if (!isFull) {
      inputRef.current?.click();
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleZoneDrag = (e: DragEvent<HTMLButtonElement>) => {
    if (!isFileDrag(e)) {
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = isFull ? "none" : "copy";
    setOverZone(Math.max(1, countDraggedFiles(e.dataTransfer)));
  };

  const handleZoneLeave = (e: DragEvent<HTMLButtonElement>) => {
    if (
      e.relatedTarget instanceof Node &&
      e.currentTarget.contains(e.relatedTarget)
    ) {
      return;
    }
    setOverZone(0);
  };

  const handleZoneDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setOverZone(0);
    setWindowDrag(false);
    if (!isFull) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLButtonElement>) => {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      addFiles(e.clipboardData.files);
    }
  };

  const { done, failed, busy } = summarize(items);
  const { title, showBrowse, hint } = zoneCopy({
    isFull,
    overZone,
    windowDrag,
    multiple,
    limit,
    maxFileSize,
    acceptedFileTypes,
  });

  const armed = windowDrag && !isFull;
  const over = overZone > 0 && !isFull;
  const compact = items.length > 0 && !(armed || over);

  return (
    <div
      {...props}
      className={cn(
        "mx-auto w-full max-w-sm rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
    >
      <motion.button
        animate={{ height: compact ? 60 : 168 }}
        aria-describedby={hintId}
        aria-disabled={isFull || undefined}
        className={cn(
          "group/zone relative block w-full overflow-hidden rounded-[20px] text-center outline-none transition-colors duration-150 ease-out",
          "focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35",
          isFull
            ? "cursor-not-allowed bg-zinc-50 dark:bg-zinc-800/40"
            : "cursor-pointer bg-zinc-100/80 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800",
          over && "bg-zinc-200/80 dark:bg-zinc-700/70"
        )}
        initial={false}
        onClick={openPicker}
        onDragEnter={handleZoneDrag}
        onDragLeave={handleZoneLeave}
        onDragOver={handleZoneDrag}
        onDrop={handleZoneDrop}
        onPaste={handlePaste}
        ref={zoneRef}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: "spring", duration: 0.4, bounce: 0 }
        }
        type="button"
      >
        <DropZoneFace
          compact={compact}
          dragging={armed || over}
          hint={hint}
          hintId={hintId}
          isFull={isFull}
          showBrowse={showBrowse}
          title={title}
        />
      </motion.button>

      <input
        accept={acceptedFileTypes.join(",") || undefined}
        className="hidden"
        multiple={multiple}
        onChange={handleInputChange}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />

      {notice && (
        <p
          className="mt-2 px-3 text-[13px] text-red-600 dark:text-red-400"
          role="alert"
        >
          {notice}
        </p>
      )}

      <ul aria-label="Files" className={items.length ? "mt-1.5" : undefined}>
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <QueueRow
              item={item}
              key={item.id}
              onRemove={removeAndRefocus}
              onRetry={retryItem}
              reduceMotion={reduceMotion}
            />
          ))}
        </AnimatePresence>
      </ul>

      <AnimatePresence initial={false}>
        {items.length > 0 && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.2,
              ease: EASE_OUT,
            }}
          >
            <div className="flex items-center justify-between py-1 pr-1 pl-3">
              <output
                aria-live="polite"
                className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400"
              >
                <span className="text-zinc-900 dark:text-zinc-100">{done}</span>{" "}
                of {items.length} uploaded
                {failed > 0 && (
                  <span className="text-red-600 dark:text-red-400">
                    {" "}
                    · {failed} failed
                  </span>
                )}
              </output>
              <button
                className="rounded-full px-3 py-1.5 font-medium text-[13px] text-zinc-500 outline-none transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/20 active:text-zinc-600 dark:text-zinc-400 dark:active:text-zinc-300 dark:focus-visible:ring-white/25 dark:hover:text-zinc-100"
                onClick={clearAll}
                type="button"
              >
                {busy ? "Cancel all" : "Clear"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

FileUpload.displayName = "FileUpload";

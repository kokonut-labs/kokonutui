"use client";

/**
 * @author: @kokonutui
 * @description: Platform Picker
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowLeft, Check, Plus, Search } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PlatformAccount {
  /** Handle or name, as it reads on the platform. */
  name: string;
  /** Profile picture. Without one, the initial shows. */
  avatarUrl?: string;
}

export interface Platform {
  id: string;
  name: string;
  /** A mark for the tile. Known ids get one; others get their initial. */
  icon?: ReactNode;
  /** Accounts already connected on it. */
  accounts?: PlatformAccount[];
  /** What the connection lets you do, shown on the second step. */
  permissions?: string[];
}

export interface PlatformPickerProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  platforms?: Platform[];
  /** Accounts the plan allows. Shows a meter under the list. */
  limit?: number;
  /** Your app's mark, at the other end of the connection. */
  appIcon?: ReactNode;
  /**
   * Signs in on the picked platform. Resolve with the account it returned, or
   * reject to stay on the step. Leave it out for the demo.
   */
  onConnect?: (platform: Platform) => Promise<PlatformAccount>;
}

const face = (seed: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(seed)}&size=96&backgroundColor=e5e5e5`;

const DEMO_PERMISSIONS = [
  "Publish posts for you",
  "See how your posts are doing",
];
const DEMO_ACCOUNT: PlatformAccount = {
  name: "@junostudio",
  avatarUrl: face("Juno"),
};
const DEMO_PLATFORMS: Platform[] = [
  {
    id: "instagram",
    name: "Instagram",
    accounts: [{ name: "@juno.studio", avatarUrl: face("Juno") }],
  },
  { id: "tiktok", name: "TikTok" },
  { id: "youtube", name: "YouTube" },
  { id: "x", name: "X" },
  {
    id: "linkedin",
    name: "LinkedIn",
    accounts: [{ name: "Juno Marsh", avatarUrl: face("Marsh") }],
  },
  { id: "facebook", name: "Facebook" },
  { id: "threads", name: "Threads" },
  { id: "pinterest", name: "Pinterest" },
  { id: "bluesky", name: "Bluesky" },
  { id: "discord", name: "Discord" },
];

type Phase = "idle" | "connecting" | "connected" | "failed";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DEMO_CONNECT_MS = 1700;
/** How long the new account shows before the list comes back. */
const ARRIVED_MS = 1300;
const SEARCH_FROM = 7;
const DOTS = [0, 1, 2, 3, 4, 5, 6];

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35";

export default function PlatformPicker({
  title = "Connect an account",
  platforms = DEMO_PLATFORMS,
  limit = 5,
  appIcon,
  onConnect,
  className,
  ...props
}: PlatformPickerProps) {
  // Accounts connected here, until `platforms` lists them itself.
  const [added, setAdded] = useState<Record<string, PlatformAccount[]>>({});
  const [open, setOpen] = useState<Platform | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [arrived, setArrived] = useState<PlatformAccount | null>(null);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const accountsOf = (platform: Platform) => {
    const own = platform.accounts ?? [];
    const extra = (added[platform.id] ?? []).filter(
      (account) => !own.some((known) => known.name === account.name)
    );
    return [...own, ...extra];
  };
  const used = platforms.reduce((sum, p) => sum + accountsOf(p).length, 0);
  const isFull = used >= limit;
  const wanted = query.trim().toLowerCase();
  const found = platforms.filter((p) => p.name.toLowerCase().includes(wanted));

  const back = () => {
    const id = open?.id;
    setOpen(null);
    // The step that had the focus is leaving; hand it to the platform's row.
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLElement>(`[data-platform="${id}"]`)
        ?.focus({ preventScroll: true })
    );
  };

  const pick = (platform: Platform) => {
    setPhase("idle");
    setArrived(null);
    setOpen(platform);
  };

  const connect = async (platform: Platform) => {
    setPhase("connecting");
    try {
      let account = DEMO_ACCOUNT;
      if (onConnect) {
        account = await onConnect(platform);
      } else {
        await wait(DEMO_CONNECT_MS);
      }
      if (!mounted.current) {
        return;
      }
      setArrived(account);
      setPhase("connected");
      setAdded((all) => ({
        ...all,
        // Signing in twice with the same account counts once.
        [platform.id]: [
          ...(all[platform.id] ?? []).filter((a) => a.name !== account.name),
          account,
        ],
      }));
      await wait(ARRIVED_MS);
      if (mounted.current) {
        back();
      }
    } catch {
      if (mounted.current) {
        setPhase("failed");
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[460px] rounded-[28px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        {/* The list keeps its place while a platform is open on top of it, so
            the card never changes size. */}
        <div className="relative">
          <div
            className={cn(
              "transition-[opacity,filter] duration-200 ease-out",
              open && "opacity-0 blur-[3px]"
            )}
            inert={open !== null}
            ref={listRef}
          >
            <p className="px-3 pt-2.5 pb-3 font-semibold text-[17px] leading-6 tracking-[-0.015em]">
              {title}
            </p>
            {platforms.length >= SEARCH_FROM && (
              <SearchField onChange={setQuery} value={query} />
            )}
            <div
              className="grid grid-cols-2 content-start gap-1"
              // Searching must not make the card jump, so it keeps its rows.
              style={{ minHeight: Math.ceil(platforms.length / 2) * 60 - 4 }}
            >
              {found.map((platform) => (
                <PlatformRow
                  accounts={accountsOf(platform)}
                  key={platform.id}
                  onPick={() => pick(platform)}
                  platform={platform}
                />
              ))}
              {found.length === 0 && (
                <p className="col-span-2 px-3 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  Nothing called “{query.trim()}”
                </p>
              )}
            </div>
          </div>

          <AnimatePresence>
            {open && (
              <motion.div
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                className="absolute inset-0"
                exit={{
                  opacity: 0,
                  filter: "blur(3px)",
                  transition: { duration: 0.15 },
                }}
                initial={{ opacity: 0, filter: "blur(3px)", y: 6 }}
                key={open.id}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                <ConnectStep
                  account={arrived}
                  appIcon={appIcon}
                  isFull={isFull}
                  onBack={back}
                  onConnect={() => connect(open)}
                  phase={phase}
                  platform={open}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <PlanMeter limit={limit} used={used} />
      </div>
    </MotionConfig>
  );
}

function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative mb-2">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
      />
      <input
        aria-label="Search platforms"
        className={cn(
          "h-11 w-full rounded-[20px] bg-zinc-100 pr-4 pl-10 text-[16px] placeholder:text-zinc-500 sm:text-[15px] dark:bg-zinc-800 dark:placeholder:text-zinc-400 [&::-webkit-search-cancel-button]:hidden",
          FOCUS
        )}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.stopPropagation();
            onChange("");
          }
        }}
        placeholder="Search"
        type="search"
        value={value}
      />
    </div>
  );
}

function PlatformRow({
  platform,
  accounts,
  onPick,
}: {
  platform: Platform;
  accounts: PlatformAccount[];
  onPick: () => void;
}) {
  const [first] = accounts;
  const more = accounts.length - 1;
  return (
    <button
      className={cn(
        "group/row flex h-14 min-w-0 items-center gap-3 rounded-[18px] pr-2.5 pl-3 text-left transition-colors duration-150 ease-out hover:bg-zinc-100 dark:hover:bg-zinc-800",
        FOCUS
      )}
      data-platform={platform.id}
      onClick={onPick}
      type="button"
    >
      <Mark className="size-6 shrink-0" platform={platform} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-[15px] leading-5">
          {platform.name}
        </span>
        {first && (
          <span className="block truncate text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
            {first.name}
            {more > 0 && ` +${more}`}
          </span>
        )}
      </span>
      {first ? (
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="hidden sm:block"
          initial={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
        >
          <Avatar account={first} className="size-7 text-xs" />
        </motion.span>
      ) : (
        <Plus
          aria-hidden="true"
          className="mr-1.5 hidden size-4 shrink-0 text-zinc-400 transition-colors duration-150 group-hover/row:text-zinc-900 sm:block dark:text-zinc-500 dark:group-hover/row:text-zinc-100"
        />
      )}
    </button>
  );
}

function ConnectStep({
  platform,
  phase,
  account,
  appIcon,
  isFull,
  onBack,
  onConnect,
}: {
  platform: Platform;
  phase: Phase;
  account: PlatformAccount | null;
  appIcon?: ReactNode;
  isFull: boolean;
  onBack: () => void;
  onConnect: () => void;
}) {
  const titleRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

  const connected = phase === "connected";
  const busy = phase === "connecting" || connected;
  const heading: Record<Phase, string> = {
    idle: `Connect ${platform.name}`,
    connecting: `Waiting for ${platform.name}`,
    connected: `${platform.name} is connected`,
    failed: `${platform.name} didn't connect`,
  };

  return (
    <div className="flex h-full flex-col">
      <button
        aria-label="All platforms"
        className={cn(
          "flex size-10 items-center justify-center rounded-full text-zinc-500 transition-[color,background-color,opacity] duration-150 ease-out hover:bg-zinc-100 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-0 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
          FOCUS
        )}
        disabled={busy}
        onClick={onBack}
        type="button"
      >
        <ArrowLeft aria-hidden="true" className="size-[18px]" />
      </button>

      <div className="flex flex-1 flex-col items-center justify-center pb-3">
        <Wire appIcon={appIcon} phase={phase} platform={platform} />
        <p
          aria-live="polite"
          className="mt-6 text-center font-semibold text-[17px] leading-6 tracking-[-0.015em] outline-none"
          ref={titleRef}
          tabIndex={-1}
        >
          {heading[phase]}
        </p>
        <div className="relative mt-2 h-[76px] w-full">
          <AnimatePresence initial={false}>
            {connected && account ? (
              <motion.div
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                className="absolute inset-x-0 top-2 flex justify-center"
                initial={{ opacity: 0, y: -8, filter: "blur(3px)" }}
                key="account"
                transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.15 }}
              >
                <span className="flex items-center gap-2 rounded-full bg-zinc-100 py-1.5 pr-4 pl-1.5 font-medium text-[15px] dark:bg-zinc-800">
                  <Avatar account={account} className="size-8 text-[13px]" />
                  {account.name}
                </span>
              </motion.div>
            ) : (
              <motion.ul
                animate={{ opacity: phase === "connecting" ? 0.45 : 1 }}
                className="absolute inset-x-0 top-0 mx-auto flex w-fit flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-300"
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                initial={{ opacity: 0 }}
                key="permissions"
              >
                {(platform.permissions ?? DEMO_PERMISSIONS).map((line) => (
                  <li className="flex items-center gap-2 leading-6" key={line}>
                    <Check
                      aria-hidden="true"
                      className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                    {line}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>

      <button
        className={cn(
          "h-12 w-full shrink-0 rounded-[20px] bg-zinc-900 px-4 font-medium text-[15px] text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-zinc-700 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-white",
          FOCUS
        )}
        disabled={busy || isFull}
        onClick={onConnect}
        type="button"
      >
        {isFull && !busy && "Your plan has no free account"}
        {!isFull && phase === "failed" && "Try again"}
        {(busy || (!isFull && phase === "idle")) &&
          `Continue with ${platform.name}`}
      </button>
    </div>
  );
}

/** Your app, the platform, and the line that gets drawn between them. */
function Wire({
  platform,
  phase,
  appIcon,
}: {
  platform: Platform;
  phase: Phase;
  appIcon?: ReactNode;
}) {
  const end =
    "flex size-[72px] shrink-0 items-center justify-center rounded-[22px] bg-zinc-100 dark:bg-zinc-800";
  return (
    <div aria-hidden="true" className="flex items-center gap-3">
      <span className={end}>
        {appIcon ?? (
          <span className="flex size-9 items-center justify-center rounded-[11px] bg-[#e5484d] font-semibold text-[17px] text-white">
            J
          </span>
        )}
      </span>
      <span className="relative flex w-[84px] items-center justify-between">
        {DOTS.map((dot) => (
          <motion.span
            animate={
              phase === "connecting"
                ? { opacity: [0.25, 1, 0.25] }
                : { opacity: phase === "connected" ? 0 : 0.3 }
            }
            className={cn(
              "size-1.5 rounded-full",
              phase === "failed" ? "bg-rose-500" : "bg-current"
            )}
            key={dot}
            transition={
              phase === "connecting"
                ? {
                    duration: 1.1,
                    ease: "easeInOut",
                    repeat: Number.POSITIVE_INFINITY,
                    delay: dot * 0.09,
                  }
                : { duration: 0.2 }
            }
          />
        ))}
        <span
          className={cn(
            "absolute inset-x-0 h-1 rounded-full bg-emerald-500 transition-[clip-path] duration-400 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none",
            phase === "connected"
              ? "[clip-path:inset(0_0_0_0_round_9px)]"
              : "[clip-path:inset(0_100%_0_0_round_9px)]"
          )}
        />
        <AnimatePresence>
          {phase === "connected" && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="absolute left-1/2 -ml-3.5 flex size-7 items-center justify-center rounded-full bg-emerald-500 text-white ring-4 ring-white dark:ring-zinc-900"
              initial={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.25, ease: EASE_OUT, delay: 0.22 }}
            >
              <Check className="size-4" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className={end}>
        <Mark className="size-9" platform={platform} />
      </span>
    </div>
  );
}

function PlanMeter({ used, limit }: { used: number; limit: number }) {
  const slots = Array.from({ length: Math.min(limit, 10) }, (_, i) => i);
  const filled = (used / Math.max(limit, 1)) * slots.length;
  return (
    <div className="mt-2 flex h-10 items-center justify-between gap-4 px-3">
      <p className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
        {used} of {limit} {limit === 1 ? "account" : "accounts"} used
      </p>
      <span aria-hidden="true" className="flex gap-1">
        {slots.map((slot) => (
          <span
            className={cn(
              "h-1.5 w-4 rounded-full transition-colors duration-300 ease-out",
              slot < filled ? "bg-emerald-500" : "bg-zinc-200 dark:bg-zinc-700"
            )}
            key={slot}
          />
        ))}
      </span>
    </div>
  );
}

function Avatar({
  account,
  className,
}: {
  account: PlatformAccount;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 font-semibold text-zinc-600 uppercase dark:bg-zinc-700 dark:text-zinc-200",
        className
      )}
    >
      {account.name.replace("@", "").slice(0, 1)}
      {account.avatarUrl && (
        <span
          className="absolute inset-0 bg-center bg-cover"
          style={{ backgroundImage: `url("${account.avatarUrl}")` }}
        />
      )}
    </span>
  );
}

function Mark({
  platform,
  className,
}: {
  platform: Platform;
  className: string;
}) {
  return (
    <span
      className={cn(
        "flex items-center justify-center font-semibold [&>svg]:size-full",
        className
      )}
    >
      {platform.icon ?? MARKS[platform.id] ?? platform.name.slice(0, 1)}
    </span>
  );
}

const INSTAGRAM_TILE =
  "M204.15 18.143c-55.23 0-71.383.057-74.523.317-11.334.943-18.387 2.728-26.07 6.554-5.922 2.942-10.592 6.351-15.201 11.13-8.394 8.716-13.481 19.439-15.323 32.184-.895 6.188-1.156 7.45-1.209 39.056-.02 10.536 0 24.4 0 42.999 0 55.2.062 71.341.326 74.476.916 11.032 2.645 17.973 6.308 25.565 7 14.533 20.37 25.443 36.12 29.514 5.453 1.404 11.476 2.178 19.208 2.544 3.277.142 36.669.244 70.081.244 33.413 0 66.826-.04 70.02-.203 8.954-.422 14.153-1.12 19.901-2.606 15.852-4.09 28.977-14.838 36.12-29.575 3.591-7.409 5.412-14.614 6.236-25.07.18-2.28.255-38.626.255-74.924 0-36.304-.082-72.583-.26-74.863-.835-10.625-2.656-17.77-6.364-25.32-3.042-6.182-6.42-10.799-11.324-15.519-8.752-8.361-19.455-13.45-32.21-15.29-6.18-.894-7.41-1.158-39.033-1.213z";

function InstagramMark() {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 264.583 264.583">
      <defs>
        <radialGradient
          cx="199.788"
          cy="628.438"
          fx="199.788"
          fy="628.438"
          gradientTransform="matrix(-3.10797 .87652 -.6315 -2.23914 1345.65 1374.198)"
          gradientUnits="userSpaceOnUse"
          id={`${id}-e`}
          r="52.352"
        >
          <stop offset="0" stopColor="#ff005f" />
          <stop offset="1" stopColor="#fc01d8" />
        </radialGradient>
        <radialGradient
          cx="158.429"
          cy="578.088"
          fx="158.429"
          fy="578.088"
          gradientTransform="matrix(0 -4.03418 4.28018 0 -2332.227 942.236)"
          gradientUnits="userSpaceOnUse"
          id={`${id}-f`}
          r="52.352"
        >
          <stop offset="0" stopColor="#fc0" />
          <stop offset=".124" stopColor="#fc0" />
          <stop offset=".567" stopColor="#fe4a05" />
          <stop offset=".694" stopColor="#ff0f3f" />
          <stop offset="1" stopColor="#fe0657" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          cx="172.615"
          cy="600.692"
          fx="172.615"
          fy="600.692"
          gradientTransform="matrix(.67441 -1.16203 1.51283 .87801 -814.366 -47.835)"
          gradientUnits="userSpaceOnUse"
          id={`${id}-g`}
          r="65"
        >
          <stop offset="0" stopColor="#fc0" />
          <stop offset="1" stopColor="#fc0" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          cx="144.012"
          cy="51.337"
          fx="144.012"
          fy="51.337"
          gradientTransform="matrix(-2.3989 .67549 -.23008 -.81732 464.996 -26.404)"
          gradientUnits="userSpaceOnUse"
          id={`${id}-h`}
          r="67.081"
        >
          <stop offset="0" stopColor="#780cff" />
          <stop offset="1" stopColor="#820bff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d={INSTAGRAM_TILE}
        fill={`url(#${id}-e)`}
        transform="translate(-71.816 -18.143)"
      />
      <path
        d={INSTAGRAM_TILE}
        fill={`url(#${id}-f)`}
        transform="translate(-71.816 -18.143)"
      />
      <path
        d={INSTAGRAM_TILE}
        fill={`url(#${id}-g)`}
        transform="translate(-71.816 -18.143)"
      />
      <path
        d={INSTAGRAM_TILE}
        fill={`url(#${id}-h)`}
        transform="translate(-71.816 -18.143)"
      />
      <path
        d="M132.345 33.973c-26.716 0-30.07.117-40.563.594-10.472.48-17.62 2.136-23.876 4.567-6.47 2.51-11.958 5.87-17.426 11.335-5.472 5.464-8.834 10.948-11.354 17.412-2.44 6.252-4.1 13.397-4.57 23.858-.47 10.486-.593 13.838-.593 40.535 0 26.697.119 30.037.594 40.522.482 10.465 2.14 17.609 4.57 23.859 2.515 6.465 5.876 11.95 11.346 17.414 5.466 5.468 10.955 8.834 17.42 11.345 6.26 2.431 13.41 4.088 23.881 4.567 10.493.477 13.844.594 40.559.594 26.719 0 30.061-.117 40.555-.594 10.472-.48 17.63-2.136 23.888-4.567 6.468-2.51 11.948-5.877 17.414-11.345 5.472-5.464 8.834-10.949 11.354-17.412 2.419-6.252 4.079-13.398 4.57-23.858.472-10.486.595-13.828.595-40.525s-.123-30.047-.594-40.533c-.492-10.465-2.152-17.608-4.57-23.858-2.521-6.466-5.883-11.95-11.355-17.414-5.472-5.468-10.944-8.827-17.42-11.335-6.271-2.431-13.424-4.088-23.897-4.567-10.493-.477-13.834-.594-40.558-.594zm-8.825 17.715c2.62-.004 5.542 0 8.825 0 26.266 0 29.38.094 39.752.565 9.591.438 14.797 2.04 18.264 3.385 4.591 1.782 7.864 3.912 11.305 7.352 3.443 3.44 5.575 6.717 7.362 11.305 1.346 3.46 2.951 8.663 3.388 18.247.47 10.363.573 13.475.573 39.71 0 26.233-.102 29.346-.573 39.709-.44 9.584-2.042 14.786-3.388 18.247-1.783 4.587-3.919 7.854-7.362 11.292-3.443 3.441-6.712 5.57-11.305 7.352-3.463 1.352-8.673 2.95-18.264 3.388-10.37.47-13.486.573-39.752.573-26.268 0-29.38-.102-39.751-.573-9.592-.443-14.797-2.044-18.267-3.39-4.59-1.781-7.87-3.911-11.313-7.352-3.443-3.44-5.574-6.709-7.362-11.298-1.346-3.461-2.95-8.663-3.387-18.247-.472-10.363-.566-13.476-.566-39.726s.094-29.347.566-39.71c.438-9.584 2.04-14.786 3.387-18.25 1.783-4.588 3.919-7.865 7.362-11.305 3.443-3.441 6.722-5.57 11.313-7.357 3.468-1.351 8.675-2.949 18.267-3.389 9.075-.41 12.592-.532 30.926-.553zm61.337 16.322c-6.518 0-11.805 5.277-11.805 11.792 0 6.512 5.287 11.796 11.805 11.796 6.517 0 11.804-5.284 11.804-11.796 0-6.513-5.287-11.796-11.805-11.796zm-52.512 13.782c-27.9 0-50.519 22.603-50.519 50.482 0 27.879 22.62 50.471 50.52 50.471s50.51-22.592 50.51-50.471c0-27.879-22.613-50.482-50.513-50.482zm0 17.715c18.11 0 32.792 14.67 32.792 32.767 0 18.096-14.683 32.767-32.792 32.767-18.11 0-32.791-14.671-32.791-32.767 0-18.098 14.68-32.767 32.791-32.767z"
        fill="#fff"
      />
    </svg>
  );
}

// The brands' own marks, in their own colours (svgl.app).
const MARKS: Record<string, ReactNode> = {
  instagram: <InstagramMark />,
  tiktok: (
    <svg aria-hidden="true" viewBox="0 0 352.28 398.67">
      <path
        d="M137.17 156.98v-15.56c-5.34-.73-10.76-1.18-16.29-1.18C54.23 140.24 0 194.47 0 261.13c0 40.9 20.43 77.09 51.61 98.97-20.12-21.6-32.46-50.53-32.46-82.31 0-65.7 52.69-119.28 118.03-120.81Z"
        fill="#25f4ee"
      />
      <path
        d="M140.02 333c29.74 0 54-23.66 55.1-53.13l.11-263.2h48.08c-1-5.41-1.55-10.97-1.55-16.67h-65.67l-.11 263.2c-1.1 29.47-25.36 53.13-55.1 53.13-9.24 0-17.95-2.31-25.61-6.34C105.3 323.9 121.6 333 140.02 333ZM333.13 106V91.37c-18.34 0-35.43-5.45-49.76-14.8 12.76 14.65 30.09 25.22 49.76 29.43Z"
        fill="#25f4ee"
      />
      <path
        d="M283.38 76.57c-13.98-16.05-22.47-37-22.47-59.91h-17.59c4.63 25.02 19.48 46.49 40.06 59.91ZM120.88 205.92c-30.44 0-55.21 24.77-55.21 55.21 0 21.2 12.03 39.62 29.6 48.86-6.55-9.08-10.45-20.18-10.45-32.2 0-30.44 24.77-55.21 55.21-55.21 5.68 0 11.13.94 16.29 2.55v-67.05c-5.34-.73-10.76-1.18-16.29-1.18-.96 0-1.9.05-2.85.07v51.49c-5.16-1.61-10.61-2.55-16.29-2.55Z"
        fill="#fe2c55"
      />
      <path
        d="M333.13 106v51.04c-34.05 0-65.61-10.89-91.37-29.38v133.47c0 66.66-54.23 120.88-120.88 120.88-25.76 0-49.64-8.12-69.28-21.91 22.08 23.71 53.54 38.57 88.42 38.57 66.66 0 120.88-54.23 120.88-120.88V144.33c25.76 18.49 57.32 29.38 91.37 29.38v-65.68c-6.57 0-12.97-.71-19.14-2.03Z"
        fill="#fe2c55"
      />
      <path
        className="fill-black dark:fill-white"
        d="M241.76 261.13V127.66c25.76 18.49 57.32 29.38 91.37 29.38V106c-19.67-4.21-37-14.77-49.76-29.43-20.58-13.42-35.43-34.88-40.06-59.91h-48.08l-.11 263.2c-1.1 29.47-25.36 53.13-55.1 53.13-18.42 0-34.72-9.1-44.75-23.01-17.57-9.25-29.6-27.67-29.6-48.86 0-30.44 24.77-55.21 55.21-55.21 5.68 0 11.13.94 16.29 2.55v-51.49C71.83 158.5 19.14 212.08 19.14 277.78c0 31.78 12.34 60.71 32.46 82.31C71.23 373.87 95.12 382 120.88 382c66.65 0 120.88-54.23 120.88-120.88Z"
      />
    </svg>
  ),
  x: (
    <svg aria-hidden="true" viewBox="0 0 1200 1227">
      <path
        className="fill-black dark:fill-white"
        d="M714.163 519.284 1160.89 0h-105.86L667.137 450.887 357.328 0H0l468.492 681.821L0 1226.37h105.866l409.625-476.152 327.181 476.152H1200L714.137 519.284h.026ZM569.165 687.828l-47.468-67.894-377.686-540.24h162.604l304.797 435.991 47.468 67.894 396.2 566.721H892.476L569.165 687.854v-.026Z"
      />
    </svg>
  ),
  youtube: (
    <svg aria-hidden="true" viewBox="0 0 256 180">
      <path
        d="M250.346 28.075A32.18 32.18 0 0 0 227.69 5.418C207.824 0 127.87 0 127.87 0S47.912.164 28.046 5.582A32.18 32.18 0 0 0 5.39 28.24c-6.009 35.298-8.34 89.084.165 122.97a32.18 32.18 0 0 0 22.656 22.657c19.866 5.418 99.822 5.418 99.822 5.418s79.955 0 99.82-5.418a32.18 32.18 0 0 0 22.657-22.657c6.338-35.348 8.291-89.1-.164-123.134Z"
        fill="#f00"
      />
      <path d="m102.421 128.06 66.328-38.418-66.328-38.418z" fill="#fff" />
    </svg>
  ),
  linkedin: (
    <svg aria-hidden="true" viewBox="0 0 256 256">
      <path
        d="M218.123 218.127h-37.931v-59.403c0-14.165-.253-32.4-19.728-32.4-19.756 0-22.779 15.434-22.779 31.369v60.43h-37.93V95.967h36.413v16.694h.51a39.907 39.907 0 0 1 35.928-19.733c38.445 0 45.533 25.288 45.533 58.186l-.016 67.013ZM56.955 79.27c-12.157.002-22.014-9.852-22.016-22.009-.002-12.157 9.851-22.014 22.008-22.016 12.157-.003 22.014 9.851 22.016 22.008A22.013 22.013 0 0 1 56.955 79.27m18.966 138.858H37.95V95.967h37.97v122.16ZM237.033.018H18.89C8.58-.098.125 8.161-.001 18.471v219.053c.122 10.315 8.576 18.582 18.89 18.474h218.144c10.336.128 18.823-8.139 18.966-18.474V18.454c-.147-10.33-8.635-18.588-18.966-18.453"
        fill="#0A66C2"
      />
    </svg>
  ),
  facebook: (
    <svg aria-hidden="true" viewBox="0 0 666.667 666.667">
      <g transform="matrix(1.33333 0 0 -1.33333 -133.333 800)">
        <path
          d="M0 0c0 138.071-111.929 250-250 250S-500 138.071-500 0c0-117.245 80.715-215.622 189.606-242.638v166.242h-51.552V0h51.552v32.919c0 85.092 38.508 124.532 122.048 124.532 15.838 0 43.167-3.105 54.347-6.211V81.986c-5.901.621-16.149.932-28.882.932-40.993 0-56.832-15.528-56.832-55.9V0h81.659l-14.028-76.396h-67.631v-171.773C-95.927-233.218 0-127.818 0 0"
          fill="#0866ff"
          transform="translate(600 350)"
        />
        <path
          d="m0 0 14.029 76.396H-67.63v27.019c0 40.372 15.838 55.899 56.831 55.899 12.733 0 22.981-.31 28.882-.931v69.253c-11.18 3.106-38.509 6.212-54.347 6.212-83.539 0-122.048-39.441-122.048-124.533V76.396h-51.552V0h51.552v-166.242a250.559 250.559 0 0 1 60.394-7.362c10.254 0 20.358.632 30.288 1.831V0Z"
          fill="#fff"
          transform="translate(447.918 273.604)"
        />
      </g>
    </svg>
  ),
  threads: (
    <svg aria-hidden="true" viewBox="0 0 192 192">
      <path
        className="fill-black dark:fill-white"
        d="M141.537 88.988a66.667 66.667 0 0 0-2.518-1.143c-1.482-27.307-16.403-42.94-41.457-43.1h-.34c-14.986 0-27.449 6.396-35.12 18.036l13.779 9.452c5.73-8.695 14.724-10.548 21.348-10.548h.229c8.249.053 14.474 2.452 18.503 7.129 2.932 3.405 4.893 8.111 5.864 14.05-7.314-1.243-15.224-1.626-23.68-1.14-23.82 1.371-39.134 15.264-38.105 34.568.522 9.792 5.4 18.216 13.735 23.719 7.047 4.652 16.124 6.927 25.557 6.412 12.458-.683 22.231-5.436 29.049-14.127 5.178-6.6 8.453-15.153 9.899-25.93 5.937 3.583 10.337 8.298 12.767 13.966 4.132 9.635 4.373 25.468-8.546 38.376-11.319 11.308-24.925 16.2-45.488 16.351-22.809-.169-40.06-7.484-51.275-21.742C35.236 139.966 29.808 120.682 29.605 96c.203-24.682 5.63-43.966 16.133-57.317C56.954 24.425 74.204 17.11 97.013 16.94c22.975.17 40.526 7.52 52.171 21.847 5.71 7.026 10.015 15.86 12.853 26.162l16.147-4.308c-3.44-12.68-8.853-23.606-16.219-32.668C147.036 9.607 125.202.195 97.07 0h-.113C68.882.194 47.292 9.642 32.788 28.08 19.882 44.485 13.224 67.315 13.001 95.932L13 96v.067c.224 28.617 6.882 51.447 19.788 67.854C47.292 182.358 68.882 191.806 96.957 192h.113c24.96-.173 42.554-6.708 57.048-21.189 18.963-18.945 18.392-42.692 12.142-57.27-4.484-10.454-13.033-18.945-24.723-24.553ZM98.44 129.507c-10.44.588-21.286-4.098-21.82-14.135-.397-7.442 5.296-15.746 22.461-16.735 1.966-.114 3.895-.169 5.79-.169 6.235 0 12.068.606 17.371 1.765-1.978 24.702-13.58 28.713-23.802 29.274Z"
      />
    </svg>
  ),
  pinterest: (
    <svg aria-hidden="true" viewBox="0 0 256 256">
      <path
        d="M0 128.002c0 52.414 31.518 97.442 76.619 117.239c-.36-8.938-.064-19.668 2.228-29.393c2.461-10.391 16.47-69.748 16.47-69.748s-4.089-8.173-4.089-20.252c0-18.969 10.994-33.136 24.686-33.136c11.643 0 17.268 8.745 17.268 19.217c0 11.704-7.465 29.211-11.304 45.426c-3.207 13.578 6.808 24.653 20.203 24.653c24.252 0 40.586-31.149 40.586-68.055c0-28.054-18.895-49.052-53.262-49.052c-38.828 0-63.017 28.956-63.017 61.3c0 11.152 3.288 19.016 8.438 25.106c2.368 2.797 2.697 3.922 1.84 7.134c-.614 2.355-2.024 8.025-2.608 10.272c-.852 3.242-3.479 4.401-6.409 3.204c-17.884-7.301-26.213-26.886-26.213-48.902c0-36.361 30.666-79.961 91.482-79.961c48.87 0 81.035 35.364 81.035 73.325c0 50.213-27.916 87.726-69.066 87.726c-13.819 0-26.818-7.47-31.271-15.955c0 0-7.431 29.492-9.005 35.187c-2.714 9.869-8.026 19.733-12.883 27.421a127.897 127.897 0 0 0 36.277 5.249c70.684 0 127.996-57.309 127.996-128.005C256.001 57.309 198.689 0 128.005 0C57.314 0 0 57.309 0 128.002"
        fill="#CB1F27"
      />
    </svg>
  ),
  bluesky: (
    <svg aria-hidden="true" viewBox="0 0 256 226">
      <path
        d="M55.491 15.172c29.35 22.035 60.917 66.712 72.509 90.686 11.592-23.974 43.159-68.651 72.509-90.686C221.686-.727 256-13.028 256 26.116c0 7.818-4.482 65.674-7.111 75.068-9.138 32.654-42.436 40.983-72.057 35.942 51.775 8.812 64.946 38 36.501 67.187-54.021 55.433-77.644-13.908-83.696-31.676-1.11-3.257-1.63-4.78-1.637-3.485-.008-1.296-.527.228-1.637 3.485-6.052 17.768-29.675 87.11-83.696 31.676-28.445-29.187-15.274-58.375 36.5-67.187-29.62 5.041-62.918-3.288-72.056-35.942C4.482 91.79 0 33.934 0 26.116 0-13.028 34.314-.727 55.491 15.172Z"
        fill="#1185FE"
      />
    </svg>
  ),
  discord: (
    <svg aria-hidden="true" viewBox="0 0 256 199">
      <path
        d="M216.856 16.597A208.502 208.502 0 0 0 164.042 0c-2.275 4.113-4.933 9.645-6.766 14.046-19.692-2.961-39.203-2.961-58.533 0-1.832-4.4-4.55-9.933-6.846-14.046a207.809 207.809 0 0 0-52.855 16.638C5.618 67.147-3.443 116.4 1.087 164.956c22.169 16.555 43.653 26.612 64.775 33.193A161.094 161.094 0 0 0 79.735 175.3a136.413 136.413 0 0 1-21.846-10.632 108.636 108.636 0 0 0 5.356-4.237c42.122 19.702 87.89 19.702 129.51 0a131.66 131.66 0 0 0 5.355 4.237 136.07 136.07 0 0 1-21.886 10.653c4.006 8.02 8.638 15.67 13.873 22.848 21.142-6.58 42.646-16.637 64.815-33.213 5.316-56.288-9.08-105.09-38.056-148.36ZM85.474 135.095c-12.645 0-23.015-11.805-23.015-26.18s10.149-26.2 23.015-26.2c12.867 0 23.236 11.804 23.015 26.2.02 14.375-10.148 26.18-23.015 26.18Zm85.051 0c-12.645 0-23.014-11.805-23.014-26.18s10.148-26.2 23.014-26.2c12.867 0 23.236 11.804 23.015 26.2 0 14.375-10.148 26.18-23.015 26.18Z"
        fill="#5865F2"
      />
    </svg>
  ),
};

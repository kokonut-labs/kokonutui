"use client";

/**
 * @author: @dorianbaffier
 * @description: Navigation Menu
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Accordion } from "@base-ui/react/accordion";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { Popover } from "@base-ui/react/popover";
import {
  CalendarDays,
  ChevronDown,
  type LucideIcon,
  Mail,
  Package,
  Store,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface NavigationLink {
  title: string;
  href: string;
  description?: string;
  icon?: LucideIcon;
  /** Tailwind classes for the icon tile, e.g. "bg-sky-500/12 text-sky-700". */
  tone?: string;
  /** A short note beside the title, such as "3 open". */
  note?: string;
}

export interface NavigationGroup {
  label: string;
  links: NavigationLink[];
  /** A story with a photo, shown beside the links. */
  feature?: { title: string; caption: string; image: string; href: string };
}

export type NavigationItem = NavigationGroup | { label: string; href: string };

const ITEMS: NavigationItem[] = [
  {
    label: "Product",
    links: [
      {
        title: "Storefront",
        description: "A shop page in ten minutes",
        href: "#storefront",
        icon: Store,
        tone: "bg-orange-500/12 text-orange-700 dark:text-orange-400",
      },
      {
        title: "Orders",
        description: "Pack, ship and refund",
        href: "#orders",
        icon: Package,
        tone: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
      },
      {
        title: "Bookings",
        description: "Classes and private visits",
        href: "#bookings",
        icon: CalendarDays,
        tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
      },
      {
        title: "Newsletter",
        description: "Tell regulars what’s new",
        href: "#newsletter",
        icon: Mail,
        tone: "bg-rose-500/12 text-rose-700 dark:text-rose-400",
      },
    ],
  },
  {
    label: "Resources",
    feature: {
      title: "Sold out in an hour",
      caption: "How Claywork plans its drops",
      image:
        "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=560&q=75&auto=format&fit=crop",
      href: "#story",
    },
    links: [
      { title: "Guides", href: "#guides" },
      { title: "What’s new", href: "#new" },
      { title: "Community", href: "#community" },
      { title: "Help centre", href: "#help" },
    ],
  },
  {
    label: "Company",
    links: [
      { title: "About", href: "#about" },
      { title: "Careers", href: "#careers", note: "3 open" },
      { title: "Contact", href: "#contact" },
    ],
  },
  { label: "Pricing", href: "#pricing" },
];

/* One clock for the pill, the panel and what slides inside it. */
const CLOCK = {
  "--clock": "320ms",
  "--curve": "cubic-bezier(0.23,1,0.32,1)",
} as CSSProperties;
const MOVE = "duration-(--clock) ease-(--curve)";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";
const ROW =
  "rounded-xl text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800";
const TOP =
  "relative flex h-9 cursor-default select-none items-center gap-1 rounded-[10px] px-2.5 font-medium text-sm text-zinc-600 transition-colors duration-150 hover:text-zinc-950 data-popup-open:text-zinc-950 dark:text-zinc-400 dark:data-popup-open:text-zinc-50 dark:hover:text-zinc-50";
const SURFACE =
  "bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]";

function Mark() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 text-orange-500"
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path d="M0 10a10 10 0 0 1 10-10v10a10 10 0 0 1-10 10zM10 10A10 10 0 0 1 20 0v20H10z" />
    </svg>
  );
}

function LinkBody({ link }: { link: NavigationLink }) {
  const Icon = link.icon;
  return (
    <>
      {Icon && (
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-zinc-500/10",
            link.tone
          )}
        >
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-medium text-sm">{link.title}</span>
        {link.description && (
          <span className="mt-0.5 block text-[13px] text-zinc-500 leading-snug dark:text-zinc-400">
            {link.description}
          </span>
        )}
      </span>
      {link.note && (
        <span className="ml-auto rounded-full bg-emerald-500/12 px-2 py-0.5 font-medium text-emerald-700 text-xs tabular-nums dark:text-emerald-400">
          {link.note}
        </span>
      )}
    </>
  );
}

function Feature({
  feature,
}: {
  feature: NonNullable<NavigationGroup["feature"]>;
}) {
  return (
    <Base.Link
      className={cn(ROW, FOCUS, "group w-[232px] p-1.5")}
      closeOnClick
      href={feature.href}
    >
      <span
        className="block h-[104px] rounded-lg bg-center bg-cover bg-zinc-200 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] dark:bg-zinc-700 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]"
        style={{ backgroundImage: `url("${feature.image}")` }}
      />
      <span className="mt-2.5 block px-1 font-medium text-sm">
        {feature.title}
      </span>
      <span className="mt-0.5 block px-1 pb-1 text-[13px] text-zinc-500 leading-snug dark:text-zinc-400">
        {feature.caption}
      </span>
    </Base.Link>
  );
}

function Panel({ group }: { group: NavigationGroup }) {
  const rich = group.links.some((link) => link.description);
  return (
    <div className="flex gap-1.5 p-1.5">
      {group.feature && <Feature feature={group.feature} />}
      <ul
        className={cn(
          "grid content-start",
          rich ? "w-[492px] grid-cols-2 gap-0.5" : "w-[184px]"
        )}
      >
        {group.links.map((link) => (
          <li key={link.title}>
            <Base.Link
              className={cn(
                ROW,
                FOCUS,
                "flex items-center gap-3",
                rich ? "p-2" : "h-10 px-2.5"
              )}
              closeOnClick
              href={link.href}
            >
              <LinkBody link={link} />
            </Base.Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same links as one sheet, for headers too narrow for the row. */
function PhoneMenu({
  items,
  anchor,
}: {
  items: NavigationItem[];
  anchor: ComponentProps<typeof Popover.Positioner>["anchor"];
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const bar =
    "absolute h-0.5 w-4 rounded-full bg-current transition-[translate,rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Popover.Trigger
        aria-label={open ? "Close menu" : "Open menu"}
        className={cn(
          FOCUS,
          "group relative flex @min-[550px]:hidden size-10 items-center justify-center rounded-xl text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
        )}
      >
        <span
          className={cn(
            bar,
            "-translate-y-[3px] group-data-popup-open:translate-y-0 group-data-popup-open:rotate-45"
          )}
        />
        <span
          className={cn(
            bar,
            "translate-y-[3px] group-data-popup-open:translate-y-0 group-data-popup-open:-rotate-45"
          )}
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner anchor={anchor} className="z-50" sideOffset={8}>
          <Popover.Popup
            aria-label="Menu"
            className={cn(
              SURFACE,
              "max-h-(--available-height) w-(--anchor-width) origin-top overflow-y-auto overscroll-contain rounded-[20px] p-1.5 outline-none transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:-translate-y-2 data-starting-style:-translate-y-2 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity"
            )}
          >
            <Accordion.Root>
              {items.map((item) =>
                "links" in item ? (
                  <Accordion.Item key={item.label} value={item.label}>
                    <Accordion.Header>
                      <Accordion.Trigger
                        className={cn(
                          FOCUS,
                          "group flex h-12 w-full items-center justify-between rounded-[14px] px-3 font-medium text-base focus-visible:ring-inset"
                        )}
                      >
                        {item.label}
                        <ChevronDown
                          aria-hidden="true"
                          className="size-4 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-panel-open:rotate-180 motion-reduce:transition-none dark:text-zinc-500"
                        />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height,opacity] duration-[260ms] ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
                      <ul className="pb-2">
                        {item.links.map((link) => (
                          <li key={link.title}>
                            <a
                              className={cn(
                                ROW,
                                FOCUS,
                                "flex min-h-11 items-center gap-3 px-3 py-1.5 focus-visible:ring-inset"
                              )}
                              href={link.href}
                              onClick={close}
                            >
                              <LinkBody link={link} />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </Accordion.Panel>
                  </Accordion.Item>
                ) : (
                  <a
                    className={cn(
                      FOCUS,
                      "flex h-12 items-center rounded-[14px] px-3 font-medium text-base focus-visible:ring-inset"
                    )}
                    href={item.href}
                    key={item.label}
                    onClick={close}
                  >
                    {item.label}
                  </a>
                )
              )}
            </Accordion.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export interface NavigationMenuProps extends ComponentProps<"header"> {
  items?: NavigationItem[];
  logo?: ReactNode;
  /** What sits on the right: sign in, a button, a theme toggle. */
  actions?: ReactNode;
}

export default function NavigationMenu({
  items = ITEMS,
  logo = (
    <>
      <Mark />
      Nori
    </>
  ),
  actions = (
    <a
      className={cn(
        FOCUS,
        "flex h-9 items-center rounded-xl bg-zinc-900 px-3.5 font-medium text-sm text-white transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-offset-2 dark:bg-zinc-100 dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-white"
      )}
      href="#start"
    >
      Start free
    </a>
  ),
  className,
  style,
  ...props
}: NavigationMenuProps) {
  const header = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  // Where the pill sits. It stays put while hidden, and only slides between
  // two open menus, so it never flies in from the last place it was.
  const [pill, setPill] = useState({ x: 0, width: 0, slide: false });

  const change = (next: string | null) => {
    const trigger = list.current?.querySelector<HTMLElement>(
      `[data-menu="${CSS.escape(next ?? "")}"]`
    );
    if (next !== null && trigger) {
      setPill({
        x: trigger.offsetLeft,
        width: trigger.offsetWidth,
        slide: open !== null,
      });
    }
    setOpen(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <header
        className={cn("@container w-full", className)}
        style={{ ...CLOCK, ...style }}
        {...props}
      >
        <div
          className="flex h-14 items-center gap-3 rounded-[20px] bg-white pr-2 pl-4 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.05)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          ref={header}
        >
          <a
            className={cn(
              FOCUS,
              "flex items-center gap-2 rounded-lg font-semibold text-[15px] text-zinc-900 dark:text-zinc-50"
            )}
            href="#home"
          >
            {logo}
          </a>

          <Base.Root
            className="@min-[550px]:block hidden"
            closeDelay={120}
            delay={60}
            onValueChange={change}
            value={open}
          >
            <Base.List className="relative flex" ref={list}>
              <motion.span
                animate={{
                  x: pill.x,
                  width: pill.width,
                  opacity: open ? 1 : 0,
                }}
                aria-hidden="true"
                className="absolute inset-y-0 left-0 rounded-[10px] bg-zinc-100 dark:bg-zinc-800"
                initial={false}
                transition={{
                  duration: pill.slide ? 0.32 : 0,
                  ease: [0.23, 1, 0.32, 1],
                  opacity: { duration: 0.15 },
                }}
              />
              {items.map((item) =>
                "links" in item ? (
                  <Base.Item key={item.label} value={item.label}>
                    <Base.Trigger
                      className={cn(TOP, FOCUS, "group pr-2")}
                      data-menu={item.label}
                    >
                      {item.label}
                      <Base.Icon className="text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-popup-open:rotate-180 motion-reduce:transition-none dark:text-zinc-500">
                        <ChevronDown aria-hidden="true" className="size-3.5" />
                      </Base.Icon>
                    </Base.Trigger>
                    <Base.Content
                      className={cn(
                        "w-max transition-[opacity,translate]",
                        MOVE,
                        "data-ending-style:opacity-0 data-starting-style:opacity-0",
                        "data-starting-style:data-[activation-direction=left]:-translate-x-24 data-starting-style:data-[activation-direction=right]:translate-x-24",
                        "data-ending-style:data-[activation-direction=left]:translate-x-24 data-ending-style:data-[activation-direction=right]:-translate-x-24",
                        "data-ending-style:duration-150 motion-reduce:transition-opacity"
                      )}
                    >
                      <Panel group={item} />
                    </Base.Content>
                  </Base.Item>
                ) : (
                  <Base.Item key={item.label}>
                    <Base.Link
                      className={cn(
                        TOP,
                        FOCUS,
                        "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      )}
                      href={item.href}
                    >
                      {item.label}
                    </Base.Link>
                  </Base.Item>
                )
              )}
            </Base.List>

            <Base.Portal>
              <Base.Positioner
                align="start"
                alignOffset={-6}
                className={cn(
                  "z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom]",
                  MOVE,
                  // Fills the gap, so the pointer can cross to the panel.
                  "before:absolute before:inset-x-0 before:-top-5 before:h-5 data-instant:transition-none motion-reduce:transition-none"
                )}
                collisionAvoidance={{ side: "none" }}
                collisionPadding={16}
                sideOffset={20}
                style={CLOCK}
              >
                <Base.Popup
                  className={cn(
                    SURFACE,
                    "h-(--popup-height) w-(--popup-width) origin-top-left rounded-[18px] outline-none transition-[opacity,scale,width,height]",
                    MOVE,
                    "data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-150 motion-reduce:transition-opacity"
                  )}
                >
                  <Base.Viewport className="relative size-full overflow-hidden rounded-[18px]" />
                </Base.Popup>
              </Base.Positioner>
            </Base.Portal>
          </Base.Root>

          <div className="ml-auto flex items-center gap-1">
            {actions}
            <PhoneMenu anchor={header} items={items} />
          </div>
        </div>
      </header>
    </MotionConfig>
  );
}

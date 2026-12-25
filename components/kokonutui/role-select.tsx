"use client";

/**
 * @author: @dorianbaffier
 * @description: Role Select
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Select } from "@base-ui/react/select";
import {
  Check,
  ChevronDown,
  Eye,
  type LucideIcon,
  MessageCircle,
  Pencil,
  UserPlus,
} from "lucide-react";
import { type ComponentProps, useState } from "react";
import { cn } from "@/lib/utils";

const face = (seed: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(seed)}&size=96&backgroundColor=e5e5e5`;

export interface Role {
  value: string;
  label: string;
  /** Ids from `abilities` this role is allowed to do. */
  can: string[];
}

export interface Ability {
  id: string;
  label: string;
  icon: LucideIcon;
}

const DEMO_ABILITIES: Ability[] = [
  { id: "view", label: "View", icon: Eye },
  { id: "comment", label: "Comment", icon: MessageCircle },
  { id: "edit", label: "Edit", icon: Pencil },
  { id: "invite", label: "Invite", icon: UserPlus },
];

const DEMO_ROLES: Role[] = [
  {
    value: "admin",
    label: "Full access",
    can: ["view", "comment", "edit", "invite"],
  },
  { value: "editor", label: "Can edit", can: ["view", "comment", "edit"] },
  { value: "commenter", label: "Can comment", can: ["view", "comment"] },
  { value: "viewer", label: "Can view", can: ["view"] },
];

/** Row height and list padding, in px. */
const ROW = 36;
const PAD = 6;

export interface RoleSelectProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue"> {
  roles?: Role[];
  abilities?: Ability[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/**
 * A small select that opens with the current row under the pointer. Moving
 * through the roles lights up what each one lets a person do.
 */
export function RoleSelect({
  roles = DEMO_ROLES,
  abilities = DEMO_ABILITIES,
  value: controlled,
  defaultValue = "viewer",
  onValueChange,
  className,
  ...props
}: RoleSelectProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const [peek, setPeek] = useState<string | undefined>();
  // Hung so the current row opens right over the trigger.
  const current = Math.max(
    0,
    roles.findIndex((r) => r.value === value)
  );
  const shown = roles.find((r) => r.value === (peek ?? value)) ?? roles[0];

  return (
    <Select.Root
      items={roles}
      modal={false}
      onItemHighlighted={(next) => next && setPeek(next)}
      onOpenChange={(open) => !open && setPeek(undefined)}
      onValueChange={(next) => {
        if (next) {
          setInner(next);
          onValueChange?.(next);
        }
      }}
      value={value}
    >
      <Select.Trigger
        {...props}
        className={cn(
          "relative flex h-8 select-none items-center gap-1 rounded-lg pr-1.5 pl-2.5 text-[14px] text-zinc-600 outline-none transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-popup-open:bg-zinc-100 dark:text-zinc-400 dark:data-popup-open:bg-white/[0.08] dark:focus-visible:ring-blue-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
          className
        )}
      >
        <Select.Value />
        <ChevronDown aria-hidden="true" className="size-3.5 text-zinc-400" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="end"
          alignItemWithTrigger={false}
          className="z-50 outline-none"
          sideOffset={({ anchor }) =>
            -((anchor.height + ROW) / 2 + PAD + current * ROW)
          }
        >
          <Select.Popup className="w-[264px] origin-right rounded-2xl bg-white shadow-[0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none ring-1 ring-black/[0.08] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 dark:bg-zinc-900 dark:shadow-[0_16px_40px_-8px_rgb(0_0_0/0.7)] dark:ring-white/[0.12]">
            <Select.List className="p-1.5">
              {roles.map((role) => (
                <Select.Item
                  className="flex h-9 cursor-default select-none items-center justify-between rounded-[10px] px-2.5 text-[14px] text-zinc-700 outline-none data-highlighted:bg-zinc-100 data-highlighted:text-zinc-900 dark:text-zinc-300 dark:data-highlighted:bg-white/[0.08] dark:data-highlighted:text-zinc-50"
                  key={role.value}
                  label={role.label}
                  value={role.value}
                >
                  <Select.ItemText>{role.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check
                      aria-hidden="true"
                      className="size-4 text-blue-600 dark:text-blue-400"
                      strokeWidth={2.25}
                    />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
            <div
              aria-hidden="true"
              className="grid gap-1 border-black/[0.06] border-t px-2 py-3 dark:border-white/[0.08]"
              style={{
                gridTemplateColumns: `repeat(${abilities.length}, minmax(0, 1fr))`,
              }}
            >
              {abilities.map((ability, i) => {
                const on = shown.can.includes(ability.id);
                const Icon = ability.icon;
                return (
                  <span
                    className="flex flex-col items-center gap-1.5"
                    key={ability.id}
                  >
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full transition-colors duration-200",
                        on
                          ? "bg-blue-600 text-white dark:bg-blue-500"
                          : "bg-zinc-100 text-zinc-400 dark:bg-white/[0.06] dark:text-zinc-500"
                      )}
                      style={{ transitionDelay: `${i * 25}ms` }}
                    >
                      <Icon className="size-[15px]" />
                    </span>
                    <span
                      className={cn(
                        "text-[11.5px] leading-none transition-colors duration-200",
                        on
                          ? "text-zinc-900 dark:text-zinc-100"
                          : "text-zinc-500 dark:text-zinc-500"
                      )}
                    >
                      {ability.label}
                    </span>
                  </span>
                );
              })}
            </div>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

export interface Member {
  id: string;
  name: string;
  email: string;
  /** Photo address. Initials show without one. */
  image?: string;
  /** The `value` of one of the roles. */
  role: string;
}

const DEMO_MEMBERS: Member[] = [
  {
    id: "mina",
    name: "Mina Park",
    email: "mina@northwind.co",
    image: face("Mina Park"),
    role: "admin",
  },
  {
    id: "theo",
    name: "Theo Laurent",
    email: "theo@northwind.co",
    image: face("Theo Laurent"),
    role: "editor",
  },
  {
    id: "ananya",
    name: "Ananya Rao",
    email: "ananya@studiorao.com",
    image: face("Ananya Rao"),
    role: "viewer",
  },
];

export interface AccessListProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "title"> {
  title?: string;
  members?: Member[];
  roles?: Role[];
  /** What a role can allow, in the order shown under the list. */
  abilities?: Ability[];
  onRoleChange?: (id: string, role: string) => void;
}

/** The people on a page, each with a role select. */
export default function AccessList({
  title = "Who has access",
  members = DEMO_MEMBERS,
  roles,
  abilities,
  onRoleChange,
  className,
  ...props
}: AccessListProps) {
  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[400px] rounded-3xl bg-white p-5 pb-3 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
    >
      <p className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <ul className="mt-3">
        {members.map((member) => (
          <li className="flex items-center gap-3 py-2" key={member.id}>
            <span
              aria-hidden="true"
              className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 font-medium text-[12px] text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200"
            >
              {member.name
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
              {member.image ? (
                <span
                  className="absolute inset-0 bg-cover"
                  style={{ backgroundImage: `url("${member.image}")` }}
                />
              ) : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[14px] text-zinc-900 leading-5 dark:text-zinc-50">
                {member.name}
              </span>
              <span className="block truncate text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
                {member.email}
              </span>
            </span>
            <RoleSelect
              abilities={abilities}
              aria-label={`Access for ${member.name}`}
              className="-mr-1.5"
              defaultValue={member.role}
              onValueChange={(role) => onRoleChange?.(member.id, role)}
              roles={roles}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

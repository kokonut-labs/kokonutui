"use client";

import { Archive, Clock, Reply, Search, Send, Star } from "lucide-react";
import { useRef, useState } from "react";
import CommandButton, { CommandHint } from "./command-button";

const ICON = "size-4";
const ACTIONS = [
  { label: "Reply", done: "Reply started", keys: "mod+j", icon: Reply },
  { label: "Archive", done: "Archived", keys: "mod+e", icon: Archive },
  { label: "Snooze", done: "Snoozed until 9:00", keys: "mod+u", icon: Clock },
  { label: "Star", done: "Starred", keys: "mod+b", icon: Star },
  { label: "Search", done: "Search opened", keys: "mod+k", icon: Search },
  { label: "Send", done: "Sent", keys: "mod+enter", icon: Send },
];

export default function CommandButtonDemo() {
  const [last, setLast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center gap-8">
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-6">
        {ACTIONS.map(({ label, done, keys, icon: Icon }) => (
          <CommandButton
            icon={<Icon className={ICON} />}
            key={label}
            onClick={() => {
              setLast(done);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setLast(""), 1600);
            }}
            shortcut={keys}
          >
            {label}
          </CommandButton>
        ))}
      </div>
      <div className="grid h-8 place-items-center">
        {last ? (
          <output className="font-medium text-[13px] text-emerald-700 dark:text-emerald-400">
            {last}
          </output>
        ) : (
          <CommandHint />
        )}
      </div>
    </div>
  );
}

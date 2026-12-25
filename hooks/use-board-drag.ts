import { animate, motionValue } from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

/** Card ids per column, in order. */
export type Order = Record<string, string[]>;

export interface Lift {
  id: string;
  width: number;
  height: number;
  by: "pointer" | "keys";
}

const LONG_PRESS = 220;
const EDGE = 48;

const place = (
  order: Order,
  id: string,
  column: string,
  index: number
): Order => {
  const next: Order = {};
  for (const [key, ids] of Object.entries(order)) {
    next[key] = ids.filter((i) => i !== id);
  }
  next[column].splice(index, 0, id);
  return next;
};

const find = (order: Order, id: string) => {
  for (const [column, ids] of Object.entries(order)) {
    const index = ids.indexOf(id);
    if (index >= 0) {
      return { column, index };
    }
  }
  return { column: Object.keys(order)[0], index: 0 };
};

/**
 * Drags cards between columns: with a mouse at once, on touch after a short
 * press (so the page still scrolls), and with Space and the arrows.
 */
export function useBoardDrag({
  initial,
  label,
  columnLabel,
  onMove,
}: {
  initial: Order;
  label: (id: string) => string;
  columnLabel: (column: string) => string;
  onMove?: (id: string, column: string, index: number) => void;
}) {
  const [order, setOrder] = useState(initial);
  const [lift, setLift] = useState<Lift | null>(null);
  const [said, setSaid] = useState("");
  const [pos] = useState(() => ({ x: motionValue(0), y: motionValue(0) }));
  const orderRef = useRef(order);
  const before = useRef<Order | null>(null);
  const columns = useRef(new Map<string, HTMLElement>());
  const cards = useRef(new Map<string, HTMLElement>());
  const cleanup = useRef<(() => void) | null>(null);

  // New cards from outside replace the order. The key compares what is in it,
  // so passing the same board again changes nothing.
  const key = JSON.stringify(initial);
  const [seen, setSeen] = useState(key);
  const fresh = key === seen ? order : initial;
  if (key !== seen) {
    setSeen(key);
    setOrder(initial);
  }

  useEffect(() => {
    orderRef.current = fresh;
  });
  useEffect(() => () => cleanup.current?.(), []);

  const update = useCallback((next: Order) => {
    orderRef.current = next;
    setOrder(next);
  }, []);

  const finish = useCallback(
    (id: string, cancelled: boolean) => {
      if (cancelled && before.current) {
        update(before.current);
      }
      const to = find(orderRef.current, id);
      const from = before.current && find(before.current, id);
      if (
        !cancelled &&
        from &&
        (from.column !== to.column || from.index !== to.index)
      ) {
        onMove?.(id, to.column, to.index);
        setSaid(
          `${label(id)} moved to ${columnLabel(to.column)}, position ${to.index + 1}.`
        );
      } else if (cancelled) {
        setSaid(`${label(id)} put back.`);
      }
      before.current = null;
    },
    [columnLabel, label, onMove, update]
  );

  /** The slot between a column's cards for a card with its centre at `middle`. */
  const slotIn = (column: string, id: string, middle: number) => {
    let index = 0;
    for (const other of orderRef.current[column]) {
      const el = cards.current.get(other);
      const parent = el?.offsetParent;
      if (other === id || !(el && parent)) {
        continue;
      }
      // offsetTop ignores transforms, so cards sliding out of the way don't
      // change the answer.
      const top =
        parent.getBoundingClientRect().top + el.offsetTop - parent.scrollTop;
      if (middle > top + el.offsetHeight / 2) {
        index++;
      }
    }
    return index;
  };

  /** The column nearest the pointer, and the slot in it. */
  const target = (id: string, x: number, middle: number) => {
    let column: string | null = null;
    let near = Number.POSITIVE_INFINITY;
    for (const [name, el] of columns.current) {
      const box = el.getBoundingClientRect();
      const off = Math.max(box.left - x, x - box.right, 0);
      if (off < near) {
        near = off;
        column = name;
      }
    }
    return column ? { column, index: slotIn(column, id, middle) } : null;
  };

  const begin = (
    id: string,
    startX: number,
    startY: number,
    pointer: number
  ) => {
    const el = cards.current.get(id);
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const grab = { x: startX - rect.left, y: startY - rect.top };
    let point = { x: startX, y: startY };
    let frame = 0;
    before.current = orderRef.current;
    pos.x.jump(rect.left);
    pos.y.jump(rect.top);
    setLift({ id, width: rect.width, height: rect.height, by: "pointer" });
    const scroller = el.closest<HTMLElement>("[data-board]");

    const apply = () => {
      const to = target(id, point.x, point.y - grab.y + rect.height / 2);
      if (!to) {
        return;
      }
      const now = find(orderRef.current, id);
      if (now.column !== to.column || now.index !== to.index) {
        update(place(orderRef.current, id, to.column, to.index));
      }
    };
    // Near an edge the board scrolls, faster the closer the card gets.
    const loop = () => {
      if (scroller && scroller.scrollWidth > scroller.clientWidth) {
        const b = scroller.getBoundingClientRect();
        // Past the right edge, or short of the left one.
        const over =
          Math.max(0, point.x - (b.right - EDGE)) +
          Math.min(0, point.x - (b.left + EDGE));
        if (over) {
          scroller.scrollLeft += over / 5;
          apply();
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) {
        return;
      }
      point = { x: e.clientX, y: e.clientY };
      pos.x.set(point.x - grab.x);
      pos.y.set(point.y - grab.y);
      apply();
    };
    const end = (cancelled: boolean) => {
      stop();
      finish(id, cancelled);
      // Wait for the slot to be drawn, then settle into it.
      requestAnimationFrame(() => {
        const slot = cards.current.get(id)?.getBoundingClientRect();
        if (
          !slot ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          setLift(null);
          return;
        }
        const spring = {
          type: "spring",
          visualDuration: 0.26,
          bounce: 0.12,
        } as const;
        animate(pos.y, slot.top, spring);
        animate(pos.x, slot.left, spring).then(() =>
          setLift((l) => (l?.id === id ? null : l))
        );
      });
    };
    const up = (e: PointerEvent) => e.pointerId === pointer && end(false);
    const cancel = () => end(true);
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        end(true);
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", esc);
      cleanup.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", esc);
    cleanup.current = stop;
  };

  const onPointerDown = (id: string) => (e: ReactPointerEvent) => {
    if (
      e.button !== 0 ||
      lift ||
      (e.target as HTMLElement).closest("[data-no-drag]")
    ) {
      return;
    }
    const { clientX, clientY, pointerId, pointerType } = e;
    const touch = pointerType !== "mouse";
    let dragging = false;
    const start = () => {
      quit();
      dragging = true;
      begin(id, clientX, clientY, pointerId);
    };
    if (touch) {
      // On the card itself: it leaves the page when it changes place, and from
      // then on its touches no longer reach the window.
      const card = e.currentTarget;
      const hold = (t: Event) => dragging && t.preventDefault();
      const done = () => {
        card.removeEventListener("touchmove", hold);
        card.removeEventListener("touchend", done);
        card.removeEventListener("touchcancel", done);
      };
      card.addEventListener("touchmove", hold, { passive: false });
      card.addEventListener("touchend", done);
      card.addEventListener("touchcancel", done);
    }
    const timer = touch ? setTimeout(start, LONG_PRESS) : undefined;
    const move = (m: PointerEvent) => {
      const far = Math.hypot(m.clientX - clientX, m.clientY - clientY);
      if (touch ? far > 10 : far > 4) {
        if (touch) {
          quit();
        } else {
          start();
        }
      }
    };
    const quit = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", quit);
      window.removeEventListener("pointercancel", quit);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", quit);
    window.addEventListener("pointercancel", quit);
  };

  /** Space picks a card up and drops it, Enter only drops it. */
  const pickOrDrop = (id: string, held: boolean) => {
    if (held) {
      finish(id, false);
      setLift(null);
    } else if (!lift) {
      before.current = orderRef.current;
      setLift({ id, width: 0, height: 0, by: "keys" });
      setSaid(
        `${label(id)} picked up. Arrows move it, Space drops it, Escape puts it back.`
      );
    }
  };

  const step = (id: string, arrow: string) => {
    const names = Object.keys(orderRef.current);
    const now = find(orderRef.current, id);
    const across = { ArrowLeft: -1, ArrowRight: 1 }[arrow] ?? 0;
    const down = { ArrowUp: -1, ArrowDown: 1 }[arrow] ?? 0;
    const column = names[names.indexOf(now.column) + across] ?? now.column;
    const room = orderRef.current[column].filter((i) => i !== id).length;
    const index = Math.min(room, Math.max(0, now.index + down));
    if (column === now.column && index === now.index) {
      return;
    }
    update(place(orderRef.current, id, column, index));
    setSaid(`${columnLabel(column)}, position ${index + 1}.`);
    // Moving to another column remounts the card, so focus follows it.
    requestAnimationFrame(() => cards.current.get(id)?.focus());
  };

  const onKeyDown = (id: string) => (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) {
      return;
    }
    const held = lift?.id === id && lift.by === "keys";
    if (e.key === " " || (held && e.key === "Enter")) {
      e.preventDefault();
      pickOrDrop(id, held);
    } else if (held && e.key === "Escape") {
      finish(id, true);
      setLift(null);
    } else if (held && e.key.startsWith("Arrow")) {
      e.preventDefault();
      step(id, e.key);
    }
  };

  const setMap =
    (map: Map<string, HTMLElement>, key: string) =>
    (el: HTMLElement | null) => {
      if (el) {
        map.set(key, el);
      } else {
        map.delete(key);
      }
    };

  return {
    order: fresh,
    lift,
    /** Where the lifted card is, in viewport px. */
    x: pos.x,
    y: pos.y,
    said,
    columnRef: (key: string) => setMap(columns.current, key),
    cardProps: (id: string) => ({
      ref: setMap(cards.current, id),
      onPointerDown: onPointerDown(id),
      onKeyDown: onKeyDown(id),
      tabIndex: 0,
      role: "button",
      "aria-roledescription": "Draggable card",
      "aria-pressed": lift?.id === id,
    }),
  };
}

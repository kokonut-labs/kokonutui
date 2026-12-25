import { seeded } from "./kit";

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  /** Prices through the day, the first is the open and the last the close. */
  path: number[];
}

const DAY = 86_400_000;
const STEPS = 26;

/** Weekday candles built from a real path, so high and low have a moment. */
export function demoCandles(
  count: number,
  end: string,
  seed: number,
  from: number,
  drift = 0.0006
): Candle[] {
  const random = seeded(seed);
  const times: number[] = [];
  for (let t = Date.parse(`${end}T00:00:00Z`); times.length < count; t -= DAY) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) {
      times.unshift(t);
    }
  }
  let price = from;
  let mood = 0;
  return times.map((time) => {
    mood = mood * 0.86 + (random() - 0.5) * 0.013;
    const swing = 0.0046 + random() * 0.0052;
    price *= 1 + (random() - 0.5) * 0.004;
    const path = [price];
    let pull = 0;
    for (let i = 1; i < STEPS; i++) {
      pull = pull * 0.42 + (random() - 0.5) * swing;
      price *= 1 + pull + (mood + drift) / STEPS;
      path.push(price);
    }
    const high = Math.max(...path);
    const low = Math.min(...path);
    return {
      time,
      open: path[0],
      high,
      low,
      close: price,
      volume: Math.round(
        (0.5 + random() * 0.6 + ((high - low) / price) * 26) * 1000
      ),
      path,
    };
  });
}

export const dayOf = (time: number, year = false) =>
  new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(year && { year: "numeric" }),
    timeZone: "UTC",
  });

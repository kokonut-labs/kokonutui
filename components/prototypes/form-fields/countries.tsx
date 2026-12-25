import type { ReactNode } from "react";

export interface Country {
  code: string;
  name: string;
  dial: string;
  /** How the national number is grouped. */
  groups: number[];
  /** Dialled before a national number at home, dropped abroad. */
  trunk?: string;
  /** A sample number, national digits. */
  sample: string;
  /** Where the map flies to: longitude, latitude. */
  at: [number, number];
  city: string;
  timeZone: string;
}

export const COUNTRIES: Country[] = [
  {
    code: "US",
    name: "United States",
    dial: "1",
    groups: [3, 3, 4],
    sample: "4155550132",
    at: [-96, 39],
    city: "New York",
    timeZone: "America/New_York",
  },
  {
    code: "GB",
    name: "United Kingdom",
    dial: "44",
    groups: [4, 6],
    trunk: "0",
    sample: "7700900123",
    at: [-2, 53],
    city: "London",
    timeZone: "Europe/London",
  },
  {
    code: "FR",
    name: "France",
    dial: "33",
    groups: [1, 2, 2, 2, 2],
    trunk: "0",
    sample: "612345678",
    at: [2.5, 46.5],
    city: "Paris",
    timeZone: "Europe/Paris",
  },
  {
    code: "DE",
    name: "Germany",
    dial: "49",
    groups: [3, 4, 4],
    trunk: "0",
    sample: "15123456789",
    at: [10, 51],
    city: "Berlin",
    timeZone: "Europe/Berlin",
  },
  {
    code: "ES",
    name: "Spain",
    dial: "34",
    groups: [3, 3, 3],
    sample: "612345678",
    at: [-3.5, 40],
    city: "Madrid",
    timeZone: "Europe/Madrid",
  },
  {
    code: "IT",
    name: "Italy",
    dial: "39",
    groups: [3, 3, 4],
    sample: "3123456789",
    at: [12.5, 43],
    city: "Rome",
    timeZone: "Europe/Rome",
  },
  {
    code: "NL",
    name: "Netherlands",
    dial: "31",
    groups: [1, 4, 4],
    trunk: "0",
    sample: "612345678",
    at: [5.3, 52],
    city: "Amsterdam",
    timeZone: "Europe/Amsterdam",
  },
  {
    code: "SE",
    name: "Sweden",
    dial: "46",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "701234567",
    at: [15, 62],
    city: "Stockholm",
    timeZone: "Europe/Stockholm",
  },
  {
    code: "CH",
    name: "Switzerland",
    dial: "41",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "781234567",
    at: [8, 47],
    city: "Zurich",
    timeZone: "Europe/Zurich",
  },
  {
    code: "JP",
    name: "Japan",
    dial: "81",
    groups: [2, 4, 4],
    trunk: "0",
    sample: "9012345678",
    at: [138, 37],
    city: "Tokyo",
    timeZone: "Asia/Tokyo",
  },
  {
    code: "KR",
    name: "South Korea",
    dial: "82",
    groups: [2, 4, 4],
    trunk: "0",
    sample: "1020005678",
    at: [127.8, 36.5],
    city: "Seoul",
    timeZone: "Asia/Seoul",
  },
  {
    code: "TH",
    name: "Thailand",
    dial: "66",
    groups: [2, 3, 4],
    trunk: "0",
    sample: "812345678",
    at: [101, 15],
    city: "Bangkok",
    timeZone: "Asia/Bangkok",
  },
  {
    code: "SG",
    name: "Singapore",
    dial: "65",
    groups: [4, 4],
    sample: "81234567",
    at: [103.8, 1.35],
    city: "Singapore",
    timeZone: "Asia/Singapore",
  },
  {
    code: "VN",
    name: "Vietnam",
    dial: "84",
    groups: [2, 3, 2, 2],
    trunk: "0",
    sample: "912345678",
    at: [106.5, 16.5],
    city: "Hanoi",
    timeZone: "Asia/Ho_Chi_Minh",
  },
  {
    code: "ID",
    name: "Indonesia",
    dial: "62",
    groups: [3, 4, 4],
    trunk: "0",
    sample: "81234567890",
    at: [117, -2],
    city: "Jakarta",
    timeZone: "Asia/Jakarta",
  },
  {
    code: "IN",
    name: "India",
    dial: "91",
    groups: [5, 5],
    trunk: "0",
    sample: "8123456789",
    at: [79, 22],
    city: "Mumbai",
    timeZone: "Asia/Kolkata",
  },
  {
    code: "AU",
    name: "Australia",
    dial: "61",
    groups: [3, 3, 3],
    trunk: "0",
    sample: "412345678",
    at: [134, -25],
    city: "Sydney",
    timeZone: "Australia/Sydney",
  },
  {
    code: "CA",
    name: "Canada",
    dial: "1",
    groups: [3, 3, 4],
    sample: "5065550134",
    at: [-98, 56],
    city: "Toronto",
    timeZone: "America/Toronto",
  },
  {
    code: "BR",
    name: "Brazil",
    dial: "55",
    groups: [2, 5, 4],
    trunk: "0",
    sample: "11961234567",
    at: [-52, -10],
    city: "São Paulo",
    timeZone: "America/Sao_Paulo",
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    dial: "971",
    groups: [2, 3, 4],
    trunk: "0",
    sample: "501234567",
    at: [54.5, 24],
    city: "Dubai",
    timeZone: "Asia/Dubai",
  },
];

const byCode = new Map(COUNTRIES.map((country) => [country.code, country]));
export const countryOf = (code: string) => byCode.get(code) ?? COUNTRIES[0];

export const maxDigits = (country: Country) =>
  country.groups.reduce((sum, size) => sum + size, 0);

export function group(digits: string, groups: number[]) {
  const out: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) {
      break;
    }
    out.push(digits.slice(at, at + size));
    at += size;
  }
  return out.join(" ");
}

const NOT_DIGIT = /\D/g;
const CANADA =
  /^1(204|226|236|249|250|289|306|343|365|403|416|418|431|437|438|450|506|514|519|548|579|581|587|604|613|639|647|672|705|709|778|780|782|807|819|825|867|873|902|905)/;

/**
 * Reads whatever was typed, pasted or autofilled. A number that starts with
 * "+" or "00" also picks the country once its code is known.
 */
export function readPhone(raw: string, current: Country) {
  const trimmed = raw.trim();
  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  let digits = raw.replace(NOT_DIGIT, "");
  if (international) {
    if (trimmed.startsWith("00")) {
      digits = digits.slice(2);
    }
    const found = CANADA.test(digits)
      ? countryOf("CA")
      : COUNTRIES.find((country) => digits.startsWith(country.dial));
    if (!found) {
      return { country: current, digits: "", draft: `+${digits}` };
    }
    return {
      country: found,
      digits: digits.slice(found.dial.length).slice(0, maxDigits(found)),
      draft: null,
    };
  }
  if (current.trunk && digits.startsWith(current.trunk)) {
    digits = digits.slice(current.trunk.length);
  }
  return {
    country: current,
    digits: digits.slice(0, maxDigits(current)),
    draft: null,
  };
}

const across = (...colors: string[]) =>
  colors.map((color, i) => (
    <rect
      fill={color}
      height="20"
      key={color + i.toString()}
      width={30 / colors.length + 0.1}
      x={(30 / colors.length) * i}
    />
  ));
const down = (colors: string[], heights?: number[]) => {
  let y = 0;
  return colors.map((color, i) => {
    const h = heights?.[i] ?? 20 / colors.length;
    const rect = (
      <rect
        fill={color}
        height={h + 0.1}
        key={color + i.toString()}
        width="30"
        y={y}
      />
    );
    y += h;
    return rect;
  });
};
const star = (cx: number, cy: number, r: number, turn = 0) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2 + turn;
    const q = i % 2 ? r * 0.4 : r;
    return `${(cx + Math.cos(a) * q).toFixed(2)} ${(cy + Math.sin(a) * q).toFixed(2)}`;
  }).join("L")}Z`;

const UNION = (
  <>
    <rect fill="#012169" height="20" width="30" />
    <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
    <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
    <path d="M15 0V20M0 10H30" stroke="#fff" strokeWidth="6.600" />
    <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="4" />
  </>
);

const trigram = (x: number, y: number, turn: number, broken: boolean[]) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
    {broken.map((isBroken, i) => (
      <path
        d={isBroken ? "M-2.200 0H-.3M.3 0H2.200" : "M-2.200 0H2.200"}
        key={`bar-${i.toString()}`}
        stroke="#111"
        strokeWidth=".8"
        transform={`translate(0 ${(i - 1) * 1.25})`}
      />
    ))}
  </g>
);

/** Flags on a 30 x 20 grid. Emoji flags don't draw on Windows. */
export const FLAGS: Record<string, ReactNode> = {
  FR: across("#0055A4", "#fff", "#EF4135"),
  IT: across("#009246", "#fff", "#CE2B37"),
  DE: down(["#111", "#DD0000", "#FFCE00"]),
  NL: down(["#AE1C28", "#fff", "#21468B"]),
  ES: down(["#AA151B", "#F1BF00", "#AA151B"], [5, 10, 5]),
  TH: down(
    ["#A51931", "#fff", "#2D2A4A", "#fff", "#A51931"],
    [3.33, 3.33, 6.67, 3.33, 3.34]
  ),
  ID: down(["#E70011", "#fff"]),
  GB: UNION,
  JP: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <circle cx="15" cy="10" fill="#BC002D" r="6" />
    </>
  ),
  KR: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <g transform="rotate(33.700 15 10)">
        <path d="M10 10a5 5 0 0 1 10 0z" fill="#CD2E3A" />
        <path d="M10 10a5 5 0 0 0 10 0z" fill="#0047A0" />
        <circle cx="12.500" cy="10" fill="#CD2E3A" r="2.500" />
        <circle cx="17.500" cy="10" fill="#0047A0" r="2.500" />
      </g>
      {trigram(6.2, 4.4, -56, [false, false, false])}
      {trigram(23.8, 4.4, 56, [true, false, true])}
      {trigram(6.2, 15.6, 56, [false, true, false])}
      {trigram(23.8, 15.6, -56, [true, true, true])}
    </>
  ),
  SE: (
    <>
      <rect fill="#006AA7" height="20" width="30" />
      <path d="M11 0V20M0 10H30" stroke="#FECC00" strokeWidth="4" />
    </>
  ),
  CH: (
    <>
      <rect fill="#DA291C" height="20" width="30" />
      <path
        d="M15 4.500V15.500M9.500 10H20.500"
        stroke="#fff"
        strokeWidth="3.600"
      />
    </>
  ),
  SG: (
    <>
      {down(["#EF3340", "#fff"])}
      <circle cx="7" cy="5" fill="#fff" r="3.600" />
      <circle cx="8.500" cy="5" fill="#EF3340" r="3.300" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          d={star(
            10.4 + Math.cos((i * 2 * Math.PI) / 5 - Math.PI / 2) * 1.9,
            5 + Math.sin((i * 2 * Math.PI) / 5 - Math.PI / 2) * 1.9,
            0.75
          )}
          fill="#fff"
          key={i}
        />
      ))}
    </>
  ),
  VN: (
    <>
      <rect fill="#DA251D" height="20" width="30" />
      <path d={star(15, 10.5, 6)} fill="#FF0" />
    </>
  ),
  IN: (
    <>
      {down(["#FF9933", "#fff", "#138808"])}
      <circle
        cx="15"
        cy="10"
        fill="none"
        r="2.500"
        stroke="#000080"
        strokeWidth=".6"
      />
      <circle
        cx="15"
        cy="10"
        fill="none"
        r="1.250"
        stroke="#000080"
        strokeDasharray=".3 .35"
        strokeWidth="2.400"
      />
    </>
  ),
  AU: (
    <>
      <rect fill="#012169" height="20" width="30" />
      <svg height="10" viewBox="0 0 30 20" width="15">
        <title>Union</title>
        {UNION}
      </svg>
      <path d={star(7.5, 15, 2.6)} fill="#fff" />
      {[
        [22.5, 4],
        [19, 9],
        [26, 8],
        [22.5, 16],
        [24.3, 11],
      ].map(([x, y], i) => (
        <path
          d={star(x, y, i === 4 ? 0.8 : 1.4)}
          fill="#fff"
          key={`${x}-${y}`}
        />
      ))}
    </>
  ),
  CA: (
    <>
      <rect fill="#fff" height="20" width="30" />
      <path d="M0 0H7.500V20H0zM22.500 0H30V20H22.500z" fill="#D80621" />
      <path
        d="M15 3.500l1.300 2.500 1.500-.8-.6 3.500 1.700-1.700.4 1 1.900-.3-.7 1.900.8.5-3.200 2.700.3 1.200-3-.4.1 2.900h-.9l.1-2.900-3 .4.3-1.200-3.200-2.700.8-.5-.7-1.900 1.900.3.4-1 1.700 1.700-.6-3.500 1.500.8z"
        fill="#D80621"
      />
    </>
  ),
  BR: (
    <>
      <rect fill="#009739" height="20" width="30" />
      <path d="M15 2L27 10L15 18L3 10Z" fill="#FEDD00" />
      <circle cx="15" cy="10" fill="#012169" r="4.200" />
      <path
        d="M11 9.200a9 9 0 0 1 8 2.800"
        fill="none"
        stroke="#fff"
        strokeWidth=".9"
      />
    </>
  ),
  AE: (
    <>
      {down(["#00732F", "#fff", "#111"])}
      <rect fill="#F00" height="20" width="8" />
    </>
  ),
  US: (
    <>
      <rect fill="#fff" height="20" width="30" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          fill="#B22234"
          height={20 / 13}
          key={i}
          width="30"
          y={(i * 40) / 13}
        />
      ))}
      <rect fill="#3C3B6E" height={140 / 13} width="13" />
      {[0, 1, 2, 3, 4].flatMap((row) =>
        [0, 1, 2, 3].map((col) => (
          <circle
            cx={1.8 + col * 3 + (row % 2) * 0.6}
            cy={1.6 + row * 1.9}
            fill="#fff"
            key={`${row}-${col}`}
            r=".55"
          />
        ))
      )}
    </>
  ),
};

export function Flag({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 30 20">
      <title>{code}</title>
      {FLAGS[code]}
    </svg>
  );
}

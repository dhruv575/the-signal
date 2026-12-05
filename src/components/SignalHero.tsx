// "We are the Signal in the noise": rows of drifting letters with the message cut out of them.
// Server-rendered with a fixed seed (identical HTML on server and client, fixed height so nothing shifts);
// NoiseMotion then drifts the rows by writing text nodes directly (no per-frame React state, mobile-web Performance).
import { NoiseMotion } from "./NoiseMotion";

const ROWS = 9;
const COLS = 140;
const MESSAGE = [
  { row: 3, text: "We are the" },
  { row: 4, text: "Signal" },
  { row: 5, text: "in the noise" },
];

/** Deterministic letters (mulberry32) so SSR and hydration agree. */
function noise(seed: number, n: number): string {
  let a = seed;
  let out = "";
  for (let i = 0; i < n; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    out += String.fromCharCode(97 + (((t ^ (t >>> 14)) >>> 0) % 26));
  }
  return out;
}

export function SignalHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-brand text-brand-fg">
      <div
        aria-hidden
        data-noise
        className="pointer-events-none flex h-80 flex-col justify-center font-mono text-20 leading-130 opacity-25 select-none md:h-112 md:text-28"
      >
        {Array.from({ length: ROWS }, (_, r) => (
          // oxlint-disable-next-line app/no-index-key -- fixed positional rows that never reorder
          <div key={r} className="overflow-hidden whitespace-nowrap">
            {noise(r + 1, COLS)}
          </div>
        ))}
      </div>
      <div className="absolute inset-0 flex items-center">
        <div className="shell">
          <h1 id="hero-title" className="flex flex-col text-40 leading-105 font-semibold tracking-n040 md:text-64">
            {MESSAGE.map((m) => (
              <span key={m.row} className="w-fit bg-brand pr-3">
                {m.text}
              </span>
            ))}
          </h1>
        </div>
      </div>
      <NoiseMotion />
    </section>
  );
}

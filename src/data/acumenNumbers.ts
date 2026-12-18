/**
 * Number questions for Acumen, generated rather than written.
 *
 * Words need a curated pool because register is a judgement call. Numbers
 * don't — a generator gives effectively unlimited material, which also means
 * the Numbers track can't be memorised the way a fixed word list can. That
 * matters: the point is to measure retrieval, and you cannot measure
 * retrieval of something you've simply learnt by heart.
 *
 * Every question carries a `method`. This is the part that actually teaches.
 * Being told you got 18% of 4,200 wrong is worthless; being told to take 10%
 * (420), halve it for 5% (210), take a fifth of that for... is a technique you
 * keep. Feedback without a method is just scoring.
 */

export type NumGame = 'sum' | 'percent' | 'round' | 'odds';
export type Tier = 1 | 2 | 3;

export interface NumQuestion {
  prompt: string;
  answer: number;
  /** Fractional tolerance. Estimation questions are about the right order of
   *  magnitude, not the exact figure — demanding exactness would train the
   *  wrong thing. */
  tolerance: number;
  /** How to do it in your head. Shown after every answer, right or wrong. */
  method: string;
  unit?: string;
}

// Deterministic-ish helpers. Math.random is fine here: questions are
// disposable and nothing needs to replay.
const ri = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const comma = (n: number) => n.toLocaleString('en-GB');

// ─── Sum — arithmetic you should do without reaching for a phone ────────────

function sum(tier: Tier): NumQuestion {
  if (tier === 1) {
    const a = ri(12, 99), b = ri(12, 99);
    return {
      prompt: `${a} + ${b}`,
      answer: a + b,
      tolerance: 0,
      method: `Round ${b} to ${Math.round(b / 10) * 10}, add, then correct by ${Math.abs(b - Math.round(b / 10) * 10)}.`,
    };
  }
  if (tier === 2) {
    const a = ri(11, 29), b = ri(11, 99);
    return {
      prompt: `${a} × ${b}`,
      answer: a * b,
      tolerance: 0,
      method: `Split ${a} into ${Math.floor(a / 10) * 10} + ${a % 10}. That's ${Math.floor(a / 10) * 10 * b} + ${(a % 10) * b}.`,
    };
  }
  const a = ri(120, 980), b = ri(12, 48);
  return {
    prompt: `${comma(a)} ÷ ${b}, to the nearest whole number`,
    answer: Math.round(a / b),
    tolerance: 0.02,
    method: `How many ${b}s in ${comma(a)}? Start from a round multiple — ${b} × 10 = ${b * 10} — and climb.`,
  };
}

// ─── Percent — the one that actually shows up in meetings ───────────────────

function percent(tier: Tier): NumQuestion {
  if (tier === 1) {
    const p = pick([10, 20, 25, 50]);
    const n = ri(4, 96) * 25;
    return {
      prompt: `${p}% of ${comma(n)}`,
      answer: (n * p) / 100,
      tolerance: 0,
      method: p === 25 ? 'A quarter — halve it, halve again.'
        : p === 50 ? 'Just halve it.'
        : p === 20 ? 'Take 10% and double.'
        : 'Move the decimal one place.',
    };
  }
  if (tier === 2) {
    const p = pick([12, 15, 18, 35, 45, 65]);
    const n = ri(8, 90) * 50;
    return {
      prompt: `${p}% of ${comma(n)}`,
      answer: Math.round((n * p) / 100),
      tolerance: 0.02,
      method: `10% is ${comma(n / 10)}. Build ${p}% from that: ${
        p >= 50 ? `half (${comma(n / 2)}) plus ${p - 50}%` : `${Math.floor(p / 10)} lots of 10% plus ${p % 10}%`
      }.`,
    };
  }
  // Percentage change, which is where people actually go wrong — the base
  // matters and gets forgotten under pressure.
  const from = ri(20, 90) * 10;
  const to = Math.round(from * (1 + (ri(-40, 60) / 100)));
  return {
    prompt: `Revenue moved from ${comma(from)} to ${comma(to)}. What % change?`,
    answer: Math.round(((to - from) / from) * 100),
    tolerance: 0.06,
    unit: '%',
    method: `Change is ${comma(to - from)}. Divide by the ORIGINAL (${comma(from)}), not the new figure — that's the mistake people make out loud.`,
  };
}

// ─── Round — order of magnitude, which is the PM skill ──────────────────────

function round(tier: Tier): NumQuestion {
  const users = pick([120_000, 450_000, 1_200_000, 3_400_000, 18_000_000]);
  const rate = pick([0.3, 1.2, 2.5, 4, 8]);
  const price = pick([3, 9, 14, 29, 60]);

  if (tier === 1) {
    return {
      prompt: `${comma(users)} users, ${rate}% convert. Roughly how many?`,
      answer: Math.round((users * rate) / 100),
      tolerance: 0.15,
      method: `1% of ${comma(users)} is ${comma(users / 100)}. Multiply by ${rate}.`,
    };
  }
  if (tier === 2) {
    return {
      prompt: `${comma(users)} users, ${rate}% convert, $${price} each. Roughly what revenue?`,
      answer: Math.round(((users * rate) / 100) * price),
      tolerance: 0.2,
      unit: '$',
      method: `${comma(users)} × ${rate}% = ${comma(Math.round((users * rate) / 100))} payers, × $${price}. Round hard at each step — precision here is false comfort.`,
    };
  }
  const months = pick([6, 12, 18]);
  const growth = pick([5, 8, 12]);
  return {
    prompt: `${comma(users)} users growing ${growth}% a month. Roughly how many after ${months} months?`,
    answer: Math.round(users * Math.pow(1 + growth / 100, months)),
    tolerance: 0.25,
    method: `Compounding, not multiplying. Rule of 72: at ${growth}% you double every ~${Math.round(72 / growth)} months, so ${months} months is about ${(months / (72 / growth)).toFixed(1)} doublings.`,
  };
}

// ─── Odds — probability intuition, which is reliably bad under pressure ─────

function odds(tier: Tier): NumQuestion {
  if (tier === 1) {
    // Needs more than ten distinct values or a single set repeats itself.
    const p = pick([5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 65, 70, 75, 80, 85, 90]);
    return {
      prompt: `Something has a ${p}% chance. What are the odds it does NOT happen?`,
      answer: 100 - p,
      tolerance: 0,
      unit: '%',
      method: 'Complements sum to 100. The easiest one to get right and the easiest to fumble aloud.',
    };
  }
  if (tier === 2) {
    const a = pick([55, 60, 65, 70, 75, 80, 85, 90, 95]);
    const b = pick([50, 60, 65, 70, 75, 80, 85, 90]);
    return {
      prompt: `Two independent steps must both succeed: ${a}% then ${b}%. Chance of both?`,
      answer: Math.round((a * b) / 100),
      tolerance: 0.04,
      unit: '%',
      method: `Multiply, don't average. ${a}% × ${b}% = ${Math.round((a * b) / 100)}% — chains are always worse than their weakest link feels.`,
    };
  }
  const n = pick([3, 4, 5, 6, 7]);
  const each = pick([75, 80, 85, 88, 90, 92, 95, 97]);
  return {
    prompt: `${n} independent steps, each ${each}% reliable. Chance the whole chain works?`,
    answer: Math.round(Math.pow(each / 100, n) * 100),
    tolerance: 0.06,
    unit: '%',
    method: `${each}%^${n}. Each extra step costs more than it looks: ${n} steps at ${each}% lands near ${Math.round(Math.pow(each / 100, n) * 100)}%, not ${each}%.`,
  };
}

const GENERATORS: Record<NumGame, (t: Tier) => NumQuestion> = { sum, percent, round, odds };

export const NUM_GAMES: { id: NumGame; name: string; note: string; trains: string }[] = [
  { id: 'sum', name: 'Sum', note: 'Arithmetic without a phone', trains: 'Raw calculation speed, so the rest has room to happen.' },
  { id: 'percent', name: 'Percent', note: 'Of, and change', trains: 'The single most common live number in a product meeting.' },
  { id: 'round', name: 'Round', note: 'Orders of magnitude', trains: 'Sizing a market or an impact without a spreadsheet.' },
  { id: 'odds', name: 'Odds', note: 'Probability intuition', trains: 'Chained risk, where intuition is reliably wrong.' },
];

export function makeQuestions(game: NumGame, tier: Tier, n: number): NumQuestion[] {
  const out: NumQuestion[] = [];
  const seen = new Set<string>();
  // Generators can repeat themselves; a set inside one sitting would be
  // noticed and would feel lazy.
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const q = GENERATORS[game](tier);
    if (seen.has(q.prompt)) continue;
    seen.add(q.prompt);
    out.push(q);
  }
  return out;
}

/** Within tolerance, or exact when tolerance is 0. */
export function isCorrect(q: NumQuestion, typed: string): boolean {
  const v = Number(typed.replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(v)) return false;
  if (q.tolerance === 0) return v === q.answer;
  return Math.abs(v - q.answer) <= Math.abs(q.answer) * q.tolerance;
}

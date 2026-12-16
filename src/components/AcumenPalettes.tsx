import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Check } from 'lucide-react';

/**
 * Side-by-side preview of candidate palettes for Acumen, rendered as the
 * actual drill screen rather than as swatches. Hex codes don't tell you
 * whether something is calm enough to open every morning.
 *
 * Throwaway route, same as /waves-preview. Delete once a palette is chosen.
 */

interface Palette {
  id: string;
  name: string;
  note: string;
  page: string;
  card: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  /** Second accent — gradients and highlights. */
  accent2?: string;
  hit: string;
  near: string;
  blank: string;
  /** Timer bar behaviour. `signal` shifts green → amber → red as it empties. */
  timer?: 'solid' | 'gradient' | 'signal';
  /** Marks the restrained original, kept for comparison. */
  baseline?: boolean;
}

/**
 * The first set was too safe. The portfolio's own project tiles are dark with
 * vivid gradients, so Acumen has far more room than I gave it — these push
 * saturation while keeping the light, uncluttered base that matches the rest
 * of the site. Ink & Paper is kept as a baseline to judge the others against.
 */
const PALETTES: Palette[] = [
  {
    id: 'electric', name: 'Electric Ink',
    note: 'The paper base, with the accent turned all the way up',
    page: '#FBFAF7', card: '#FFFFFF', text: '#14110F', muted: '#78716C',
    line: '#E7E2DA', accent: '#2B50FF', accent2: '#FF3D81',
    hit: '#00A86B', near: '#FF8A00', blank: '#A8A29E', timer: 'gradient',
  },
  {
    id: 'riso', name: 'Riso',
    note: 'Two flat vivid inks on cream, like risograph printing',
    page: '#FFFDF5', card: '#FFFFFF', text: '#1A1A1A', muted: '#8A8578',
    line: '#EDE8D8', accent: '#FF4D4D', accent2: '#2B50FF',
    hit: '#00A86B', near: '#FFB300', blank: '#B5B0A5', timer: 'gradient',
  },
  {
    id: 'stage', name: 'Midnight Stage',
    note: 'Dark drill card on a light page — the portfolio tiles, as a surface',
    page: '#F5F5F3', card: '#11131A', text: '#F2F3F7', muted: '#8B8FA3',
    line: '#262A38', accent: '#7C5CFF', accent2: '#22D3EE',
    hit: '#34D399', near: '#FBBF24', blank: '#6B7280', timer: 'gradient',
  },
  {
    id: 'signal', name: 'Signal',
    note: 'The clock carries the colour — green to amber to red as it empties',
    page: '#FAFAFA', card: '#FFFFFF', text: '#111827', muted: '#6B7280',
    line: '#E8E8EA', accent: '#10B981', accent2: '#EF4444',
    hit: '#10B981', near: '#F59E0B', blank: '#9CA3AF', timer: 'signal',
  },
  {
    id: 'ink', name: 'Ink & Paper', baseline: true,
    note: 'The restrained original — here to judge the others against',
    page: '#FBFAF7', card: '#FFFFFF', text: '#14110F', muted: '#78716C',
    line: '#E7E2DA', accent: '#1E3A5F',
    hit: '#15803D', near: '#B45309', blank: '#A8A29E',
  },
];

/** green → amber → red, by how much time is left. */
function signalColour(frac: number): string {
  if (frac > 0.5) return '#10B981';
  if (frac > 0.25) return '#F59E0B';
  return '#EF4444';
}

/**
 * Gradient options for Electric Ink, which is the chosen base. Only the two
 * accent colours change — page, card, ink and the semantic colours are
 * identical in every one, so the comparison is actually about the gradient.
 *
 * Constraint: the gradient must not land on green or amber. Those already
 * mean `hit` and `near`, and a timer that fades into amber reads as a score
 * rather than a clock. That rules out the obvious blue-to-gold and
 * blue-to-lime pairings, which is a shame — they're the punchiest.
 */
const GRADIENTS: { id: string; name: string; from: string; to: string; note: string }[] = [
  { id: 'pink',   name: 'Cobalt → Hot Pink',  from: '#2B50FF', to: '#FF3D81', note: 'What you have. Energetic, slightly of-the-moment.' },
  { id: 'cyan',   name: 'Cobalt → Cyan',      from: '#2B50FF', to: '#00D4FF', note: 'Cooler and more technical. Closest to Waves.' },
  { id: 'mag',    name: 'Cobalt → Magenta',   from: '#2B50FF', to: '#D6176B', note: 'Deeper than hot pink. Reads more considered, less startup.' },
  { id: 'violet', name: 'Violet → Cyan',      from: '#7C5CFF', to: '#22D3EE', note: 'Richest of the six. Overlaps Prism, which may be a problem.' },
  { id: 'mono',   name: 'Ultramarine → Cobalt', from: '#1E1B8C', to: '#3B6BFF', note: 'One hue, dark to bright. The most restrained — pop from depth, not contrast.' },
  { id: 'coral',  name: 'Indigo → Coral',     from: '#4338CA', to: '#FF5A5F', note: 'Warmest. Sits closest to the paper, but flirts with the `near` orange.' },
];

function GradientCard({ g }: { g: typeof GRADIENTS[number] }) {
  const base = PALETTES.find(p => p.id === 'electric')!;
  return (
    <section className="rounded-2xl p-4" style={{ background: base.page, border: '1px solid #E5E5E5' }}>
      <div className="mb-0.5 flex items-baseline justify-between gap-2">
        <h3 className="text-[12.5px] font-semibold" style={{ color: base.text }}>{g.name}</h3>
        <code className="text-[9.5px]" style={{ color: base.muted }}>{g.from} → {g.to}</code>
      </div>
      <p className="mb-3 text-[10.5px]" style={{ color: base.muted }}>{g.note}</p>

      <div className="rounded-xl p-4" style={{ background: base.card, border: `1px solid ${base.line}` }}>
        {/* Full bar, then nearly empty — the second is what you stare at. */}
        {[0.72, 0.14].map(frac => (
          <div key={frac} className="mb-2.5 h-[5px] w-full overflow-hidden rounded-full" style={{ background: base.line }}>
            <div className="h-full rounded-full"
              style={{ width: `${frac * 100}%`, background: `linear-gradient(90deg, ${g.from}, ${g.to})` }} />
          </div>
        ))}

        <p className="mb-3 mt-4 text-[13.5px] leading-snug" style={{ color: base.text }}>
          to make a bad situation worse by what you do about it
        </p>
        <div className="border-b pb-1 text-[14px]" style={{ borderColor: g.from, color: base.text }}>
          exac<span style={{ color: g.to }}>|</span>
        </div>

        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full px-2 py-0.5 text-[9.5px] text-white"
            style={{ background: `linear-gradient(90deg, ${g.from}, ${g.to})` }}>Start set</span>
          <span className="rounded-full px-2 py-0.5 text-[9.5px]"
            style={{ background: `${base.hit}14`, color: base.hit, border: `1px solid ${base.hit}33` }}>reached</span>
          <span className="rounded-full px-2 py-0.5 text-[9.5px]"
            style={{ background: `${base.near}14`, color: base.near, border: `1px solid ${base.near}33` }}>close</span>
        </div>
      </div>
    </section>
  );
}

/** The live drill screen, mid-item, so the timer and type scale are real. */
function DrillPreview({ p, frac }: { p: Palette; frac: number }) {
  const bar =
    p.timer === 'signal' ? signalColour(frac)
    : p.timer === 'gradient' && p.accent2 ? `linear-gradient(90deg, ${p.accent}, ${p.accent2})`
    : p.accent;
  const clockColour = p.timer === 'signal' ? signalColour(frac) : p.muted;

  return (
    <div className="rounded-xl p-5" style={{ background: p.card, border: `1px solid ${p.line}` }}>
      <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
        <span>3 of 10</span>
        <span className="tabular-nums font-medium" style={{ color: clockColour }}>
          {(frac * 12).toFixed(1)}s
        </span>
      </div>

      <div className="mb-5 h-[4px] w-full overflow-hidden rounded-full" style={{ background: p.line }}>
        <div className="h-full rounded-full" style={{ width: `${frac * 100}%`, background: bar }} />
      </div>

      <p className="mb-5 text-[15px] leading-snug" style={{ color: p.text }}>
        to make a bad situation worse by what you do about it
      </p>

      <div className="mb-4 border-b pb-1.5 text-[15px]" style={{ borderColor: p.accent, color: p.text }}>
        exac<span style={{ color: p.accent }}>|</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]"
          style={{ background: `${p.hit}14`, color: p.hit, border: `1px solid ${p.hit}33` }}>
          <Check size={10} /> reached
        </span>
        <span className="rounded-full px-2 py-0.5 text-[10px]"
          style={{ background: `${p.near}14`, color: p.near, border: `1px solid ${p.near}33` }}>
          close
        </span>
        <span className="rounded-full px-2 py-0.5 text-[10px]"
          style={{ background: `${p.blank}14`, color: p.blank, border: `1px solid ${p.blank}33` }}>
          blank
        </span>
      </div>
    </div>
  );
}

function Swatches({ p }: { p: Palette }) {
  const rows: [string, string][] = [
    ['page', p.page], ['card', p.card], ['text', p.text], ['muted', p.muted],
    ['accent', p.accent], ...(p.accent2 ? [['accent 2', p.accent2] as [string, string]] : []),
    ['hit', p.hit], ['near', p.near], ['blank', p.blank],
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {rows.map(([label, hex]) => (
        <span key={label} className="flex items-center gap-1.5 text-[10px]" style={{ color: p.muted }}>
          <span className="h-3.5 w-3.5 rounded" style={{ background: hex, border: `1px solid ${p.line}` }} />
          {label} <code className="opacity-60">{hex}</code>
        </span>
      ))}
    </div>
  );
}

export default function AcumenPalettes() {
  return (
    <div className="min-h-dvh bg-neutral-100 text-neutral-900">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3">
        <h1 className="text-[15px] font-semibold tracking-tight">Acumen — palette options</h1>
        <div className="flex items-center gap-4">
          <Link to="/acumen" className="text-[11px] uppercase tracking-wider text-neutral-400 hover:text-neutral-900">Open Acumen</Link>
          <Link to="/" className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-neutral-400 hover:text-neutral-900">
            <ChevronLeft size={13} /> Portfolio
          </Link>
        </div>
      </header>

      {/* Electric Ink is chosen; this section is only about its gradient. */}
      <section className="mx-auto max-w-5xl px-6 pt-7">
        <h2 className="text-[13px] font-semibold tracking-tight">Electric Ink — gradient options</h2>
        <p className="mt-1 max-w-2xl text-[11.5px] leading-relaxed text-neutral-500">
          Same base in all six — paper, card, ink and the semantic colours are
          identical, so this is only about the gradient. Each shows the timer
          nearly full and nearly empty, because the second is the state you
          actually stare at.
        </p>
        <p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-neutral-400">
          None of them land on green or amber: those already mean
          <span className="text-emerald-700"> reached</span> and
          <span className="text-amber-700"> close</span>, and a clock that fades
          into amber reads as a score. It rules out blue-to-gold and blue-to-lime,
          which were the punchiest pairings available.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GRADIENTS.map(g => <GradientCard key={g.id} g={g} />)}
        </div>
      </section>

      <hr className="mx-auto my-10 max-w-5xl border-neutral-200" />

      <p className="mx-auto max-w-5xl px-6 text-[12px] text-neutral-500">
        <span className="font-medium text-neutral-700">The other directions,</span> kept
        for reference. Each is the real drill screen at real type sizes, with the timer
        at 60% in the left column and 18% in the right.
      </p>

      <div className="mx-auto grid max-w-5xl gap-5 px-6 py-6 lg:grid-cols-2">
        {PALETTES.map((p, i) => (
          <section key={p.id} className={`rounded-2xl p-5 ${p.baseline ? 'opacity-80' : ''}`}
            style={{ background: p.page, border: '1px solid #E5E5E5' }}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <h2 className="text-[14px] font-semibold" style={{ color: p.baseline ? '#78716C' : p.text }}>
                {p.name}
              </h2>
              {p.baseline
                ? <span className="shrink-0 rounded-full border border-neutral-300 px-2 py-0.5 text-[9px] uppercase tracking-wider text-neutral-400">baseline</span>
                : <code className="text-[10px]" style={{ color: p.muted }}>{p.id}</code>}
            </div>
            <p className="mb-4 text-[11px]" style={{ color: p.muted }}>{p.note}</p>
            <div className="mb-4"><DrillPreview p={p} frac={i % 2 === 0 ? 0.6 : 0.18} /></div>
            <Swatches p={p} />
          </section>
        ))}
      </div>

      <p className="mx-auto max-w-5xl px-6 pb-12 text-[11px] leading-relaxed text-neutral-400">
        Worth judging on two things rather than which looks best in isolation:
        whether you'd open it at 7am five days running, and whether the timer
        creates pressure without creating dread. The second one is why
        <span className="text-neutral-600"> blank</span> is grey in every option
        and never red — missing a word is the thing being measured, not a failure
        to be told off for.
      </p>
    </div>
  );
}

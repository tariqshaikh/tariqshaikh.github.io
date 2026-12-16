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
  /** Second accent, gradients only. */
  accent2?: string;
  hit: string;
  near: string;
  blank: string;
  /** Does the timer bar warm up as it empties? */
  urgent?: boolean;
}

const PALETTES: Palette[] = [
  {
    id: 'ink', name: 'Ink & Paper',
    note: 'Quiet, bookish, calm under a clock',
    page: '#FBFAF7', card: '#FFFFFF', text: '#14110F', muted: '#78716C',
    line: '#E7E2DA', accent: '#1E3A5F',
    hit: '#15803D', near: '#B45309', blank: '#A8A29E',
  },
  {
    id: 'indigo', name: 'Indigo & Bone',
    note: 'Modern, confident, matches the portfolio tile',
    page: '#FAF9F6', card: '#FFFFFF', text: '#1B1B2F', muted: '#6B7280',
    line: '#E8E6E1', accent: '#4F46E5', accent2: '#A21CAF',
    hit: '#047857', near: '#B45309', blank: '#9CA3AF',
  },
  {
    id: 'citron', name: 'Graphite & Citron',
    note: 'Alert, gamelike, slightly clinical',
    page: '#FAFAFA', card: '#FFFFFF', text: '#18181B', muted: '#71717A',
    line: '#E8E8EA', accent: '#65A30D',
    hit: '#65A30D', near: '#CA8A04', blank: '#A1A1AA',
  },
  {
    id: 'ember', name: 'Slate & Ember',
    note: 'Urgent, focused, visibly timed',
    page: '#F8FAFC', card: '#FFFFFF', text: '#0F172A', muted: '#64748B',
    line: '#E2E8F0', accent: '#EA580C',
    hit: '#0F766E', near: '#C2410C', blank: '#94A3B8', urgent: true,
  },
];

/** The live drill screen, mid-item, so the timer and type scale are real. */
function DrillPreview({ p, frac }: { p: Palette; frac: number }) {
  const barColour = p.accent2
    ? undefined
    : p.urgent && frac < 0.3 ? p.accent : p.urgent ? p.muted : p.accent;
  return (
    <div className="rounded-xl p-5" style={{ background: p.card, border: `1px solid ${p.line}` }}>
      <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
        <span>3 of 10</span>
        <span className="tabular-nums" style={{ color: p.urgent && frac < 0.3 ? p.accent : p.muted }}>
          {(frac * 12).toFixed(1)}s
        </span>
      </div>

      <div className="mb-5 h-[3px] w-full overflow-hidden rounded" style={{ background: p.line }}>
        <div className="h-full" style={{
          width: `${frac * 100}%`,
          background: p.accent2 ? `linear-gradient(90deg, ${p.accent}, ${p.accent2})` : barColour,
        }} />
      </div>

      <p className="mb-5 text-[15px] leading-snug" style={{ color: p.text }}>
        to make a bad situation worse by what you do about it
      </p>

      <div className="mb-4 border-b pb-1.5 text-[15px]" style={{ borderColor: p.text, color: p.text }}>
        exac<span style={{ color: p.muted }}>|</span>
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

      <p className="mx-auto max-w-5xl px-6 pt-6 text-[12px] text-neutral-500">
        Each is the real drill screen, mid-item, at the real type sizes. The timer is
        at 60% on the left column and 18% on the right, so you can see what the
        clock does as it runs down.
      </p>

      <div className="mx-auto grid max-w-5xl gap-5 px-6 py-6 lg:grid-cols-2">
        {PALETTES.map((p, i) => (
          <section key={p.id} className="rounded-2xl p-5" style={{ background: p.page, border: '1px solid #E5E5E5' }}>
            <div className="mb-1 flex items-baseline justify-between">
              <h2 className="text-[14px] font-semibold" style={{ color: p.text }}>{p.name}</h2>
              <code className="text-[10px]" style={{ color: p.muted }}>{p.id}</code>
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

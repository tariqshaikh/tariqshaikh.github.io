import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ArrowRight, Check, SkipForward, Bookmark, BookmarkCheck } from 'lucide-react';
import { WORDS, type WordItem, type Tier } from '../data/acumenWords';
import { NUM_GAMES, makeQuestions, isCorrect, type NumGame, type NumQuestion } from '../data/acumenNumbers';

/**
 * Acumen — Reach.
 *
 * Milestone 1 of the PRD in docs/articulation-prd.md. Shows a meaning, takes
 * the word, against a clock. Deliberately the narrowest useful slice: it
 * exists to test the central hypothesis — that the gap is retrieval under
 * pressure rather than vocabulary breadth — and the only way to test that is
 * to measure reach time over weeks and see whether it falls.
 *
 * Everything here that isn't the Reach screen is the shared engine: item
 * selection, scoring, history, progress. Hone, Parse and Take are meant to be
 * surfaces over this, not new builds.
 */


/**
 * Electric Ink — warm paper, true ink, cobalt into magenta.
 *
 * Exposed as CSS variables on the root rather than hardcoded through the
 * component, so a future theme is one object to change. The gradient
 * deliberately avoids green and amber: those already mean reached and close,
 * and a clock fading into amber reads as a score rather than a countdown.
 */
const C = {
  page:   '#FBFAF7',
  card:   '#FFFFFF',
  ink:    '#14110F',
  muted:  '#78716C',
  line:   '#E7E2DA',
  accent: '#2B50FF',   // cobalt
  accent2:'#D6176B',   // magenta
  hit:    '#00A86B',
  near:   '#FF8A00',
  blank:  '#A8A29E',
} as const;

const GRADIENT = `linear-gradient(90deg, ${C.accent}, ${C.accent2})`;

// ─── Model ───────────────────────────────────────────────────────────────────

type Outcome = 'hit' | 'near' | 'blank';

interface Attempt {
  word: string;
  outcome: Outcome;
  /** ms from the item appearing to a correct answer. Null when blank. */
  reachMs: number | null;
  at: number;
}

interface Session { at: number; attempts: Attempt[] }

/** What you've told Learn about a word. Feeds the drill's weighting, so the
 *  two modes are one system rather than two unrelated screens. */
type Mark = 'known' | 'learning';

interface Store {
  sessions: Session[];
  marks: Record<string, Mark>;
  /** Words you chose to keep. Distinct from "owned", which is earned by
   *  getting it right on three separate days — this is the list you build
   *  on purpose, and the two deliberately disagree. */
  saved: string[];
  /** Which difficulty bands Reach draws from. Persisted, because it is a
   *  standing preference rather than a per-session choice. */
  tiers: Tier[];
  /** Numbers has its own difficulty, since the tiers mean different things. */
  numTier: Tier;
}

const KEY = 'acumen_v1';
const SESSION_LEN = 10;
/** A reach that takes longer than this is a blank in real conversation too —
 *  nobody waits twelve seconds for you to find a word. */
const PER_ITEM_MS = 12_000;

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p?.sessions)) return { sessions: p.sessions, marks: p.marks ?? {}, saved: p.saved ?? [], tiers: p.tiers?.length ? p.tiers : [2, 3], numTier: p.numTier ?? 2 };
    }
  } catch { /* fall through */ }
  // Default to Working and Sharp. Tier 1 exists for warming up, not as the
  // normal diet — the first pool was entirely tier 1 and too easy to be useful.
  return { sessions: [], marks: {}, saved: [], tiers: [2, 3], numTier: 2 };
}

const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z]/g, '');

// ─── Scoring ─────────────────────────────────────────────────────────────────

/**
 * A near-miss is not a blank. Reaching for `aggravate` when the word was
 * `exacerbate` is a different event from reaching and finding nothing — the
 * first is a register miss, the second is the failure being trained. Scoring
 * them the same would hide exactly the signal this is built to measure.
 */
function judge(item: WordItem, typed: string): Outcome {
  const t = norm(typed);
  if (!t) return 'blank';
  if (t === norm(item.word)) return 'hit';
  if (item.near?.some(n => norm(n) === t)) return 'near';
  // Tolerate a trailing inflection: "exacerbated" for "exacerbate".
  if (t.startsWith(norm(item.word)) && t.length - norm(item.word).length <= 2) return 'hit';
  return 'blank';
}

// ─── Derived stats ───────────────────────────────────────────────────────────

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

function statsFor(sessions: Session[]) {
  const attempts = sessions.flatMap(s => s.attempts);
  const reaches = attempts.filter(a => a.reachMs != null).map(a => a.reachMs!);
  return {
    sessions: sessions.length,
    attempts: attempts.length,
    medianReach: median(reaches),
    blanks: attempts.filter(a => a.outcome === 'blank').length,
    blankRate: attempts.length ? attempts.filter(a => a.outcome === 'blank').length / attempts.length : 0,
  };
}

/** Correct on three separate days — not three times in one sitting, which
 *  only proves short-term memory. */
function ownedWords(sessions: Session[]): Set<string> {
  const days = new Map<string, Set<string>>();
  for (const s of sessions) {
    const day = new Date(s.at).toDateString();
    for (const a of s.attempts) {
      if (a.outcome !== 'hit') continue;
      if (!days.has(a.word)) days.set(a.word, new Set());
      days.get(a.word)!.add(day);
    }
  }
  return new Set([...days.entries()].filter(([, d]) => d.size >= 3).map(([w]) => w));
}

/**
 * Pick the next ten. Weighted towards words that have been missed and away
 * from words already owned, so a session stays useful rather than becoming a
 * victory lap over things you know.
 */
const TIERS: { tier: Tier; name: string; note: string }[] = [
  { tier: 1, name: 'Everyday', note: 'Words you already own. The gap is reaching, not knowing.' },
  { tier: 2, name: 'Working',  note: 'Precise professional vocabulary. A slight reach.' },
  { tier: 3, name: 'Sharp',    note: 'A genuine stretch, still sayable in a review.' },
];

function pickItems(sessions: Session[], marks: Record<string, Mark> = {}, saved: string[] = [], tiers: Tier[] = [1,2,3], n = SESSION_LEN): WordItem[] {
  const owned = ownedWords(sessions);
  const missed = new Map<string, number>();
  for (const s of sessions) {
    for (const a of s.attempts) {
      if (a.outcome !== 'hit') missed.set(a.word, (missed.get(a.word) ?? 0) + 1);
    }
  }
  const pool = WORDS.filter(w => tiers.includes(w.tier));
  const scored = pool.map(w => ({
    w,
    score: (missed.get(w.word) ?? 0) * 3
      + (owned.has(w.word) ? -4 : 0)
      // Anything you flagged in Learn comes up sooner; anything you waved off
      // comes up later. Without this, Learn would be a separate screen that
      // changed nothing.
      + (marks[w.word] === 'learning' ? 5 : marks[w.word] === 'known' ? -2 : 0)
      + (saved.includes(w.word) ? 3 : 0)
      + Math.random() * 2,
  }));
  scored.sort((a, b) => b.score - a.score);

  // Never put a word and its own near-synonym in the same set. Several pairs
  // list each other — crisp/terse, blunt/candid, murky/opaque — and that
  // overlap is deliberate, since distinguishing them is the skill. But both
  // arriving in one ten-word set would make the second feel like a trick
  // rather than a lesson.
  //
  // The adjacency has to be SYMMETRIC. Listing is one-directional in the
  // data — `attenuate` names `blunt` among its near-misses, `blunt` doesn't
  // name `attenuate` — so blocking only in the direction the data happens to
  // run let 23 pairs through in 300 generated sets.
  const adjacent = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!adjacent.has(a)) adjacent.set(a, new Set());
    adjacent.get(a)!.add(b);
  };
  for (const w of pool) {
    for (const nr of w.near ?? []) {
      link(w.word.toLowerCase(), nr.toLowerCase());
      link(nr.toLowerCase(), w.word.toLowerCase());
    }
  }

  const chosen: WordItem[] = [];
  const blocked = new Set<string>();
  for (const { w } of scored) {
    if (chosen.length >= n) break;
    const key = w.word.toLowerCase();
    if (blocked.has(key)) continue;
    chosen.push(w);
    blocked.add(key);
    for (const nb of adjacent.get(key) ?? []) blocked.add(nb);
  }
  // Shuffle, so the order isn't itself a hint about which you keep missing.
  return chosen.sort(() => Math.random() - 0.5);
}

// ─── Screens ─────────────────────────────────────────────────────────────────

type View = 'tracks' | 'words' | 'numbers' | 'learn' | 'drill' | 'hone' | 'cloze' | 'roots'
  | 'numbers-drill' | 'numbers-done' | 'done' | 'dictionary';

export default function Acumen() {
  const [store, setStore] = useState<Store>(loadStore);
  const [view, setView] = useState<View>('tracks');
  const [items, setItems] = useState<WordItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [revealed, setRevealed] = useState<Outcome | null>(null);
  const [honeChoice, setHoneChoice] = useState<string | null>(null);
  const [numGame, setNumGame] = useState<NumGame>('percent');
  const [questions, setQuestions] = useState<NumQuestion[]>([]);
  const [numRevealed, setNumRevealed] = useState<'hit' | 'blank' | null>(null);
  const [numScore, setNumScore] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* quota */ }
  }, [store]);

  const item = items[idx];
  const owned = useMemo(() => ownedWords(store.sessions), [store.sessions]);

  // Per-item clock. Also drives the timeout, so a stall is recorded as the
  // blank it would be in a real conversation.
  useEffect(() => {
    if (view !== 'drill' || revealed) return;
    startedAt.current = Date.now();
    setElapsed(0);
    const t = setInterval(() => {
      const ms = Date.now() - startedAt.current;
      setElapsed(ms);
      if (ms >= PER_ITEM_MS) { clearInterval(t); settle('blank'); }
    }, 100);
    return () => clearInterval(t);
  }, [view, idx, revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  const settle = useCallback((outcome: Outcome) => {
    const reachMs = outcome === 'blank' ? null : Date.now() - startedAt.current;
    setAttempts(a => [...a, { word: items[idx]?.word ?? '', outcome, reachMs, at: Date.now() }]);
    setRevealed(outcome);
  }, [items, idx]);

  const submit = () => {
    if (revealed || !item) return;
    const o = judge(item, typed);
    // An empty box is a skip, not a wrong answer; both are blanks.
    settle(o);
  };

  const next = () => {
    setTyped('');
    setRevealed(null);
    if (idx + 1 >= items.length) {
      setStore(s => ({ ...s, sessions: [...s.sessions, { at: Date.now(), attempts }] }));
      setView('done');
    } else {
      setIdx(i => i + 1);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const toggleSave = useCallback((word: string) => {
    setStore(s2 => ({
      ...s2,
      saved: s2.saved.includes(word) ? s2.saved.filter(w => w !== word) : [word, ...s2.saved],
    }));
  }, []);

  const startHone = () => {
    const withOptions = pickItems(store.sessions, store.marks, store.saved, store.tiers, 40)
      .filter(w => (w.near?.length ?? 0) >= 2);
    setItems(withOptions.slice(0, SESSION_LEN));
    setIdx(0); setHoneChoice(null); setAttempts([]);
    setView('hone');
  };

  const honeNext = () => {
    // Scored like a drill so both games feed one history: an exact pick
    // is a hit, a near-synonym is a near. No reach time — this is a
    // choice, and timing a choice measures reading speed.
    const w = items[idx];
    const outcome: Outcome = honeChoice === w.word ? 'hit' : 'near';
    const next = [...attempts, { word: w.word, outcome, reachMs: null, at: Date.now() }];
    setAttempts(next);
    setHoneChoice(null);
    if (idx + 1 >= items.length) {
      setStore(s2 => ({ ...s2, sessions: [...s2.sessions, { at: Date.now(), attempts: next }] }));
      setView('done');
    } else {
      setIdx(i => i + 1);
    }
  };

  // Cloze needs an example to blank; Roots needs an origin. Filtering here
  // rather than showing a broken question is the whole of the handling.
  const startWordGame = (v: 'cloze' | 'roots') => {
    const pool = pickItems(store.sessions, store.marks, store.saved, store.tiers, 60)
      .filter(w => v === 'cloze' ? !!w.examples?.[0] : !!w.origin);
    setItems(pool.slice(0, SESSION_LEN));
    setIdx(0); setTyped(''); setAttempts([]); setRevealed(null);
    setView(v);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const startNumbers = (g: NumGame) => {
    setNumGame(g);
    setQuestions(makeQuestions(g, store.numTier, SESSION_LEN));
    setIdx(0); setTyped(''); setNumRevealed(null); setNumScore(0);
    setView('numbers-drill');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const submitNumber = () => {
    if (numRevealed) return;
    const ok = isCorrect(questions[idx], typed);
    if (ok) setNumScore(n => n + 1);
    setNumRevealed(ok ? 'hit' : 'blank');
  };

  const nextNumber = () => {
    setTyped(''); setNumRevealed(null);
    if (idx + 1 >= questions.length) setView('numbers-done');
    else { setIdx(i => i + 1); setTimeout(() => inputRef.current?.focus(), 40); }
  };

  const start = () => {
    setItems(pickItems(store.sessions, store.marks, store.saved, store.tiers));
    setIdx(0); setTyped(''); setAttempts([]); setRevealed(null);
    setView('drill');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const all = statsFor(store.sessions);
  const recent = statsFor(store.sessions.slice(-7));
  const prior = statsFor(store.sessions.slice(-14, -7));

  return (
    <div className="flex h-dvh flex-col" style={{ background: C.page, color: C.ink }}>
      <header className="flex shrink-0 items-center justify-between border-b px-5 py-3" style={{ borderColor: C.line, background: C.card }}>
        <div className="flex items-baseline gap-2.5">
          {/* The crumb doubles as the way back, so there's no separate nav. */}
          <button onClick={() => setView('tracks')} className="text-[15px] font-semibold tracking-tight">Acumen</button>
          {view !== 'tracks' && (
            <button onClick={() => setView('words')} className="text-[11px]" style={{ color: C.muted }}>
              {view === 'numbers' ? 'Numbers' : view === 'learn' ? 'Words · Learn' : 'Words · Reach'}
            </button>
          )}
        </div>
        <Link to="/" className="flex items-center gap-1 text-[11px] uppercase tracking-wider hover:opacity-70" style={{ color: C.muted }}>
          <ChevronLeft size={13} /> Portfolio
        </Link>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        {view === 'tracks' && <Tracks onPick={t => setView(t)} />}

        {view === 'numbers' && (
          <Numbers
            tier={store.numTier}
            onTier={t => setStore(s2 => ({ ...s2, numTier: t }))}
            onPlay={startNumbers}
            onBack={() => setView('tracks')}
          />
        )}

        {view === 'words' && (
          <WordsMenu
            stats={all} recent={recent} prior={prior} owned={owned.size}
            savedCount={store.saved.length}
            onLearn={() => setView('learn')} onDrill={start} onHone={startHone}
            onCloze={() => startWordGame('cloze')} onRoots={() => startWordGame('roots')}
            onDictionary={() => setView('dictionary')}
          />
        )}

        {view === 'dictionary' && (
          <Dictionary saved={store.saved} owned={owned} onToggle={toggleSave} onBack={() => setView('words')} />
        )}

        {view === 'learn' && (
          <Learn
            marks={store.marks}
            owned={owned}
            saved={store.saved}
            onToggleSave={toggleSave}
            onMark={(word, mark) => setStore(s2 => ({ ...s2, marks: { ...s2.marks, [word]: mark } }))}
            onDone={() => setView('words')}
          />
        )}

        {view === 'cloze' && item && (
          <Cloze
            items={items} idx={idx} typed={typed} setTyped={setTyped}
            revealed={revealed} inputRef={inputRef}
            isSaved={store.saved.includes(item.word)} onToggleSave={() => toggleSave(item.word)}
            onSubmit={submit} onSkip={() => settle('blank')} onNext={next}
            onDone={() => setView('words')}
          />
        )}

        {view === 'roots' && item && (
          <Roots
            items={items} idx={idx} typed={typed} setTyped={setTyped}
            revealed={revealed} inputRef={inputRef}
            isSaved={store.saved.includes(item.word)} onToggleSave={() => toggleSave(item.word)}
            onSubmit={submit} onSkip={() => settle('blank')} onNext={next}
            onDone={() => setView('words')}
          />
        )}

        {view === 'numbers-drill' && questions[idx] && (
          <NumberDrill
            game={numGame} questions={questions} idx={idx}
            typed={typed} setTyped={setTyped} revealed={numRevealed} inputRef={inputRef}
            onSubmit={submitNumber} onSkip={() => setNumRevealed('blank')} onNext={nextNumber}
            onDone={() => setView('numbers')}
          />
        )}

        {view === 'numbers-done' && (
          <NumbersDone
            game={numGame} score={numScore} total={questions.length}
            onAgain={() => startNumbers(numGame)} onHome={() => setView('numbers')}
          />
        )}

        {view === 'hone' && item && (
          <Hone
            items={items} idx={idx} chosen={honeChoice}
            onChoose={setHoneChoice} onNext={honeNext}
            onDone={() => setView('words')}
          />
        )}

        {view === 'drill' && item && (
          <Drill
            item={item} idx={idx} total={items.length}
            typed={typed} setTyped={setTyped}
            revealed={revealed} elapsed={elapsed}
            inputRef={inputRef}
            isSaved={store.saved.includes(item.word)}
            onToggleSave={() => toggleSave(item.word)}
            onSubmit={submit} onSkip={() => settle('blank')} onNext={next}
          />
        )}

        {view === 'done' && (
          <Done attempts={attempts} items={items}
            saved={store.saved} onToggleSave={toggleSave}
            onAgain={start} onHome={() => setView('words')} />
        )}
      </main>
    </div>
  );
}

// ─── Track picker ────────────────────────────────────────────────────────────

/**
 * The first question is which thing you're sharpening, not which game you
 * want. Words and Numbers are different skills that happen to share an
 * engine, and mixing them in one list would make the app feel like a pile of
 * mini-games rather than two tracks.
 */
function Tracks({ onPick }: { onPick: (t: 'words' | 'numbers') => void }) {
  return (
    <div className="mx-auto max-w-lg px-6 py-12">
      <h2 className="mb-1 text-[22px] font-semibold tracking-tight">What are you sharpening?</h2>
      <p className="mb-8 text-[12.5px]" style={{ color: C.muted }}>
        Both fail the same way — you need an answer in four seconds and it isn't there.
      </p>

      <button onClick={() => onPick('words')}
        className="mb-3 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[17px] font-semibold">Words</span>
          <span className="h-1.5 w-12 rounded-full" style={{ background: GRADIENT }} />
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Finding the precise word while someone waits. Learn new ones, then
          drill reaching for them.
        </p>
      </button>

      <button onClick={() => onPick('numbers')}
        className="w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[17px] font-semibold">Numbers</span>
          <span className="rounded-full border px-2 py-0.5 text-[9.5px] uppercase tracking-wider"
            style={{ borderColor: C.line, color: C.muted }}>not built yet</span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Mental arithmetic, orders of magnitude, probability. The same failure
          in a market-sizing question.
        </p>
      </button>
    </div>
  );
}

function Numbers({ tier, onTier, onPlay, onBack }: {
  tier: Tier;
  onTier: (t: Tier) => void;
  onPlay: (g: NumGame) => void;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h2 className="mb-1 text-[20px] font-semibold tracking-tight">Numbers</h2>
      <p className="mb-6 text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
        Questions are generated, not drawn from a list — so unlike Words, this
        track can&rsquo;t be memorised. Every answer comes with the method, because
        being told you were wrong teaches nothing.
      </p>

      <div className="mb-6">
        <p className="mb-2 text-[9.5px] uppercase tracking-[0.14em]" style={{ color: C.muted }}>Difficulty</p>
        <div className="flex gap-1.5">
          {([1, 2, 3] as Tier[]).map(t => (
            <button key={t} onClick={() => onTier(t)}
              className="flex-1 rounded-full border py-1.5 text-[11.5px] transition-colors"
              style={{
                borderColor: tier === t ? C.accent : C.line,
                background: tier === t ? `${C.accent}0D` : 'transparent',
                color: tier === t ? C.accent : C.muted,
              }}>
              {t === 1 ? 'Warm up' : t === 2 ? 'Working' : 'Sharp'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-8 space-y-3">
        {NUM_GAMES.map(g => (
          <button key={g.id} onClick={() => onPlay(g.id)}
            className="w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
            style={{ borderColor: C.line, background: C.card }}>
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-[16px] font-semibold">{g.name}</span>
              <span className="text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>{g.note}</span>
            </div>
            <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>{g.trains}</p>
          </button>
        ))}
      </div>

      <button onClick={onBack} className="text-[12px] hover:opacity-70" style={{ color: C.accent }}>
        &larr; Back
      </button>
    </div>
  );
}

function NumbersDone({ game, score, total, onAgain, onHome }: {
  game: NumGame; score: number; total: number; onAgain: () => void; onHome: () => void;
}) {
  const meta = NUM_GAMES.find(g => g.id === game)!;
  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h2 className="mb-6 text-[15px] font-medium">{meta.name} &mdash; set complete</h2>
      <div className="mb-8 grid grid-cols-2 gap-3">
        <Stat label="Right" value={`${score}/${total}`} note={meta.note} />
        <Stat label="Rate" value={`${Math.round((score / Math.max(1, total)) * 100)}%`} note="this set" />
      </div>
      {/* No trend line yet: number sets aren't written to history, because
          mixing generated arithmetic into the word metrics would corrupt the
          one number the PRD actually bets on. */}
      <p className="mb-8 text-[11.5px] leading-relaxed" style={{ color: C.muted }}>
        Not recorded against your word progress &mdash; mixing the two would muddy
        the reach-time measurement that Words exists to test.
      </p>
      <div className="flex gap-2">
        <button onClick={onAgain}
          className="flex-1 rounded-full py-2.5 text-[12px] text-white transition-opacity hover:opacity-90"
          style={{ background: GRADIENT }}>Another set</button>
        <button onClick={onHome}
          className="rounded-full border px-5 text-[12px]"
          style={{ borderColor: C.line, color: C.muted }}>Done</button>
      </div>
    </div>
  );
}

// ─── Learn ───────────────────────────────────────────────────────────────────

/**
 * No clock, no scoring, nothing to fail.
 *
 * The drill trains retrieval, which only works on words you already hold. For
 * a word you've genuinely never met, a timed test isn't practice — it's just
 * being told you don't know something. Learn is the other half: meet the word,
 * see what it's near and how it differs, and say whether you want it drilled.
 *
 * What you mark here feeds the drill's weighting directly, which is what stops
 * this being a glossary bolted onto the side.
 */
function Learn({ marks, owned, saved, onToggleSave, onMark, onDone }: {
  marks: Record<string, Mark>;
  owned: Set<string>;
  saved: string[];
  onToggleSave: (word: string) => void;
  onMark: (word: string, mark: Mark) => void;
  onDone: () => void;
}) {
  // Unseen first, then anything flagged for learning. Words already owned sit
  // at the back — you can still reach them, they just aren't the point.
  const queue = useMemo(() => {
    const rank = (w: WordItem) =>
      marks[w.word] === 'learning' ? 1
      : owned.has(w.word) ? 3
      : marks[w.word] === 'known' ? 2
      : 0;
    return [...WORDS].sort((a, b) => rank(a) - rank(b));
  }, [marks, owned]);

  const [i, setI] = useState(0);
  const w = queue[i];
  const mark = marks[w.word];
  const isSaved = saved.includes(w.word);

  const go = (d: number) => setI(x => Math.min(queue.length - 1, Math.max(0, x + d)));
  const decide = (m: Mark) => { onMark(w.word, m); if (i < queue.length - 1) go(1); };

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
        <span>{i + 1} of {queue.length}</span>
        <span className="uppercase tracking-wider">No clock</span>
      </div>

      <div className="mb-5 rounded-2xl border p-6" style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-[26px] font-semibold tracking-tight">{w.word}</h2>
            <span className="rounded-full border px-2 py-0.5 text-[9.5px] uppercase tracking-wider"
              style={{
                borderColor: w.register === 'stretch' ? `${C.accent2}55` : C.line,
                color: w.register === 'stretch' ? C.accent2 : C.muted,
              }}>
              {w.register === 'stretch' ? 'a reach' : 'everyday'}
            </span>
          </div>
          <SaveButton saved={saved.includes(w.word)} onClick={() => onToggleSave(w.word)} />
        </div>

        <WordDetail w={w} />
      </div>

      {/* Two opposite actions, no third. "Drill me on this" used to sit
          here and did almost exactly what Keep does — weight the word up —
          but invisibly, with no list to show for it. Keep now writes the
          same flag, so nothing previously marked is lost. */}
      <div className="mb-8 flex gap-2">
        <button onClick={() => { onToggleSave(w.word); if (!isSaved) decide('learning'); }}
          className="flex-1 rounded-full py-2.5 text-[12px] text-white transition-opacity hover:opacity-90"
          style={{ background: isSaved ? GRADIENT : C.ink }}>
          {isSaved ? 'In your dictionary ✓' : 'Keep this word'}
        </button>
        <button onClick={() => decide('known')}
          className="flex-1 rounded-full border py-2.5 text-[12px] transition-colors hover:opacity-80"
          style={{
            borderColor: mark === 'known' ? C.hit : C.line,
            color: mark === 'known' ? C.hit : C.muted,
          }}>
          {mark === 'known' ? 'Already know it ✓' : 'I know this one'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <button onClick={() => go(-1)} disabled={i === 0}
          className="text-[12px] disabled:opacity-30" style={{ color: C.muted }}>← Previous</button>
        <button onClick={onDone} className="text-[12px] hover:opacity-70" style={{ color: C.accent }}>
          Done for now
        </button>
        <button onClick={() => go(1)} disabled={i >= queue.length - 1}
          className="text-[12px] disabled:opacity-30" style={{ color: C.muted }}>Next →</button>
      </div>
    </div>
  );
}


/** The same control wherever a word is on screen, so saving is one habit. */
function SaveButton({ saved, onClick, label }: { saved: boolean; onClick: () => void; label?: boolean }) {
  return (
    <button onClick={onClick}
      title={saved ? 'In your dictionary' : 'Save to your dictionary'}
      className="flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors hover:opacity-80"
      style={{
        borderColor: saved ? C.accent : C.line,
        color: saved ? C.accent : C.muted,
        background: saved ? `${C.accent}0D` : 'transparent',
      }}>
      {saved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
      {label !== false && (saved ? 'Saved' : 'Keep')}
    </button>
  );
}


/**
 * Everything known about a word, in one place.
 *
 * Shared by Learn and the dictionary deliberately — two renderings of the
 * same thing drift, and the next game should inherit this rather than
 * reinvent it. Origin renders only when it exists: three words have none
 * because I wasn't confident enough to write one, and a plausible invented
 * etymology is worse than a gap, since it would be memorised as fact.
 */
function WordDetail({ w, compact }: { w: WordItem; compact?: boolean }) {
  return (
    <>
      <p className={`${compact ? 'text-[12.5px]' : 'text-[15px]'} leading-snug`}>{w.meaning}</p>

      {w.examples && (
        <ul className={`mt-3 space-y-1.5 border-l pl-3`} style={{ borderColor: C.line }}>
          {w.examples.map((ex, i) => (
            <li key={i} className={`${compact ? 'text-[11.5px]' : 'text-[13px]'} italic leading-snug`}
              style={{ color: C.muted }}>
              {ex}
            </li>
          ))}
        </ul>
      )}

      {w.origin && (
        <div className="mt-4">
          <p className="mb-1 text-[9.5px] uppercase tracking-[0.14em]" style={{ color: C.muted }}>Origin</p>
          <p className={`${compact ? 'text-[11.5px]' : 'text-[12.5px]'} leading-relaxed`} style={{ color: C.muted }}>
            {renderEmphasis(w.origin)}
          </p>
        </div>
      )}

      {w.near && (
        <div className="mt-4">
          <p className="mb-1.5 text-[9.5px] uppercase tracking-[0.14em]" style={{ color: C.muted }}>
            Close, but not the same
          </p>
          <div className="flex flex-wrap gap-1.5">
            {w.near.map(n => (
              <span key={n} className="rounded-full border px-2.5 py-1 text-[11.5px]"
                style={{ borderColor: C.line, color: C.muted }}>{n}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Origins use *italics* for the source word and **bold** for English
 *  relatives. Rendering them beats showing raw asterisks. */
function renderEmphasis(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith('**')) return <b key={i} style={{ color: C.ink, fontWeight: 600 }}>{part.slice(2, -2)}</b>;
    if (part.startsWith('*')) return <i key={i}>{part.slice(1, -1)}</i>;
    return <span key={i}>{part}</span>;
  });
}

// ─── Dictionary ──────────────────────────────────────────────────────────────

/**
 * Words you chose to keep.
 *
 * Kept separate from "owned" on purpose. Owned is earned — three correct days
 * — and the app decides it. This is the list you build deliberately, and the
 * gap between the two is the interesting part: a word can be saved and not yet
 * owned, which is precisely the list worth practising.
 */
function Dictionary({ saved, owned, onToggle, onBack }: {
  saved: string[]; owned: Set<string>; onToggle: (w: string) => void; onBack: () => void;
}) {
  const items = saved
    .map(w => WORDS.find(x => x.word === w))
    .filter((w): w is WordItem => !!w);
  const earned = items.filter(w => owned.has(w.word)).length;

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="text-[20px] font-semibold tracking-tight">My dictionary</h2>
        <button onClick={onBack} className="text-[12px] hover:opacity-70" style={{ color: C.accent }}>Back</button>
      </div>

      {items.length === 0 ? (
        <p className="pt-10 text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Nothing saved yet. Hit <b style={{ color: C.ink }}>Keep</b> on any word —
          in Learn, or the moment a drill reveals one you wish you'd had.
        </p>
      ) : (
        <>
          <p className="mb-6 text-[12px]" style={{ color: C.muted }}>
            {items.length} saved · {earned} of them owned
            <span className="ml-1 opacity-70">(right on three separate days)</span>
          </p>
          <div className="divide-y rounded-xl border" style={{ borderColor: C.line, background: C.card }}>
            {items.map(w => (
              <div key={w.word} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-baseline gap-2">
                    <span className="text-[14px] font-medium">{w.word}</span>
                    {owned.has(w.word) && (
                      <span className="rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wider"
                        style={{ background: `${C.hit}14`, color: C.hit }}>owned</span>
                    )}
                  </div>
                  <WordDetail w={w} compact />
                </div>
                <SaveButton saved onClick={() => onToggle(w.word)} label={false} />
              </div>
            ))}
          </div>
          <p className="mt-6 text-[11px] leading-relaxed" style={{ color: C.muted }}>
            Saved words come up more often in Reach — keeping one is also a
            request to be tested on it.
          </p>
        </>
      )}
    </div>
  );
}

// ─── Hone ────────────────────────────────────────────────────────────────────

/**
 * Reach trains production: hold a meaning, produce the word. Hone trains the
 * other half — discrimination. You're shown a meaning and five candidates
 * that are all nearly right, and you pick the exact one.
 *
 * This is the failure the owner actually described: *"I didn't want to say
 * strongly, but I didn't know the right better word."* He had candidates. He
 * couldn't tell which was precise. Producing a word and choosing between
 * near-synonyms are different skills, and only one of them is Reach.
 *
 * Uses the existing `near` data, so it needed no new content — those words
 * were already chosen as plausible-but-wrong, which is exactly what a
 * distractor has to be. Distractors that are obviously wrong teach nothing.
 */
function Hone({ items, idx, chosen, onChoose, onNext, onDone }: {
  items: WordItem[];
  idx: number;
  chosen: string | null;
  onChoose: (c: string) => void;
  onNext: () => void;
  onDone: () => void;
}) {
  const w = items[idx];

  // Shuffled once per item, seeded off the word so re-renders don't reorder
  // the options underneath a cursor that's already moving.
  const options = useMemo(() => {
    const opts = [w.word, ...(w.near ?? [])].slice(0, 5);
    return opts
      .map(o => ({ o, k: (o.charCodeAt(0) * 31 + o.length * 17 + w.word.length) % 97 }))
      .sort((a, b) => a.k - b.k)
      .map(x => x.o);
  }, [w]);

  const right = chosen === w.word;

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
        <span>{idx + 1} of {items.length}</span>
        <span className="uppercase tracking-wider">Which one is exact?</span>
      </div>

      <p className="mb-7 text-[19px] leading-snug">{w.meaning}</p>

      <div className="mb-6 space-y-2">
        {options.map(o => {
          const isAnswer = o === w.word;
          const picked = chosen === o;
          // Before answering: neutral. After: the answer is always marked,
          // and a wrong pick is marked too — seeing both together is the
          // lesson, rather than just being told you were wrong.
          const state = !chosen ? 'idle' : isAnswer ? 'answer' : picked ? 'wrong' : 'dim';
          return (
            <button key={o} onClick={() => !chosen && onChoose(o)} disabled={!!chosen}
              className="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[14px] transition-all disabled:cursor-default"
              style={{
                borderColor: state === 'answer' ? C.hit : state === 'wrong' ? C.near : C.line,
                background: state === 'answer' ? `${C.hit}0D` : state === 'wrong' ? `${C.near}0D` : C.card,
                color: state === 'dim' ? C.blank : C.ink,
                opacity: state === 'dim' ? 0.55 : 1,
              }}>
              {o}
              {state === 'answer' && <Check size={15} style={{ color: C.hit }} />}
              {state === 'wrong' && <span className="text-[11px]" style={{ color: C.near }}>close</span>}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="mb-6">
          <p className="mb-3 text-[13px]" style={{ color: right ? C.hit : C.near }}>
            {right
              ? 'Exact.'
              : <>Not quite — <b className="font-semibold" style={{ color: C.ink }}>{w.word}</b> is the precise one.</>}
          </p>
          <WordDetail w={w} compact />
        </div>
      )}

      <div className="flex items-center justify-between">
        <button onClick={onDone} className="text-[12px] hover:opacity-70" style={{ color: C.muted }}>
          Stop here
        </button>
        {chosen && (
          <button onClick={onNext}
            className="flex items-center gap-2 rounded-full px-5 py-2 text-[12px] text-white"
            style={{ background: GRADIENT }}>
            {idx + 1 >= items.length ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Cloze ───────────────────────────────────────────────────────────────────

/**
 * Fill the gap in a real sentence.
 *
 * The most evidence-backed format here. Retrieval beats recognition, and
 * retrieval *in context* beats retrieval from a bare definition — the sentence
 * supplies the cues a meeting supplies, so what you practise matches what you
 * need. It is the backbone of every serious spaced-repetition system for a
 * reason.
 *
 * Costs nothing in content: every word already carries two example sentences,
 * so the gap is just the word removed. The second example is held back and
 * shown afterwards, which gives the second context that makes a word stick
 * rather than a single frozen phrase.
 */
function Cloze({ items, idx, typed, setTyped, revealed, inputRef, isSaved, onToggleSave, onSubmit, onSkip, onNext, onDone }: {
  items: WordItem[]; idx: number;
  typed: string; setTyped: (s: string) => void;
  revealed: Outcome | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  isSaved: boolean; onToggleSave: () => void;
  onSubmit: () => void; onSkip: () => void; onNext: () => void; onDone: () => void;
}) {
  const w = items[idx];
  // Blank the word wherever it appears, inflections included.
  const stem = w.word.slice(0, Math.max(4, w.word.length - 2));
  const sentence = (w.examples?.[0] ?? '').replace(new RegExp(`\\b${stem}\\w*`, 'gi'), ' _____ ');

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
        <span>{idx + 1} of {items.length}</span>
        <span className="uppercase tracking-wider">Fill the gap</span>
      </div>

      <p className="mb-7 text-[19px] leading-relaxed">{sentence}</p>

      <input
        ref={inputRef} value={typed} disabled={!!revealed}
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') (revealed ? onNext() : onSubmit()); }}
        placeholder="the missing word…"
        className="w-full border-b pb-2 text-[18px] outline-none transition-colors placeholder:text-neutral-300 disabled:opacity-60"
        style={{ borderColor: C.line, color: C.ink }}
      />

      {!revealed && (
        <div className="mt-6 flex items-center gap-3">
          <button onClick={onSubmit} disabled={!typed.trim()}
            className="rounded-full px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ background: typed.trim() ? GRADIENT : C.blank }}>Answer</button>
          <button onClick={onSkip} className="flex items-center gap-1.5 text-[12px]" style={{ color: C.muted }}>
            <SkipForward size={13} /> No idea
          </button>
          <button onClick={onDone} className="ml-auto text-[12px]" style={{ color: C.muted }}>Stop</button>
        </div>
      )}

      {revealed && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-[13px]"
              style={{ color: revealed === 'hit' ? C.hit : revealed === 'near' ? C.near : C.muted }}>
              {revealed === 'hit' ? <><Check size={15} /> {w.word}</> : <>The word was <b className="font-semibold" style={{ color: C.ink }}>{w.word}</b></>}
            </span>
            <SaveButton saved={isSaved} onClick={onToggleSave} />
          </div>
          {/* The held-back second example. One context teaches a phrase; two
              teach a word. */}
          {w.examples?.[1] && (
            <p className="mb-4 border-l pl-3 text-[13px] italic leading-snug" style={{ borderColor: C.line, color: C.muted }}>
              {w.examples[1]}
            </p>
          )}
          <button onClick={onNext}
            className="flex items-center gap-2 rounded-full px-5 py-2 text-[12px] text-white"
            style={{ background: GRADIENT }}>
            {idx + 1 >= items.length ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Roots ───────────────────────────────────────────────────────────────────

/**
 * Name the word from where it came from.
 *
 * Elaborative encoding: a word hung on a story is held by more than one
 * thread. "The region around Sparta, whose people were famous for saying as
 * little as possible" gives *laconic* a hook that a definition cannot — and
 * recall fails one cue at a time, so a second route in is worth more than a
 * second repetition of the first.
 *
 * Only the 57 words with an origin are eligible. The three without one are
 * excluded rather than given an invented etymology.
 */
function Roots({ items, idx, typed, setTyped, revealed, inputRef, isSaved, onToggleSave, onSubmit, onSkip, onNext, onDone }: {
  items: WordItem[]; idx: number;
  typed: string; setTyped: (s: string) => void;
  revealed: Outcome | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  isSaved: boolean; onToggleSave: () => void;
  onSubmit: () => void; onSkip: () => void; onNext: () => void; onDone: () => void;
}) {
  const w = items[idx];
  // The origin sometimes names the word itself; blanking it keeps it a question.
  const stem = w.word.slice(0, Math.max(4, w.word.length - 2));
  const clue = (w.origin ?? '').replace(new RegExp(`\\b${stem}\\w*`, 'gi'), '____');

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
        <span>{idx + 1} of {items.length}</span>
        <span className="uppercase tracking-wider">Which word came from this?</span>
      </div>

      <p className="mb-3 text-[17px] leading-relaxed">{renderEmphasis(clue)}</p>
      <p className="mb-7 text-[13px]" style={{ color: C.muted }}>It means: {w.meaning}</p>

      <input
        ref={inputRef} value={typed} disabled={!!revealed}
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') (revealed ? onNext() : onSubmit()); }}
        placeholder="the word…"
        className="w-full border-b pb-2 text-[18px] outline-none transition-colors placeholder:text-neutral-300 disabled:opacity-60"
        style={{ borderColor: C.line, color: C.ink }}
      />

      {!revealed && (
        <div className="mt-6 flex items-center gap-3">
          <button onClick={onSubmit} disabled={!typed.trim()}
            className="rounded-full px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ background: typed.trim() ? GRADIENT : C.blank }}>Answer</button>
          <button onClick={onSkip} className="flex items-center gap-1.5 text-[12px]" style={{ color: C.muted }}>
            <SkipForward size={13} /> No idea
          </button>
          <button onClick={onDone} className="ml-auto text-[12px]" style={{ color: C.muted }}>Stop</button>
        </div>
      )}

      {revealed && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-[13px]"
              style={{ color: revealed === 'hit' ? C.hit : C.muted }}>
              {revealed === 'hit' ? <><Check size={15} /> {w.word}</> : <>It was <b className="font-semibold" style={{ color: C.ink }}>{w.word}</b></>}
            </span>
            <SaveButton saved={isSaved} onClick={onToggleSave} />
          </div>
          <WordDetail w={w} compact />
          <button onClick={onNext}
            className="mt-5 flex items-center gap-2 rounded-full px-5 py-2 text-[12px] text-white"
            style={{ background: GRADIENT }}>
            {idx + 1 >= items.length ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Numbers drill ───────────────────────────────────────────────────────────

/**
 * One screen for all four number games — they differ only in their generator.
 *
 * The method shown after every answer, right or wrong, is the part that
 * teaches. Being told you got 18% of 4,200 wrong is worthless. Being told to
 * take 10%, then build the rest from it, is a technique you keep. Correct
 * answers get the method too: getting there slowly is still worth improving.
 */
function NumberDrill({ game, questions, idx, typed, setTyped, revealed, inputRef, onSubmit, onSkip, onNext, onDone }: {
  game: NumGame;
  questions: NumQuestion[]; idx: number;
  typed: string; setTyped: (s: string) => void;
  revealed: 'hit' | 'blank' | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSubmit: () => void; onSkip: () => void; onNext: () => void; onDone: () => void;
}) {
  const q = questions[idx];
  const meta = NUM_GAMES.find(g => g.id === game)!;

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-6 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
        <span>{idx + 1} of {questions.length}</span>
        <span className="uppercase tracking-wider">{meta.name}</span>
      </div>

      <p className="mb-2 text-[21px] leading-snug">{q.prompt}</p>
      {q.tolerance > 0 && (
        <p className="mb-6 text-[11.5px]" style={{ color: C.muted }}>
          Close enough counts — within {Math.round(q.tolerance * 100)}%.
        </p>
      )}

      <input
        ref={inputRef} value={typed} disabled={!!revealed}
        inputMode="numeric"
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') (revealed ? onNext() : onSubmit()); }}
        placeholder={q.unit === '%' ? 'a percentage…' : 'a number…'}
        className="mt-4 w-full border-b pb-2 text-[20px] tabular-nums outline-none transition-colors placeholder:text-neutral-300 disabled:opacity-60"
        style={{ borderColor: C.line, color: C.ink }}
      />

      {!revealed && (
        <div className="mt-6 flex items-center gap-3">
          <button onClick={onSubmit} disabled={!typed.trim()}
            className="rounded-full px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ background: typed.trim() ? GRADIENT : C.blank }}>Answer</button>
          <button onClick={onSkip} className="flex items-center gap-1.5 text-[12px]" style={{ color: C.muted }}>
            <SkipForward size={13} /> Skip
          </button>
          <button onClick={onDone} className="ml-auto text-[12px]" style={{ color: C.muted }}>Stop</button>
        </div>
      )}

      {revealed && (
        <div className="mt-6">
          <p className="mb-3 text-[14px]" style={{ color: revealed === 'hit' ? C.hit : C.muted }}>
            {revealed === 'hit'
              ? <><Check size={15} className="inline" /> {q.answer.toLocaleString('en-GB')}{q.unit === '%' ? '%' : ''}</>
              : <>It was <b className="font-semibold" style={{ color: C.ink }}>{q.answer.toLocaleString('en-GB')}{q.unit === '%' ? '%' : ''}</b></>}
          </p>
          <div className="mb-5 rounded-xl border p-4" style={{ borderColor: C.line, background: C.card }}>
            <p className="mb-1 text-[9.5px] uppercase tracking-[0.14em]" style={{ color: C.muted }}>How to do it in your head</p>
            <p className="text-[13px] leading-relaxed">{q.method}</p>
          </div>
          <button onClick={onNext}
            className="flex items-center gap-2 rounded-full px-5 py-2 text-[12px] text-white"
            style={{ background: GRADIENT }}>
            {idx + 1 >= questions.length ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Words menu ────────────────────────────────────────────────────────────────────

function WordsMenu({ stats, recent, prior, owned, savedCount, onLearn, onDrill, onHone, onCloze, onRoots, onDictionary }: {
  stats: ReturnType<typeof statsFor>;
  recent: ReturnType<typeof statsFor>;
  prior: ReturnType<typeof statsFor>;
  owned: number;
  savedCount: number;
  onLearn: () => void;
  onDrill: () => void;
  onHone: () => void;
  onCloze: () => void;
  onRoots: () => void;
  onDictionary: () => void;
}) {
  const delta = recent.medianReach != null && prior.medianReach != null
    ? recent.medianReach - prior.medianReach
    : null;

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h2 className="mb-1 text-[20px] font-semibold tracking-tight">Words</h2>
      <p className="mb-7 text-[12.5px]" style={{ color: C.muted }}>
        Meet them first, then practise reaching for them under a clock.
      </p>

      {/* Learn leads. Drilling a word you've never met isn't practice, it's
          just being told you don't know it — so the low-pressure half gets
          equal billing rather than being buried as a reference screen. */}
      <button onClick={onLearn}
        className="mb-3 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold">Learn</span>
          <span className="text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>No clock</span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Meet new words and what they sit near, with nothing on the clock.
        </p>
      </button>

      <button onClick={onDrill}
        className="mb-8 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold">Reach</span>
          <span className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>
            Timed <span className="h-1.5 w-8 rounded-full" style={{ background: GRADIENT }} />
          </span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Ten meanings, twelve seconds each. {stats.sessions ? 'Picks up what you keep missing.' : 'About five minutes.'}
        </p>
      </button>

      <button onClick={onDictionary}
        className="mb-8 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <span className="flex items-center gap-2">
          <Bookmark size={14} style={{ color: C.accent }} />
          <span className="text-[13px] font-medium">My dictionary</span>
        </span>
        <span className="text-[11.5px]" style={{ color: C.muted }}>
          {savedCount ? `${savedCount} saved` : 'nothing yet'}
        </span>
      </button>

      <button onClick={onHone}
        className="mb-3 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold">Hone</span>
          <span className="text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>No clock</span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Five words that are all nearly right. Pick the exact one.
        </p>
      </button>

      <button onClick={onCloze}
        className="mb-3 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold">Cloze</span>
          <span className="text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>In context</span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          A real sentence with the word taken out. Fill the gap.
        </p>
      </button>

      <button onClick={onRoots}
        className="mb-3 w-full rounded-2xl border p-5 text-left transition-shadow hover:shadow-sm"
        style={{ borderColor: C.line, background: C.card }}>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-[16px] font-semibold">Roots</span>
          <span className="text-[10.5px] uppercase tracking-wider" style={{ color: C.muted }}>Where it came from</span>
        </div>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.muted }}>
          Name the word from its origin. Sparta, for instance, gives you laconic.
        </p>
      </button>

      <div className="mb-8 divide-y rounded-xl border opacity-50" style={{ borderColor: C.line }}>
        {[['Parse', 'Land a rambling thought in twelve words'], ['Take', 'Speak for 45 seconds, count your fillers']].map(([n2, d]) => (
          <div key={n2} className="flex items-baseline gap-3 px-4 py-2">
            <span className="w-12 shrink-0 text-[12.5px] font-medium">{n2}</span>
            <span className="flex-1 text-[11.5px]" style={{ color: C.muted }}>{d}</span>
            <span className="text-[9.5px] uppercase tracking-wider" style={{ color: C.muted }}>soon</span>
          </div>
        ))}
      </div>

      {stats.sessions === 0 ? (
        <p className="text-center text-[12px]" style={{ color: C.muted }}>
          No history yet. The number that matters is how long you take to reach a
          word — it only means something after a week or two.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <Stat
            label="Median reach"
            value={recent.medianReach != null ? `${(recent.medianReach / 1000).toFixed(1)}s` : '—'}
            note={delta != null ? `${delta < 0 ? '↓' : '↑'} ${Math.abs(delta / 1000).toFixed(1)}s vs prior week` : 'last 7 sets'}
            good={delta != null ? delta < 0 : undefined}
          />
          <Stat
            label="Blanks"
            value={`${Math.round(recent.blankRate * 100)}%`}
            note="of words reached for"
          />
          <Stat label="Words owned" value={String(owned)} note="correct on 3 separate days" />
        </div>
      )}

      <p className="mt-10 text-[11px] leading-relaxed" style={{ color: C.muted }}>
        Showing up matters more than the score. A set you half-remember still
        counts; a set you skip doesn’t cost you anything but the rep.
      </p>
    </div>
  );
}

function Stat({ label, value, note, good }: { label: string; value: string; note: string; good?: boolean }) {
  return (
    <div className="rounded-xl border p-3" style={{ borderColor: C.line, background: C.card }}>
      <div className="text-[20px] leading-none"
        style={{ color: good === true ? C.hit : good === false ? C.near : C.ink }}>
        {value}
      </div>
      <div className="mt-1.5 text-[10px] uppercase tracking-wider text-neutral-500">{label}</div>
      <div className="mt-0.5 text-[10px] text-neutral-400">{note}</div>
    </div>
  );
}

// ─── Drill ───────────────────────────────────────────────────────────────────

function Drill({ item, idx, total, typed, setTyped, revealed, elapsed, inputRef, isSaved, onToggleSave, onSubmit, onSkip, onNext }: {
  item: WordItem; idx: number; total: number;
  typed: string; setTyped: (s: string) => void;
  revealed: Outcome | null; elapsed: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  isSaved: boolean; onToggleSave: () => void;
  onSubmit: () => void; onSkip: () => void; onNext: () => void;
}) {
  const left = Math.max(0, PER_ITEM_MS - elapsed);
  const frac = left / PER_ITEM_MS;

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider text-neutral-400">{idx + 1} of {total}</span>
        <span className={`text-[11px] tabular-nums ${frac < 0.25 ? 'text-amber-700' : 'text-neutral-400'}`}>
          {revealed ? '—' : `${(left / 1000).toFixed(1)}s`}
        </span>
      </div>

      {/* A bar rather than a countdown number: pressure you feel without a
          digit to stare at instead of thinking. */}
      <div className="mb-8 h-[4px] w-full overflow-hidden rounded-full" style={{ background: C.line }}>
        <div className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{ width: revealed ? '0%' : `${frac * 100}%`, background: GRADIENT }} />
      </div>

      <p className="mb-8 text-[19px] leading-snug">{item.meaning}</p>

      <input
        ref={inputRef} value={typed} disabled={!!revealed}
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') (revealed ? onNext() : onSubmit()); }}
        placeholder="the word…"
        className="w-full border-b pb-2 text-[18px] outline-none transition-colors placeholder:text-neutral-300 focus:border-[var(--acu-accent)] disabled:opacity-60"
        style={{ borderColor: C.line, color: C.ink, ["--acu-accent" as string]: C.accent }}
      />

      {!revealed && (
        <div className="mt-6 flex items-center gap-3">
          <button onClick={onSubmit} disabled={!typed.trim()}
            className="rounded-full px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ background: typed.trim() ? GRADIENT : C.blank }}>
            Answer
          </button>
          <button onClick={onSkip}
            className="flex items-center gap-1.5 text-[12px] text-neutral-400 hover:text-neutral-900">
            <SkipForward size={13} /> Can’t reach it
          </button>
        </div>
      )}

      {revealed && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-[13px]"
              style={{ color: revealed === 'hit' ? C.hit : revealed === 'near' ? C.near : C.muted }}>
              {revealed === 'hit' && <><Check size={15} /> {item.word}</>}
              {revealed === 'near' && <>Close — the word was <b className="font-semibold">{item.word}</b></>}
              {revealed === 'blank' && <>The word was <b className="font-semibold" style={{ color: C.ink }}>{item.word}</b></>}
            </span>
            <SaveButton saved={isSaved} onClick={onToggleSave} />
          </div>

          {item.near && (
            <p className="mb-5 text-[12px] leading-relaxed text-neutral-400">
              Near but not it: {item.near.join(' · ')} — each means something slightly different.
            </p>
          )}

          <button onClick={onNext}
            className="flex items-center gap-2 rounded-full px-5 py-2 text-[12px] text-white"
            style={{ background: GRADIENT }}>
            {idx + 1 >= total ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Done ────────────────────────────────────────────────────────────────────

function Done({ attempts, items, saved, onToggleSave, onAgain, onHome }: {
  attempts: Attempt[]; items: WordItem[];
  saved: string[]; onToggleSave: (w: string) => void;
  onAgain: () => void; onHome: () => void;
}) {
  const hits = attempts.filter(a => a.outcome === 'hit').length;
  const nears = attempts.filter(a => a.outcome === 'near').length;
  const blanks = attempts.filter(a => a.outcome === 'blank').length;
  const reach = median(attempts.filter(a => a.reachMs != null).map(a => a.reachMs!));
  const byWord = Object.fromEntries(items.map(i => [i.word, i]));

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h2 className="mb-6 text-[15px] font-medium">Set complete</h2>

      <div className="mb-8 grid grid-cols-3 gap-3">
        <Stat label="Reached" value={`${hits + nears}/${attempts.length}`} note={nears ? `${nears} close` : 'clean'} />
        <Stat label="Blanks" value={String(blanks)} note="couldn’t reach" />
        <Stat label="Median reach" value={reach != null ? `${(reach / 1000).toFixed(1)}s` : '—'} note="this set" />
      </div>

      {blanks > 0 && (
        <>
          <p className="mb-2 text-[10px] uppercase tracking-wider" style={{ color: C.muted }}>Worth another look</p>
          <div className="mb-8 divide-y rounded-xl border" style={{ borderColor: C.line, background: C.card }}>
            {attempts.filter(a => a.outcome === 'blank').map((a, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{a.word}</div>
                  <div className="text-[11.5px]" style={{ color: C.muted }}>{byWord[a.word]?.meaning}</div>
                </div>
                <SaveButton saved={saved.includes(a.word)} onClick={() => onToggleSave(a.word)} />
              </div>
            ))}
          </div>
        </>
      )}

      <div className="flex gap-2">
        <button onClick={onAgain}
          className="flex-1 rounded-full py-2.5 text-[12px] text-white transition-opacity hover:opacity-90"
          style={{ background: GRADIENT }}>
          Another set
        </button>
        <button onClick={onHome}
          className="rounded-full border px-5 text-[12px] transition-colors hover:opacity-80"
          style={{ borderColor: C.line, color: C.muted }}>
          Done
        </button>
      </div>
    </div>
  );
}

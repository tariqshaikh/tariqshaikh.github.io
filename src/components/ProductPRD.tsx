import React from 'react';

/**
 * A PRD modal driven by data rather than hand-written JSX.
 *
 * The four original modals are bespoke blocks of several hundred lines each,
 * which is why Slop Bowl and Acumen never got one — the cost of adding a
 * product was writing a page. This renders from a structure instead, so a new
 * product is an object.
 *
 * The shape is deliberately opinionated towards decisions rather than
 * features. A list of what a thing does is a brochure; what makes a PRD worth
 * reading is what was chosen, what was rejected, and what is still wrong.
 */

export interface PRDSection {
  h: string;
  body?: string;
  /** Decision / reasoning pairs — the part worth reading. */
  pairs?: { k: string; v: string }[];
  bullets?: string[];
}

export interface PRDData {
  id: string;
  eyebrow: string;
  title: React.ReactNode;
  tagline: string;
  status: string;
  date: string;
  /** Hex, used for rules and accents so each PRD reads as its product. */
  accent: string;
  headerBg: string;
  /** The problem, in one quotable line. */
  quote: string;
  intro: string;
  sections: PRDSection[];
  /** Stated plainly. A PRD with no known problems isn't finished, it's new. */
  limitations: string[];
  docPath: string;
}

export function ProductPRD({ data, onClose }: { data: PRDData; onClose: () => void }) {
  return (
    <>
      <div className="px-10 py-10 border-b flex items-start justify-between gap-4"
        style={{ background: data.headerBg, borderColor: `${data.accent}33` }}>
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] font-black mb-3"
            style={{ color: `${data.accent}B3` }}>
            {data.eyebrow}
          </div>
          <div className="text-5xl font-display leading-[0.8] tracking-tighter uppercase font-black text-white">
            {data.title}
          </div>
          <div className="flex gap-4 mt-8 text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2" style={{ background: data.accent }} /> {data.status}
            </span>
            <span>|</span>
            <span>{data.date}</span>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close"
          className="text-slate-400 text-3xl leading-none p-2 hover:text-white transition-colors">×</button>
      </div>

      <div className="p-10 bg-white">
        <div className="mb-12">
          <h2 className="font-serif text-2xl font-bold text-slate-900 mb-4 pb-2 border-b-2 border-slate-100">
            The Problem
          </h2>
          <div className="border-l-4 px-6 py-5 my-5 text-[16px] leading-[1.7] text-slate-200 italic"
            style={{ background: data.headerBg, borderColor: data.accent }}>
            “{data.quote}”
          </div>
          <p className="text-[16px] leading-[1.8] text-slate-600">{data.intro}</p>
        </div>

        {data.sections.map(s => (
          <div key={s.h} className="mb-12">
            <h2 className="font-serif text-2xl font-bold text-slate-900 mb-4 pb-2 border-b-2 border-slate-100">
              {s.h}
            </h2>
            {s.body && <p className="text-[15px] leading-[1.8] text-slate-600 mt-5">{s.body}</p>}

            {s.pairs && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7 mt-6">
                {s.pairs.map(p => (
                  <div key={p.k}>
                    <h3 className="text-sm font-bold uppercase tracking-widest mb-2" style={{ color: data.accent }}>
                      {p.k}
                    </h3>
                    <p className="text-[15px] leading-[1.7] text-slate-600">{p.v}</p>
                  </div>
                ))}
              </div>
            )}

            {s.bullets && (
              <ul className="mt-5 space-y-2.5">
                {s.bullets.map((b, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-[1.7] text-slate-600">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: data.accent }} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {/* Deliberately last and deliberately present. A PRD with no known
            problems isn't finished, it's new. */}
        <div className="mb-4">
          <h2 className="font-serif text-2xl font-bold text-slate-900 mb-4 pb-2 border-b-2 border-slate-100">
            What's Still Wrong
          </h2>
          <ul className="mt-5 space-y-2.5">
            {data.limitations.map((l, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-[1.7] text-slate-600">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-widest text-slate-400">
            Full document: {data.docPath}
          </p>
        </div>
      </div>
    </>
  );
}

// ─── The documents ───────────────────────────────────────────────────────────

export const SLOPBOWL_PRD: PRDData = {
  id: 'prd-slopbowl',
  eyebrow: 'P.005 · Product Requirements',
  title: <>Slop <span className="text-neutral-400 italic">Bowl</span></>,
  tagline: 'Pantry Graph & Meal Assembly',
  status: 'Shipped, iterating',
  date: 'Q4 2026',
  accent: '#A3A3A3',
  headerBg: '#101418',
  quote: 'You own thirty ingredients and still stand in front of the fridge with no idea what to make.',
  intro:
    'Recipe apps answer the wrong question — they start from a dish and tell you what to buy. The real question is the reverse: given what I already have, what can I build? A bowl is also not a recipe. It is a base, a protein, some texture, something poured over the top. The format is forgiving; the tooling was not.',
  sections: [
    {
      h: 'The Decision It Rests On',
      body:
        'The original spec had users draw connections between compatible ingredients by hand. That was rejected, and everything else follows from rejecting it.',
      pairs: [
        { k: 'Why hand-drawn fails', v: 'Drawing edges is O(N²) data entry standing in front of the only feature that pays off. Thirty ingredients is hundreds of lines before "what can I make" returns anything. The realistic outcome is twelve ingredients, four lines, nothing useful, churn.' },
        { k: 'What replaced it', v: 'Pairings are derived from the taxonomy — two ingredients pair if they can occupy different slots in a bowl. The seed pantry proves it: 24 items produce 250 pairings with zero user effort. The product is useful before you have done anything.' },
        { k: 'The graph is invisible', v: '19 ingredients derive 125 edges. Drawn, that is a hairball, and lighting up neighbours on hover made it worse. The rules still run — they power suggestions and the clash warnings — but the map earns its place through spatial grouping, not visible connections.' },
        { k: 'Six sections, not four', v: 'It began with four, and "Toppings & Mix-ins" held cucumber, berries and nuts — three unlike things. That overload is what made "where do fruits go?" genuinely ambiguous. Splitting it three ways gives every ingredient one obvious home.' },
      ],
    },
    {
      h: 'Choices Worth Defending',
      pairs: [
        { k: 'No graph library', v: 'React Flow was the obvious pick and was rejected: 1.16MB, licensing conditions on its attribution, and default chrome that fights a deliberately plain aesthetic. The canvas is ~200 lines of SVG. Dexie and Zustand went the same way — 3MB to store a pantry list is not a trade.' },
        { k: 'The board is fixed', v: 'Pan and zoom were both built and both removed. Panning meant the board drifted off-centre and every session opened somewhere different; zoom added a second way to look at the wrong thing on a board that always fits.' },
        { k: 'Positions are derived', v: 'Moving an ingredient into the bowl re-packs its cluster so the gap closes. Stored coordinates survive only as ordering, which keeps dragging meaningful — drag past a neighbour and the new order sticks, it just snaps tidy.' },
        { k: 'Layout is tested, not eyeballed', v: 'Cluster spacing has two hard bounds — rows clear the node height, columns clear the widest chip — enforced by a test over every pair at 1–40 items. It has caught real collisions twice, including a fix that was asymmetric and leaked 23 overlapping pairs.' },
      ],
    },
    {
      h: 'What It Refuses To Be',
      bullets: [
        'Not a recipe app. No instructions, no quantities, no cook times.',
        'Not a nutrition tracker. Macros are rough estimates, labelled as such, so they are not mistaken for a food diary.',
        'Not a shopping list. SlopShop stocks the pantry; it does not track what you need to buy.',
        'Not social. No sharing, no feeds.',
      ],
    },
  ],
  limitations: [
    'Nutrition is hand-written estimates. USDA FoodData Central is free and authoritative, but the app has no concept of quantity — "Greek Yogurt" has no nutrition, "170g of Greek Yogurt" does. A real API without portions would produce precise-looking numbers against an invented serving size, which is worse than honest estimates because it looks authoritative.',
    'Flavour profiles were removed. Sweet/savory/neutral used to gate pairings and keep Honey away from Grilled Chicken. Taking it out made suggestions broader and killed the clash warning. A deliberate simplification, and reversible.',
    'The name is taken on the Apple App Store. Shortlist for a rename: Heap, Scrap Bowl, Pantry Graph.',
    'A migration bug shipped: splitting four sections into six retired two role ids that every saved pantry still held, white-screening anyone with existing data while looking perfect for new users. Changing a persisted enum needs a migration.',
  ],
  docPath: 'docs/slopbowl-prd.md',
};

export const ACUMEN_PRD: PRDData = {
  id: 'prd-acumen',
  eyebrow: 'P.006 · Product Requirements',
  title: <>Acu<span className="italic" style={{ color: '#D6176B' }}>men</span></>,
  tagline: 'Words and numbers, under pressure',
  status: 'Work in progress',
  date: 'Q4 2026',
  accent: '#2B50FF',
  headerBg: '#120E1A',
  quote: 'I have great ideas that break down in delivery. I want to close that gap.',
  intro:
    'Acumen — from Latin acuere, to sharpen, from acus, a needle. Five minutes a day against a clock, on the two things that fail in the same moment: finding the precise word, and doing the arithmetic in your head. Both failures happen in a meeting, with someone waiting, and no time to look anything up.',
  sections: [
    {
      h: 'The Analysis',
      body:
        'Three failures were described as if they were one — not knowing the word, not reaching it fast enough, and the sentence collapsing. They need different training, and the pattern of answers disconfirmed part of the self-diagnosis.',
      pairs: [
        { k: 'Breadth is the smallest gap', v: 'Meetings, high-stakes moments and social settings were all named. Writing was not. If the words were genuinely absent, writing would hurt too — you would reach for the same missing word with a keyboard in front of you. So the bottleneck is processing under pressure, not inventory.' },
        { k: 'The central bet', v: 'Retrieval and composition are the real gaps, and all three may share one cause: working memory spent composing while simultaneously delivering. If that is right, one mechanism moves all three. Milestone 4 exists to find out whether it does.' },
        { k: 'The register ceiling', v: 'Every word must be sayable in a meeting without anyone noticing you reached for it. "Crisply" over "eloquently" — the second is correct and sounds like showing off. This is a hard rule, not a preference: an LLM asked for a better word reliably produces the showy one, which is why the pool is curated by hand.' },
        { k: 'Show up, do not streak', v: 'Reward presence, not perfection. No punishing streak that collapses after one missed day — that is how daily habits are lost rather than kept.' },
      ],
    },
    {
      h: 'Eight Games, Each For A Reason',
      body: 'Variety is a retention requirement — one drill goes stale in a fortnight — but each format was chosen for what it trains, not for variety itself.',
      pairs: [
        { k: 'Reach — free recall', v: 'Hold a meaning, produce the word, twelve seconds. The generation effect: producing beats recognising, so this is the strongest single format and the one the measurement is built on.' },
        { k: 'Cloze — recall in context', v: 'The best-evidenced format here. The sentence supplies the same cues a meeting supplies, so practice matches use. The second example sentence is held back for afterwards: one context teaches a phrase, two teach a word.' },
        { k: 'Hone — discrimination', v: 'Five candidates that are all nearly right. This is the failure actually described — "I did not want to say strongly, but I did not know the right better word." Candidates were available; ranking them was not. Reach cannot catch that.' },
        { k: 'Roots — elaborative encoding', v: 'Name the word from its origin. Recall fails one cue at a time, so a word hung on a story is held by more than one thread. Sparta gives you laconic in a way a definition cannot.' },
        { k: 'Numbers — generated, not curated', v: 'Sum, Percent, Round and Odds generate their questions, which matters beyond convenience: a generated track cannot be memorised, so it keeps measuring retrieval after a fixed list would have become recall of sixty specific items.' },
        { k: 'Method over score', v: 'Every number answer shows how to do it in your head, right or wrong. Being told you got 18% of 4,200 wrong is worthless; being told to take 10% and build from it is a technique you keep.' },
      ],
    },
    {
      h: 'Measurement',
      body: 'The owner\'s own criterion: "fewer blanks — I stop reaching and missing." So that is the headline number rather than a score.',
      bullets: [
        'Reach time — median milliseconds to a correct answer. Primary.',
        'Blanks — skips and timeouts, the owner\'s own metric.',
        'Words owned — correct on three separate days, not three times in one sitting, which only proves short-term memory.',
        'Number sets are deliberately excluded from word history: mixing generated arithmetic into reach time would corrupt the one measurement this bets on.',
      ],
    },
  ],
  limitations: [
    'The word pool is 101 hand-written entries. At ten per set that is eleven sittings before everything is familiar, which is a measurement problem rather than a content gap — Milestone 4 cannot give an honest answer about retrieval if the pool has been memorised.',
    'The first pool was too easy. The register ceiling was read as "keep it simple" and produced words the owner already owned; obviate is harder than crisp and far less forced. Tiers were added to separate difficulty from register.',
    'Typed, not spoken — though the failure happens out loud. Input is designed to be swappable so Take, the spoken drill that counts filler words, can arrive without a rewrite.',
    'Parse and Take are specified and unbuilt.',
    'The biggest risk cannot be fixed by shipping: trainers fail in week three, when nobody opens them. Four weeks of real use is the only test.',
  ],
  docPath: 'docs/articulation-prd.md',
};

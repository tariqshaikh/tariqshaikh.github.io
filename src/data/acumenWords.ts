/**
 * The word pool for Acumen.
 *
 * Hand-curated, not generated. An LLM asked for "a better word" reliably
 * produces `eloquently` — correct in meaning, and the exact thing the owner
 * said he doesn't want: words so big they look forced. The register ceiling
 * is a hard product rule, so the pool is written by hand and the model, when
 * it is used at all, selects from it rather than inventing.
 *
 * Meanings are phrased MEANING-FIRST — as the thing you are trying to say,
 * not as a dictionary definition of the word. A dictionary goes word →
 * meaning; the failure being trained is the reverse.
 *
 * `register`:
 *   plain   — nobody would notice you reached for it
 *   stretch — a visible reach, still defensible in a review
 *
 * `near` holds words that are close but not it. They are shown after an
 * answer to sharpen the distinction, and they stop a near-miss being scored
 * as a blank when the user was clearly in the right neighbourhood.
 */

export type Register = 'plain' | 'stretch';

export interface WordItem {
  word: string;
  /** What you're trying to say, phrased as the thought, not the definition. */
  meaning: string;
  register: Register;
  /** Close but distinct — shown as contrast, and accepted as a near-miss. */
  near?: string[];
}

export const WORDS: WordItem[] = [
  // ─── plain: precise, unremarkable, sayable anywhere ──────────────────────
  { word: 'exacerbate', meaning: 'to make a bad situation worse by what you do about it', register: 'plain', near: ['aggravate', 'worsen', 'compound'] },
  { word: 'crisp', meaning: 'short and sharp, with nothing wasted', register: 'plain', near: ['concise', 'terse', 'clean'] },
  { word: 'blunt', meaning: 'direct to the point of being uncomfortable', register: 'plain', near: ['candid', 'frank', 'brusque'] },
  { word: 'candid', meaning: 'honest in a way that costs you something to say', register: 'plain', near: ['frank', 'blunt', 'open'] },
  { word: 'fraught', meaning: 'loaded with tension or risk', register: 'plain', near: ['charged', 'tense', 'precarious'] },
  { word: 'granular', meaning: 'detailed down to the individual pieces', register: 'plain', near: ['detailed', 'fine-grained'] },
  { word: 'hedge', meaning: 'to soften a claim so you are not held to it', register: 'plain', near: ['qualify', 'equivocate', 'waffle'] },
  { word: 'nuance', meaning: 'a small distinction that changes the meaning', register: 'plain', near: ['subtlety', 'shade'] },
  { word: 'pragmatic', meaning: 'choosing what works over what is ideal', register: 'plain', near: ['practical', 'expedient'] },
  { word: 'prudent', meaning: 'cautious in a way that will look wise later', register: 'plain', near: ['careful', 'judicious', 'circumspect'] },
  { word: 'brittle', meaning: 'holds up until it doesn’t, then fails completely', register: 'plain', near: ['fragile', 'precarious'] },
  { word: 'murky', meaning: 'unclear in a way that feels deliberate', register: 'plain', near: ['opaque', 'vague', 'muddy'] },
  { word: 'stark', meaning: 'severe and impossible to soften', register: 'plain', near: ['bleak', 'blunt', 'harsh'] },
  { word: 'tangible', meaning: 'real enough to point at', register: 'plain', near: ['concrete', 'material'] },
  { word: 'terse', meaning: 'so brief it reads as curt', register: 'plain', near: ['curt', 'clipped', 'laconic'] },
  { word: 'thorny', meaning: 'difficult in a way that resists a clean answer', register: 'plain', near: ['knotty', 'vexed', 'intractable'] },
  { word: 'viable', meaning: 'capable of actually working', register: 'plain', near: ['feasible', 'workable', 'tenable'] },
  { word: 'arbitrary', meaning: 'chosen for no reason you could defend', register: 'plain', near: ['random', 'capricious'] },
  { word: 'incremental', meaning: 'improving in small steps rather than leaps', register: 'plain', near: ['gradual', 'stepwise'] },
  { word: 'redundant', meaning: 'already covered, so adding nothing', register: 'plain', near: ['superfluous', 'duplicative'] },
  { word: 'premature', meaning: 'right idea, acted on too early', register: 'plain', near: ['hasty', 'early'] },
  { word: 'marginal', meaning: 'real but too small to matter', register: 'plain', near: ['negligible', 'slight'] },
  { word: 'contingent', meaning: 'only true if something else holds', register: 'plain', near: ['conditional', 'dependent'] },
  { word: 'deliberate', meaning: 'done on purpose, not by accident', register: 'plain', near: ['intentional', 'considered'] },
  { word: 'rigorous', meaning: 'thorough enough to survive scrutiny', register: 'plain', near: ['exacting', 'stringent'] },
  { word: 'sweeping', meaning: 'broad to the point of ignoring exceptions', register: 'plain', near: ['broad', 'blanket'] },
  { word: 'entrenched', meaning: 'so established it resists being changed', register: 'plain', near: ['embedded', 'ingrained'] },
  { word: 'superficial', meaning: 'only touching the surface of the problem', register: 'plain', near: ['shallow', 'cursory'] },
  { word: 'volatile', meaning: 'liable to swing sharply without warning', register: 'plain', near: ['unstable', 'erratic'] },
  { word: 'coherent', meaning: 'the parts hold together and point the same way', register: 'plain', near: ['consistent', 'unified'] },

  // ─── stretch: a visible reach, still safe in a review ────────────────────
  { word: 'cogent', meaning: 'argued so clearly it is hard to disagree with', register: 'stretch', near: ['compelling', 'persuasive', 'lucid'] },
  { word: 'salient', meaning: 'the part that actually matters among many', register: 'stretch', near: ['pertinent', 'key', 'germane'] },
  { word: 'tacit', meaning: 'understood by everyone but never said out loud', register: 'stretch', near: ['implicit', 'unspoken'] },
  { word: 'nascent', meaning: 'just beginning, not yet formed', register: 'stretch', near: ['emerging', 'embryonic', 'fledgling'] },
  { word: 'tenuous', meaning: 'holding, but only barely', register: 'stretch', near: ['flimsy', 'slight', 'precarious'] },
  { word: 'opaque', meaning: 'impossible to see into or understand from outside', register: 'stretch', near: ['impenetrable', 'murky'] },
  { word: 'germane', meaning: 'genuinely relevant to the matter at hand', register: 'stretch', near: ['pertinent', 'relevant', 'apposite'] },
  { word: 'incisive', meaning: 'cutting straight to the heart of it', register: 'stretch', near: ['penetrating', 'trenchant', 'sharp'] },
  { word: 'circumspect', meaning: 'careful because you have considered what could go wrong', register: 'stretch', near: ['wary', 'guarded', 'prudent'] },
  { word: 'intractable', meaning: 'resistant to every solution tried so far', register: 'stretch', near: ['stubborn', 'obdurate'] },
  { word: 'orthogonal', meaning: 'unrelated to the thing being discussed', register: 'stretch', near: ['tangential', 'unrelated'] },
  { word: 'untenable', meaning: 'a position you cannot hold under pressure', register: 'stretch', near: ['indefensible', 'unsustainable'] },
  { word: 'specious', meaning: 'looks convincing and is wrong', register: 'stretch', near: ['plausible', 'spurious', 'fallacious'] },
  { word: 'pernicious', meaning: 'harmful in a quiet, gradual way', register: 'stretch', near: ['insidious', 'corrosive'] },
  { word: 'anodyne', meaning: 'so inoffensive it says nothing at all', register: 'stretch', near: ['bland', 'innocuous', 'vanilla'] },
  { word: 'laconic', meaning: 'using remarkably few words', register: 'stretch', near: ['terse', 'spare', 'taciturn'] },
  { word: 'prescient', meaning: 'right about something before there was evidence', register: 'stretch', near: ['foresighted', 'prophetic'] },
  { word: 'equivocal', meaning: 'worded so it could mean either thing', register: 'stretch', near: ['ambiguous', 'evasive'] },
  { word: 'perfunctory', meaning: 'done only to be seen doing it', register: 'stretch', near: ['cursory', 'token', 'going through the motions'] },
  { word: 'attenuate', meaning: 'to weaken something gradually', register: 'stretch', near: ['dilute', 'blunt', 'diminish'] },
  { word: 'conflate', meaning: 'to treat two different things as if they were one', register: 'stretch', near: ['merge', 'muddle', 'confuse'] },
  { word: 'predicated', meaning: 'resting entirely on one assumption', register: 'stretch', near: ['founded', 'contingent'] },
  { word: 'commensurate', meaning: 'proportionate to the thing it answers', register: 'stretch', near: ['proportionate', 'corresponding'] },
  { word: 'ostensible', meaning: 'the stated reason, probably not the real one', register: 'stretch', near: ['apparent', 'purported', 'nominal'] },
  { word: 'inexorable', meaning: 'coming whatever anyone does about it', register: 'stretch', near: ['relentless', 'inevitable'] },
  { word: 'reductive', meaning: 'simplified to the point of losing the truth', register: 'stretch', near: ['simplistic', 'crude'] },
  { word: 'nebulous', meaning: 'too vague to get hold of', register: 'stretch', near: ['hazy', 'amorphous', 'woolly'] },
  { word: 'adjacent', meaning: 'next to the problem rather than in it', register: 'stretch', near: ['neighbouring', 'tangential'] },
  { word: 'durable', meaning: 'holds up over time, not just today', register: 'stretch', near: ['lasting', 'resilient', 'enduring'] },
  { word: 'fungible', meaning: 'interchangeable with any other of its kind', register: 'stretch', near: ['interchangeable', 'substitutable'] },
];

/**
 * Words deliberately excluded, and why. Kept in the file so the ceiling is
 * enforced by a visible rule rather than by remembering it — the temptation
 * to add these is constant, because they are precise and they feel clever.
 */
export const EXCLUDED = [
  'eloquent', 'perspicacious', 'grandiloquent', 'sesquipedalian',
  'loquacious', 'magniloquent', 'pellucid', 'abstruse', 'recondite',
] as const;

export const byRegister = (r: Register) => WORDS.filter(w => w.register === r);

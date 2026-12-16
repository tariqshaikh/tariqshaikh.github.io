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
  /**
   * Where it came from. Omitted rather than guessed: a plausible-sounding
   * invented etymology is worse than none, because it would be memorised.
   */
  origin?: string;
  /**
   * Two sentences, deliberately not one. One alone reads as the only way to
   * use a word; two show the shape of it. Work-register where it fits
   * naturally, since that's where the word has to arrive.
   */
  examples?: string[];
}

export const WORDS: WordItem[] = [
  // ─── plain: precise, unremarkable, sayable anywhere ──────────────────────
  { word: 'exacerbate', meaning: 'to make a bad situation worse by what you do about it', register: 'plain', near: ['aggravate', 'worsen', 'compound'], origin: "Latin *exacerbare*, from *ex-* (thoroughly) + *acerbus* (harsh, bitter) — the same root as **acerbic**.", examples: ["Rewriting the spec mid-sprint exacerbated a delay we had already accepted.","Apologising again only exacerbated it."] },
  { word: 'crisp', meaning: 'short and sharp, with nothing wasted', register: 'plain', near: ['concise', 'terse', 'clean'], origin: "Latin *crispus*, \"curled\". The sense of brisk and clean-edged is a much later English drift.", examples: ["Her answer was crisp — three sentences, no hedging.","Keep the summary crisp; nobody reads past the first screen."] },
  { word: 'blunt', meaning: 'direct to the point of being uncomfortable', register: 'plain', near: ['candid', 'frank', 'brusque'], examples: ["He was blunt about the numbers, which the room needed.","I'll be blunt: this won't ship in March."] },
  { word: 'candid', meaning: 'honest in a way that costs you something to say', register: 'plain', near: ['frank', 'blunt', 'open'], origin: "Latin *candidus*, \"white, bright\" — purity of colour becoming purity of speech. Shares a root with **candle**.", examples: ["Can I be candid? The pricing is the problem, not the onboarding.","A candid retro is worth three polite ones."] },
  { word: 'fraught', meaning: 'loaded with tension or risk', register: 'plain', near: ['charged', 'tense', 'precarious'], origin: "Middle English, originally \"laden\" — the same word as **freight**. A fraught situation is a loaded one.", examples: ["The handover was fraught from the start.","It's a fraught decision because both options cost us a year."] },
  { word: 'granular', meaning: 'detailed down to the individual pieces', register: 'plain', near: ['detailed', 'fine-grained'], origin: "Latin *granum*, \"grain\" — broken down to the individual grains.", examples: ["Let's not get granular until we agree on the direction.","The report is granular enough to act on."] },
  { word: 'hedge', meaning: 'to soften a claim so you are not held to it', register: 'plain', near: ['qualify', 'equivocate', 'waffle'], origin: "Old English *hecg*, a boundary hedge. The betting sense comes from fencing something in to limit it.", examples: ["Stop hedging and give me a number.","He hedged every claim until the memo said nothing."] },
  { word: 'nuance', meaning: 'a small distinction that changes the meaning', register: 'plain', near: ['subtlety', 'shade'], origin: "French *nuance*, \"a shade of colour\", from *nue*, \"cloud\" — the gradations in a cloudy sky.", examples: ["The nuance is that it only breaks for returning users.","You lost the nuance when you summarised it to one line."] },
  { word: 'pragmatic', meaning: 'choosing what works over what is ideal', register: 'plain', near: ['practical', 'expedient'], origin: "Greek *pragma*, \"a thing done\" — judged by deeds rather than theory.", examples: ["The pragmatic call is to ship the ugly version now.","She's pragmatic about scope in a way the team trusts."] },
  { word: 'prudent', meaning: 'cautious in a way that will look wise later', register: 'plain', near: ['careful', 'judicious', 'circumspect'], origin: "Latin *providens*, \"foreseeing\", contracted — the same root as **provide**.", examples: ["It would be prudent to pilot it in one market first.","A prudent estimate, not an optimistic one."] },
  { word: 'brittle', meaning: 'holds up until it doesn’t, then fails completely', register: 'plain', near: ['fragile', 'precarious'], origin: "Old English *breotan*, \"to break\".", examples: ["The integration is brittle — it works until anything changes upstream.","A brittle consensus that one objection would collapse."] },
  { word: 'murky', meaning: 'unclear in a way that feels deliberate', register: 'plain', near: ['opaque', 'vague', 'muddy'], origin: "Middle English *mirke*, from Old Norse *myrkr*, \"darkness\".", examples: ["The ownership here is murky and nobody wants to say so.","Murky data is worse than no data; it looks like an answer."] },
  { word: 'stark', meaning: 'severe and impossible to soften', register: 'plain', near: ['bleak', 'blunt', 'harsh'], origin: "Old English *stearc*, \"rigid, severe\".", examples: ["The contrast with last quarter is stark.","A stark choice: cut the scope or move the date."] },
  { word: 'tangible', meaning: 'real enough to point at', register: 'plain', near: ['concrete', 'material'], origin: "Latin *tangere*, \"to touch\" — the root of **contact** and **tactile**.", examples: ["I need something tangible before the review, not a direction.","The first tangible win was a week of saved support time."] },
  { word: 'terse', meaning: 'so brief it reads as curt', register: 'plain', near: ['curt', 'clipped', 'laconic'], origin: "Latin *tersus*, \"wiped clean, polished\". It was once a compliment about style, not a complaint about length.", examples: ["His reply was terse enough that I assumed I had annoyed him.","Terse is fine in a standup, less so in a decision doc."] },
  { word: 'thorny', meaning: 'difficult in a way that resists a clean answer', register: 'plain', near: ['knotty', 'vexed', 'intractable'], examples: ["Pricing is the thorny part; the rest is execution.","A thorny question with no answer that pleases everyone."] },
  { word: 'viable', meaning: 'capable of actually working', register: 'plain', near: ['feasible', 'workable', 'tenable'], origin: "French, from *vie*, \"life\" — literally \"able to live\".", examples: ["Is this viable with the team we actually have?","Two viable options and one that only looks viable."] },
  { word: 'arbitrary', meaning: 'chosen for no reason you could defend', register: 'plain', near: ['random', 'capricious'], origin: "Latin *arbiter*, \"a judge\" — originally \"decided by one's own judgement\", before it soured into \"for no good reason\".", examples: ["The cutoff is arbitrary, which is why nobody defends it.","An arbitrary deadline creates arbitrary tradeoffs."] },
  { word: 'incremental', meaning: 'improving in small steps rather than leaps', register: 'plain', near: ['gradual', 'stepwise'], origin: "Latin *incrementum*, from *increscere*, \"to grow\".", examples: ["It's incremental, but incremental compounds.","Three incremental releases beat one that slips twice."] },
  { word: 'redundant', meaning: 'already covered, so adding nothing', register: 'plain', near: ['superfluous', 'duplicative'], origin: "Latin *redundare*, \"to overflow\" — from *unda*, a wave.", examples: ["That slide is redundant; the one before makes the point.","Two tools doing the same job is redundant, not resilient."] },
  { word: 'premature', meaning: 'right idea, acted on too early', register: 'plain', near: ['hasty', 'early'], origin: "Latin *praematurus*, \"ripe too early\".", examples: ["Scaling now is premature — we have not seen retention yet.","A premature announcement costs more than a late one."] },
  { word: 'marginal', meaning: 'real but too small to matter', register: 'plain', near: ['negligible', 'slight'], origin: "Latin *margo*, \"edge\" — notes written in the margin.", examples: ["The gain is marginal and the risk is not.","Marginal improvements, presented as a breakthrough."] },
  { word: 'contingent', meaning: 'only true if something else holds', register: 'plain', near: ['conditional', 'dependent'], origin: "Latin *contingere*, \"to touch, to befall\".", examples: ["The whole plan is contingent on one hire.","Contingent on legal signing off, which they have not."] },
  { word: 'deliberate', meaning: 'done on purpose, not by accident', register: 'plain', near: ['intentional', 'considered'], origin: "Latin *deliberare*, \"to weigh\" — from *libra*, a pair of scales. The same scales as the zodiac sign.", examples: ["That omission was deliberate, not an oversight.","Be deliberate about what you leave out."] },
  { word: 'rigorous', meaning: 'thorough enough to survive scrutiny', register: 'plain', near: ['exacting', 'stringent'], origin: "Latin *rigor*, \"stiffness\".", examples: ["The analysis is rigorous; the conclusion is still arguable.","Rigorous enough to survive a hostile read."] },
  { word: 'sweeping', meaning: 'broad to the point of ignoring exceptions', register: 'plain', near: ['broad', 'blanket'], examples: ["A sweeping claim with one example behind it.","Sweeping changes, two weeks before launch."] },
  { word: 'entrenched', meaning: 'so established it resists being changed', register: 'plain', near: ['embedded', 'ingrained'], origin: "French *trancher*, \"to cut\" — a trench. Dug in, and hard to shift.", examples: ["The behaviour is entrenched; a nudge will not move it.","Entrenched positions on both sides and no new information."] },
  { word: 'superficial', meaning: 'only touching the surface of the problem', register: 'plain', near: ['shallow', 'cursory'], origin: "Latin *super* + *facies* — \"on the surface\".", examples: ["A superficial fix that will fail the same way next quarter.","The similarity is superficial; the mechanics are different."] },
  { word: 'volatile', meaning: 'liable to swing sharply without warning', register: 'plain', near: ['unstable', 'erratic'], origin: "Latin *volare*, \"to fly\" — first used of birds, then of vapours that fly off.", examples: ["The metric is too volatile to steer by week to week.","A volatile market, and a roadmap written for a calm one."] },
  { word: 'coherent', meaning: 'the parts hold together and point the same way', register: 'plain', near: ['consistent', 'unified'], origin: "Latin *cohaerere*, \"to stick together\".", examples: ["Each piece is fine; the strategy is not coherent.","Make it coherent before you make it complete."] },

  // ─── stretch: a visible reach, still safe in a review ────────────────────
  { word: 'cogent', meaning: 'argued so clearly it is hard to disagree with', register: 'stretch', near: ['compelling', 'persuasive', 'lucid'], origin: "Latin *cogere*, \"to drive together, to compel\" — an argument that compels.", examples: ["The most cogent case for waiting came from engineering.","Cogent, brief, and it changed the decision."] },
  { word: 'salient', meaning: 'the part that actually matters among many', register: 'stretch', near: ['pertinent', 'key', 'germane'], origin: "Latin *salire*, \"to leap\" — the detail that leaps out.", examples: ["The salient point is that nobody asked for this.","Three pages, one salient fact."] },
  { word: 'tacit', meaning: 'understood by everyone but never said out loud', register: 'stretch', near: ['implicit', 'unspoken'], origin: "Latin *tacitus*, \"silent\" — the root of **taciturn**.", examples: ["There was tacit agreement that the date would move.","A tacit rule nobody wrote down and everybody follows."] },
  { word: 'nascent', meaning: 'just beginning, not yet formed', register: 'stretch', near: ['emerging', 'embryonic', 'fledgling'], origin: "Latin *nasci*, \"to be born\".", examples: ["A nascent market, which is a polite way of saying small.","The practice is nascent — give it two quarters."] },
  { word: 'tenuous', meaning: 'holding, but only barely', register: 'stretch', near: ['flimsy', 'slight', 'precarious'], origin: "Latin *tenuis*, \"thin\" — the same root as **attenuate**.", examples: ["The link between the change and the lift is tenuous.","A tenuous grip on a deadline nobody believes."] },
  { word: 'opaque', meaning: 'impossible to see into or understand from outside', register: 'stretch', near: ['impenetrable', 'murky'], origin: "Latin *opacus*, \"shaded, dark\".", examples: ["The pricing page is opaque, which is costing us trust.","An opaque process people route around rather than fix."] },
  { word: 'germane', meaning: 'genuinely relevant to the matter at hand', register: 'stretch', near: ['pertinent', 'relevant', 'apposite'], origin: "A variant of *german*, \"closely related\" — as in *cousin-german* — from Latin *germanus*, \"of the same parents\".", examples: ["Interesting, but not germane to the decision in front of us.","Keep it germane; we have twenty minutes."] },
  { word: 'incisive', meaning: 'cutting straight to the heart of it', register: 'stretch', near: ['penetrating', 'trenchant', 'sharp'], origin: "Latin *incidere*, \"to cut into\".", examples: ["One incisive question took the meeting somewhere useful.","Incisive feedback, delivered badly."] },
  { word: 'circumspect', meaning: 'careful because you have considered what could go wrong', register: 'stretch', near: ['wary', 'guarded', 'prudent'], origin: "Latin *circumspicere*, \"to look around\" — checking your surroundings before moving.", examples: ["Be circumspect about what you promise the client.","A circumspect answer, which told me the answer was no."] },
  { word: 'intractable', meaning: 'resistant to every solution tried so far', register: 'stretch', near: ['stubborn', 'obdurate'], origin: "Latin *in-* + *tractare*, \"to handle\" — something that cannot be handled.", examples: ["It looked intractable until we narrowed the scope.","An intractable problem, or an under-specified one."] },
  { word: 'orthogonal', meaning: 'unrelated to the thing being discussed', register: 'stretch', near: ['tangential', 'unrelated'], origin: "Greek *orthos* (right) + *gonia* (angle) — at right angles, so not interfering.", examples: ["That's orthogonal to what we're deciding today.","Two orthogonal concerns being argued as one."] },
  { word: 'untenable', meaning: 'a position you cannot hold under pressure', register: 'stretch', near: ['indefensible', 'unsustainable'], origin: "French *tenir*, \"to hold\" — a position you cannot hold.", examples: ["The position became untenable once the data came back.","An untenable promise made to keep a meeting short."] },
  { word: 'specious', meaning: 'looks convincing and is wrong', register: 'stretch', near: ['plausible', 'spurious', 'fallacious'], origin: "Latin *speciosus*, \"beautiful, plausible\" — from *species*, \"appearance\". It looked good first and only later meant deceptively so.", examples: ["A specious argument that survives because it is well presented.","Specious reasoning is the dangerous kind — it passes review."] },
  { word: 'pernicious', meaning: 'harmful in a quiet, gradual way', register: 'stretch', near: ['insidious', 'corrosive'], origin: "Latin *perniciosus*, from *nex*, \"death\" — harm that kills slowly.", examples: ["The pernicious part is that it degrades quietly.","A pernicious incentive nobody designed on purpose."] },
  { word: 'anodyne', meaning: 'so inoffensive it says nothing at all', register: 'stretch', near: ['bland', 'innocuous', 'vanilla'], origin: "Greek *anodynos*, \"without pain\" — originally a painkiller, now a word for something painlessly dull.", examples: ["An anodyne update that said nothing and upset no one.","The feedback was anodyne, which is its own verdict."] },
  { word: 'laconic', meaning: 'using remarkably few words', register: 'stretch', near: ['terse', 'spare', 'taciturn'], origin: "From *Lakonikos*, \"of Laconia\" — the region around Sparta, whose people were famous for saying as little as possible.", examples: ["His laconic \"fine\" ended the thread.","Laconic in writing, voluble in person."] },
  { word: 'prescient', meaning: 'right about something before there was evidence', register: 'stretch', near: ['foresighted', 'prophetic'], origin: "Latin *praescire*, \"to know beforehand\".", examples: ["That memo looks prescient now; it looked alarmist then.","Prescient, or lucky — hard to tell from the outside."] },
  { word: 'equivocal', meaning: 'worded so it could mean either thing', register: 'stretch', near: ['ambiguous', 'evasive'], origin: "Latin *aequus* (equal) + *vocare* (to call) — calling two ways at once.", examples: ["The results were equivocal, so we ran it again.","An equivocal answer when the question needed a yes."] },
  { word: 'perfunctory', meaning: 'done only to be seen doing it', register: 'stretch', near: ['cursory', 'token', 'going through the motions'], origin: "Latin *perfungi*, \"to get through with\" — done merely to be got through.", examples: ["A perfunctory review that caught nothing.","Perfunctory praise, then the real feedback."] },
  { word: 'attenuate', meaning: 'to weaken something gradually', register: 'stretch', near: ['dilute', 'blunt', 'diminish'], origin: "Latin *attenuare*, from *tenuis*, \"thin\" — the same root as **tenuous**.", examples: ["A phased rollout attenuates the risk without removing it.","The effect attenuates after the first week."] },
  { word: 'conflate', meaning: 'to treat two different things as if they were one', register: 'stretch', near: ['merge', 'muddle', 'confuse'], origin: "Latin *conflare*, \"to blow together\" — originally of metals melted into one.", examples: ["You're conflating adoption with retention.","Conflating the two made the chart meaningless."] },
  { word: 'predicated', meaning: 'resting entirely on one assumption', register: 'stretch', near: ['founded', 'contingent'], origin: "Latin *praedicare*, \"to proclaim, to assert\".", examples: ["The forecast is predicated on a hire we have not made.","Everything here is predicated on one assumption."] },
  { word: 'commensurate', meaning: 'proportionate to the thing it answers', register: 'stretch', near: ['proportionate', 'corresponding'], origin: "Latin *com-* + *mensura*, \"measure\" — measured against each other.", examples: ["The effort is not commensurate with the return.","Give it attention commensurate with the risk."] },
  { word: 'ostensible', meaning: 'the stated reason, probably not the real one', register: 'stretch', near: ['apparent', 'purported', 'nominal'], origin: "Latin *ostendere*, \"to show\" — what is shown, as opposed to what is the case.", examples: ["The ostensible reason was cost; the real one was politics.","An ostensible pilot that everyone treats as the decision."] },
  { word: 'inexorable', meaning: 'coming whatever anyone does about it', register: 'stretch', near: ['relentless', 'inevitable'], origin: "Latin *in-* + *exorare*, \"to prevail upon by pleading\" — that which cannot be begged out of.", examples: ["The shift to mobile was inexorable and we were late to it.","An inexorable slide that each quarter looked survivable."] },
  { word: 'reductive', meaning: 'simplified to the point of losing the truth', register: 'stretch', near: ['simplistic', 'crude'], origin: "Latin *reducere*, \"to lead back\".", examples: ["That's reductive — it ignores the segment that actually pays.","A reductive framing that makes the choice look easy."] },
  { word: 'nebulous', meaning: 'too vague to get hold of', register: 'stretch', near: ['hazy', 'amorphous', 'woolly'], origin: "Latin *nebula*, \"mist, cloud\" — the same cloud that gives us **nuance**.", examples: ["The goal is nebulous, so the work is unfocused.","Nebulous ownership is how things quietly fail."] },
  { word: 'adjacent', meaning: 'next to the problem rather than in it', register: 'stretch', near: ['neighbouring', 'tangential'], origin: "Latin *adjacere*, \"to lie near\".", examples: ["That's adjacent to the problem, not the problem.","An adjacent market we keep almost entering."] },
  { word: 'durable', meaning: 'holds up over time, not just today', register: 'stretch', near: ['lasting', 'resilient', 'enduring'], origin: "Latin *durare*, \"to last, to harden\".", examples: ["A durable advantage, not a quarter of good luck.","Make the fix durable or we will be back here."] },
  { word: 'fungible', meaning: 'interchangeable with any other of its kind', register: 'stretch', near: ['interchangeable', 'substitutable'], origin: "Latin *fungi vice*, \"to serve in place of\" — interchangeable by function.", examples: ["Engineers are not fungible, whatever the plan assumes.","Fungible budget, non-fungible attention."] },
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

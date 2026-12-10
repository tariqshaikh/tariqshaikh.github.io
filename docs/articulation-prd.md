# PRD — Acumen

**Status:** draft v0.2, from the discovery session of 2026-12-10
**Owner:** Tariq Shaikh

## 0. The name

**Acumen** — from Latin *acuere*, "to sharpen", from *acus*, **a needle**.
Precision as the root idea, which is the whole product.

Chosen over roughly forty candidates. What the search ruled out and why is
worth keeping, because it maps the territory:

- **Taken outright:** Lexicon (4+ apps), Etym (an etymology app already),
  Cadence (3+, one of them doing filler-word detection in five minutes a day
  — the closest thing to a direct competitor found), Lexis (Reed Elsevier
  trademark *and* vocabulary apps), Loqui (4 apps, one of them language
  learning by speaking), Lemma (dictionary aggregator).
- **Rejected on meaning:** *Cognition* named the faculty that already works —
  the owner's ideas are fine, the crossing is the problem. *Colloquy* means a
  conversation between people; this is solo practice. *Parse* and *Parser*
  describe taking a sentence apart, which is half the product, and are owned
  by programming in every search result.

**Clearance:** no vocabulary, speaking or education app named Acumen found.
Existing ACUMEN trademarks are all in unrelated classes — banking software,
healthcare SaaS, engines, workforce analytics. Fine for a personal app and
portfolio piece; a commercial software release would need a real trademark
review first.

### The games

Four one-syllable names under Acumen, each the verb of what it trains:

| Game | Was | Trains |
|---|---|---|
| **Reach** | Blank Drill | Retrieval — and *reach* is the owner's own word for the failure, and the name of the primary metric |
| **Hone** | Precision Swap | Register and judgement — shares its sense with *acuere*, to sharpen |
| **Parse** | Say It In Twelve | Composition — parsing is literally taking a sentence apart and rebuilding it |
| **Take** | Clean Take | Delivery — spoken, one take, filler count |

---

## 1. The problem, in the owner's words

> "I struggle tremendously with finding the right words at the right time. My
> vocabulary seems a bit elementary... I have great ideas that break down in
> delivery. I want to build something that helps me close those gaps."

And, unprompted, a live instance of the failure mid-conversation:

> "...all ideas can be pushed into sentences **strongly** — see even here I
> didn't want to say strongly, but I didn't know the right better word."

That sentence is the product brief. The idea was intact; the delivery lost
precision; the loss was noticed in the moment and couldn't be fixed in the
moment. Everything below serves that.

---

## 2. What the problem actually is

Three failures were described as if they were one. They are not, and they need
different training:

| | Failure | What it needs |
|---|---|---|
| **Retrieval** | Knows the word, can't summon it in four seconds | Timed drilling |
| **Breadth** | Doesn't own the word at all | Exposure and repetition |
| **Composition** | Words are fine, the sentence collapses | Structural constraint |

All three were selected. But the contexts selected were **meetings,
high-stakes live moments, and social** — and **writing was not selected**.

**That pattern argues against breadth being the main problem.** If the words
were genuinely absent, writing would hurt too; you'd reach for the same
missing word with a keyboard in front of you. It doesn't. So with time, the
words are found. The bottleneck is *processing under pressure*, not inventory.

**Working hypothesis:** retrieval and composition are the real gaps, breadth
is the smallest, and all three may share one cause — working memory spent on
composing while simultaneously delivering. If that's right, one mechanism
moves all three. This is the central bet of the product and should be the
first thing tested.

---

## 3. Who it's for

**n=1, honestly.** This is built for its owner. That is a feature: it permits
a narrow word pool, an opinionated register, and no onboarding. It is also the
main risk — see §8.

Generalising later is possible but is explicitly **not** a v1 goal.

---

## 4. Design principles

These are the non-obvious decisions. Each exists because the alternative is
how comparable products fail.

**1. Meaning-first, never word-first.**
A dictionary goes word → meaning. The failure here is the reverse: the meaning
is held and the word won't come. Every drill must start from a meaning, a
situation, or a flat sentence — never from a word to be defined.

**2. Register ceiling.**
Owner's constraint: *"great vocabulary words, that are not so big that they
look forced."* Every suggested word must be sayable in a meeting without
anyone noticing it was reached for. Worked example, for "pushed into sentences
strongly":

- `crisply` — plain, modern, nobody blinks. Probably the answer.
- `cogently` — a stretch, precise, still defensible.
- `persuasively` — safe, slightly generic.
- `forcefully` — accurate, reads as aggressive.
- `eloquently` — **the trap.** Correct meaning, sounds like showing off.

Most vocabulary products fail exactly here: they optimise for impressive and
produce people who sound like they swallowed a thesaurus. **The ceiling is a
hard product rule, not a preference.**

**3. Against the clock.**
An unpressured reach is not the failing behaviour, so training it proves
nothing. Timing is the mechanism, not decoration.

**4. Show up, don't streak.**
Owner: *"people are busy, so don't think about super long term. Really showing
up daily, or showing up at all, should help."* Reward presence, not
perfection. No punishing streak that collapses after one missed day — that is
how daily habits are lost rather than kept.

**5. Typed now, spoken designed-for.**
Typing was chosen for convenience, then partly reversed (see Take). The
input layer must be swappable so a drill can take speech later without a
rewrite.

---

## 5. The product

**Four games over one engine.** Variety is a retention requirement — one drill
goes stale in roughly a fortnight — but four games must not mean four
products. They share a word pool, a scoring model, and one progress number.
Each additional game is a new *surface* over working machinery.

| Game | Trains | Input | Scored on |
|---|---|---|---|
| **Reach** | Retrieval | Typed | Time-to-reach, hit rate |
| **Hone** | Register, judgement | Typed | Precision vs the flat original |
| **Parse** | Composition | Typed | Did the meaning survive the cut |
| **Take** | Delivery | **Spoken** | Fillers per minute, pace |

**Reach** — shown a meaning, seconds to produce the word. The most
direct training for the named failure and the easiest to measure honestly.

**Hone** — given a flat sentence, produce the sharper word. Closest
to what actually happens: a flatter substitute goes out and the downgrade is
felt. Trains judgement, not just recall.

**Parse** — a rambling thought, landed in twelve words or fewer.
The only drill aimed at the collapsed sentence.

**Take** — speak for 45 seconds on a prompt; get filler count, pace, and
a tightened version of what you said. Added at the owner's request: *"I'd like
to hear my words and stop saying 'like' or unnecessary things."* The only
drill touching delivery rather than word choice.

### Session shape
Five minutes. One game per day by default, rotating; any game pickable. Short
enough to survive a bad week, which is the actual design constraint.

---

## 6. Measurement

The owner's own success criterion: **"fewer blanks — I stop reaching and
missing."** So the headline number is the one that maps to it.

- **Reach time** — median ms to a correct answer. Primary.
- **Blanks** — skips and timeouts per session. The owner's own metric.
- **Fillers per minute** — Take only.
- **Words owned** — retrieved correctly on three separate days. Accumulating,
  so a bad day subtracts nothing.

Progress is shown as a trend, never a grade.

---

## 7. What this refuses to be

- **Not a dictionary or thesaurus.** Those are word-first; see principle 1.
- **Not word-of-the-day.** Exposure without retrieval pressure is the thing
  that has already failed for everyone.
- **Not an in-the-moment assistant.** Explicitly deferred: *"I really want a
  trainer first."* A crutch covers the gap instead of closing it.
- **Not impressive-sounding.** See the register ceiling.
- **Not multiplayer, social, or shareable** in v1.

---

## 8. Risks

**Value — will it get used? (highest risk, by a distance.)**
"Nothing structured" tried before means no habit to displace, but also no
evidence of sustaining one. Trainers do not fail at the build; they fail in
week three. *Mitigation:* genuinely five minutes, show-up-not-streak, four
games so it does not go stale. *This risk is not resolved by shipping — only
by week four of real use.*

**Usability — the register ceiling is hard.**
An LLM asked for "a better word" will reliably produce *eloquently*.
*Mitigation:* a curated pool with register tags, not free generation. The
model selects from the pool; it does not invent.

**Feasibility — three known unknowns.**
1. *Scoring open answers.* Hone has several defensible answers. Needs
   an LLM judge or curated answer sets; the judge must be checked against
   hand-scored examples before it is trusted.
2. *Speech capture.* Browser speech recognition is free and local — no
   transcription spend — but support is uneven. Chrome-first, typed fallback.
3. *Item generation cost.* Generating drills live would burn the free Gemini
   quota the portfolio already shares. Pre-generate and cache a pool; never
   call a model in the critical path of a timed drill.

**Viability.**
As a portfolio piece it is strong: a learning product with a falsifiable
claim and a real metric. As a personal tool it only has to work for one
person. Neither depends on an audience.

---

## 9. Open decisions

1. **Where it lives** — its own repository, or a route inside the portfolio
   alongside Prism, Homebase, Waves, Orbit and Slop Bowl. Recommendation: a
   route, to reuse auth, persistence, deploy and the shared LLM module.
2. **Launch scope** — all four games, or two plus the engine. Recommendation:
   **Reach and Take first.** They cover the two most distinct
   failures, and Take is the one with no equivalent elsewhere.
3. **Name** — deferred by the owner.

---

## 10. Build plan

**Milestone 0 — the engine.** Word pool with register tags, session runner,
scoring, progress storage. No game yet. Everything else is a surface on this.

**Milestone 1 — Reach.** Timed meaning → word. First real measure of
reach time. The first honest answer to "is the hypothesis in §2 right?"

**Milestone 2 — Take.** Speech capture, filler counting, pace. Highest
novelty and the only delivery-facing drill.

**Milestone 3 — Hone and Parse.** Both are surfaces over
the Milestone 0 engine; neither should need new infrastructure.

**Milestone 4 — the verdict.** After four weeks of real use, check whether
reach time actually fell. If it did not, the §2 hypothesis was wrong and the
product should change rather than be decorated.

/**
 * Shared LLM access for the portfolio apps.
 *
 * Lifted out of PMPrism so there is exactly ONE model ladder. Duplicating it
 * is how gemini-2.5-flash died quietly: it was retired, every call 404'd,
 * llmChat caught the error and fell through to Groq, and the app kept working
 * on the weaker provider for weeks without anyone noticing. One list, one
 * place to fix.
 */
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;


/**
 * Every provider call gets a deadline.
 *
 * Without one, the ladder only advanced on an ERROR — a provider that stayed
 * up but went slow would hang the whole request, because nothing ever threw.
 * Measured 2026-11-30: gemini-3.5-flash was taking 10-18s for a ten-token
 * reply while gemini-3-flash-preview answered the same thing in ~600ms, and
 * PM Prism simply sat there. A degraded provider now fails fast and the next
 * one picks it up.
 */
const CALL_TIMEOUT_MS = 15_000;

async function fetchWithDeadline(url: string, init: RequestInit, label: string): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), CALL_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ac.signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error(`${label} timed out after ${CALL_TIMEOUT_MS / 1000}s`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function groqChat(
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[],
  opts: { maxTokens?: number; jsonMode?: boolean } = {}
): Promise<string> {
  const { maxTokens = 1000, jsonMode = false } = opts;
  const res = await fetchWithDeadline('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: maxTokens,
      // Deliberately not sending response_format: json_object. Groq validates
      // the generation server-side and, on a near-miss, returns "Failed to
      // generate JSON. Please adjust your prompt" with no content at all — so
      // a recoverable response became a hard failure with nothing to salvage,
      // and with Gemini rate-limited there was no other provider left. The
      // system prompt already demands raw JSON and extractJson parses it
      // leniently on our side, which rescues output Groq would have discarded.
      // `jsonMode` is still honoured for Gemini, which handles it reliably.
    }),
  }, 'Groq');
  const json = await res.json();
  if (json.error) {
    if (res.status === 429 || json.error.type === 'rate_limit_exceeded') throw new Error('groq_rate_limit');
    throw new Error(json.error.message || 'Groq error');
  }
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from Groq');
  return text;
}

/**
 * Appended to the system prompt whenever jsonMode is on.
 *
 * Gemini is held to JSON by `responseMimeType`, but Groq has no equivalent we
 * can safely use — `response_format: json_object` makes a near-miss a hard
 * failure with no content (see groqChat). With nothing enforcing shape, Groq
 * answered a vague prompt conversationally ("Sure thing! Please share the
 * problem...") — zero braces, so extractJson threw "No JSON object found".
 * The same prompt also produced `{"error": "Please provide..."}`, which parses
 * fine but has no branches, so the failure surfaced two different ways.
 *
 * Refusing to ask for clarification is the load-bearing half: the trigger is a
 * question the model considers under-specified, not malformed JSON.
 */
const JSON_ONLY_DIRECTIVE =
  '\n\nOutput ONLY the raw JSON object described above. No preamble, no questions back to the user, ' +
  'no code fences. If the input is vague or incomplete, do NOT ask for clarification and do NOT return ' +
  'an error object — make reasonable assumptions, state them inside the JSON, and still return the full object.';

/**
 * How long to give Gemini before also asking Groq.
 *
 * Serial failover was the real cost. On 2026-12-02 both Gemini models were
 * returning 503 — one after 2.5s, the other after 19.8s — while Groq answered
 * the identical payload in 1.5s. Walking the ladder meant ~18s of failing
 * attempts in FRONT of a working provider.
 *
 * So this hedges rather than queues: if Gemini hasn't answered by now, Groq
 * is asked in parallel and whichever succeeds first wins. Short enough that a
 * stalled Gemini costs little, long enough that a healthy one (~2.5s end to
 * end, but first bytes well before) usually wins outright and Groq is never
 * called — so this is not simply doubling every request.
 */
const HEDGE_AFTER_MS = 1800;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Resolves with the first promise to SUCCEED, not the first to settle —
 * Promise.race would hand back Gemini's fast 503 and throw away the Groq
 * call that was about to work.
 */
function firstSuccess<T>(tasks: Promise<T>[]): Promise<T> {
  return new Promise((resolve, reject) => {
    let pending = tasks.length;
    const errors: unknown[] = [];
    for (const t of tasks) {
      t.then(resolve, e => {
        errors.push(e);
        if (--pending === 0) reject(errors[0] ?? new Error('all providers failed'));
      });
    }
  });
}

export async function llmChat(
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[],
  opts: { maxTokens?: number; jsonMode?: boolean; onRateLimit?: (secs: number) => void } = {}
): Promise<string> {
  const prompt = opts.jsonMode ? systemPrompt + JSON_ONLY_DIRECTIVE : systemPrompt;
  const errs: string[] = [];
  let answered = false;

  // Each Gemini model is its own quota bucket, so trying them in sequence is
  // still right — it's making GROQ wait behind them that was wrong.
  const viaGemini = (async () => {
    if (!GEMINI_API_KEY) throw new Error('no Gemini key');
    for (const model of orderedModels()) {
      try {
        const out = await geminiChat(prompt, messages, { ...opts, model });
        answered = true;
        return out;
      } catch (e) {
        const m = e instanceof Error ? e.message : 'unknown';
        errs.push(`${model}: ${m}`);
        console.warn(`[llm] ${model} failed:`, m);
      }
    }
    throw new Error('Gemini ladder exhausted');
  })();

  const viaGroq = (async () => {
    if (!GROQ_API_KEY) throw new Error('no Groq key');
    await sleep(HEDGE_AFTER_MS);
    // Gemini already delivered while we waited — don't spend a request.
    if (answered) throw new Error('not needed');
    if (errs.length) opts.onRateLimit?.(-1);   // tell the UI we're on backup
    const out = await groqChat(prompt, messages, opts);
    answered = true;
    return out;
  })();

  try {
    return await firstSuccess([viaGemini, viaGroq]);
  } catch (e) {
    const base = e instanceof Error ? e.message : 'All providers failed';
    throw new Error(errs.length ? `${base} (Gemini: ${errs.join('; ')})` : base);
  }
}

/**
 * Gemini models to try, in order. Each is its own free-tier quota bucket.
 *
 * Measured against this key on 2026-09-30 with concurrent bursts, reading the
 * QuotaFailure violation the API returns:
 *
 *   gemini-3.6-flash        GenerateRequestsPerDayPerProjectPerModel = 20
 *   gemini-3.5-flash        only the per-minute cap (5) ever fired
 *   gemini-3-flash-preview  only the per-minute cap (5) ever fired
 *
 * Google gives newer point releases a 20-request-per-DAY free cap, so 3.6
 * exhausted itself almost immediately and every analyse fell through to Groq,
 * which has no JSON enforcement — that's what surfaced as "No JSON object
 * found". 3.6 is deliberately not in this list; it is not deprecated, just
 * too small to rely on. Re-probe before adding a newer model: 3.7 and 3.8
 * exist but are newer still, so they likely carry the same 20/day cap.
 */
/**
 * The candidates. Their ORDER at call time comes from measured latency, not
 * from this array — see orderedModels(). This is just the pool.
 *
 * 2026-11-30: gemini-3.5-flash answered a ten-token prompt in 10-18s across
 * three trials while gemini-3-flash-preview did it in ~600ms, so the fast one
 * is listed first as a sensible cold start.
 */
export const GEMINI_MODELS = ['gemini-3-flash-preview', 'gemini-3.5-flash'];

/**
 * Remembered response times, so the ladder reorders itself.
 *
 * Hardcoding an order fixes today's slow provider and silently rots: the
 * numbers above were true on one afternoon, and when they invert the app is
 * slow again until someone notices and re-measures. Recording what actually
 * happens means a provider that degrades gets demoted within a few calls,
 * and promoted again when it recovers, with nobody involved.
 *
 * Exponentially weighted so it tracks recent behaviour rather than averaging
 * a bad hour into irrelevance, and only successes are recorded — a failed
 * call says nothing useful about speed.
 */
const LATENCY_KEY = 'llm_latency_v1';
/** Unknown models are assumed decent, so a newly added one gets a fair trial
 *  instead of being parked behind whatever is already measured. */
const ASSUMED_MS = 1500;

function readLatency(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(LATENCY_KEY) || '{}'); } catch { return {}; }
}

function recordLatency(model: string, ms: number): void {
  try {
    const all = readLatency();
    const prev = all[model];
    all[model] = prev ? Math.round(prev * 0.7 + ms * 0.3) : ms;
    localStorage.setItem(LATENCY_KEY, JSON.stringify(all));
  } catch { /* private mode or quota — ordering just falls back to the array */ }
}

export function orderedModels(): string[] {
  const all = readLatency();
  return [...GEMINI_MODELS].sort((a, b) => (all[a] ?? ASSUMED_MS) - (all[b] ?? ASSUMED_MS));
}

/** Exposed so a diagnostic can show what the app currently believes. */
export const latencySnapshot = (): Record<string, number> => readLatency();

async function geminiChat(
  systemPrompt: string,
  messages: { role: 'user' | 'assistant'; content: string }[],
  opts: { maxTokens?: number; jsonMode?: boolean; onRateLimit?: (secs: number) => void; model?: string } = {}
): Promise<string> {
  const { maxTokens = 1000, jsonMode = false, model = GEMINI_MODELS[0] } = opts;
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const startedAt = Date.now();
  // A timeout is the strongest evidence a model is slow, but it throws — so
  // without this it would never be recorded, keep its old optimistic score,
  // and be tried first again next time at a full 15s cost. Charge it the
  // deadline so it demotes itself.
  const res = await fetchWithDeadline(
    // gemini-2.5-flash was retired ("no longer available to new users") and
    // returned 404, so every call silently fell through to the Groq fallback,
    // which has a much tighter rate limit. Model now comes from GEMINI_MODELS.
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          maxOutputTokens: maxTokens,
          // gemini-3.x flash models think by default, and the thinking is billed
          // against maxOutputTokens. Measured on an elaboration request: 1,204
          // tokens went to hidden reasoning and only 693 reached the user, which
          // hit MAX_TOKENS while burning ~3x the quota. Disabling it returned
          // finishReason STOP, 657 total tokens, and roughly double the delivered
          // text in 6s instead of 15s. Set a positive budget here to re-enable.
          thinkingConfig: { thinkingBudget: 0 },
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    },
    model
  ).catch(e => {
    if (e instanceof Error && e.message.includes('timed out')) recordLatency(model, CALL_TIMEOUT_MS);
    throw e;
  });
  const json = await res.json();
  if (json.error) {
    const msg: string = json.error.message || 'API error';
    // Fail fast on a 429 so llmChat can move to the next model, which has its
    // own quota bucket and usually answers immediately. This used to sleep up
    // to 20s and retry the same model — pointless when the daily cap is what
    // was hit, and it showed the user a "retrying in 20s" spinner before
    // failing anyway. (Earlier still it recursed with no cap at all, so a
    // sustained 429 spun forever and the fallback was never reached.)
    if (json.error.code === 429) {
      const quota = json.error.details
        ?.flatMap((d: { violations?: { quotaId?: string; quotaValue?: string }[] }) => d.violations ?? [])
        ?.map((v: { quotaId?: string; quotaValue?: string }) => `${v.quotaId}=${v.quotaValue}`)
        .join(',');
      throw new Error(quota ? `rate limited (${quota})` : 'rate limited');
    }
    throw new Error(msg);
  }
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error(`Empty response (finishReason: ${json.candidates?.[0]?.finishReason ?? 'unknown'})`);
  // Only successes are recorded — a 429 or an empty body says nothing about
  // how fast this model is when it's working.
  recordLatency(model, Date.now() - startedAt);
  return text;
}

/**
 * Pull a JSON object out of a model response.
 *
 * Models wrap JSON in code fences, prefix it with "Here's the analysis:", or
 * add a trailing note. Relying on a provider's strict JSON mode turned those
 * near-misses into hard failures with no content returned at all, so we parse
 * defensively instead: strip fences, then fall back to the outermost braces.
 */
export function extractJson(raw: string): unknown {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first === -1 || last <= first) throw new Error('No JSON object found in response');
    // Throws on its own if the slice still isn't valid — callers handle it.
    return JSON.parse(cleaned.slice(first, last + 1));
  }
}

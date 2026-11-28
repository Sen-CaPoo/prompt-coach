import { riskyWords } from './guard'
import { isBareContinuation } from './lint'
import { fold } from './text'
import type { CheckId, Review, Row, SkipReason } from './types'

/**
 * What decides whether the person hears from the coach at all.
 *
 * Before a review: some prompts are not worth a model call. A go-ahead, an
 * answer to the assistant's own question, a plain question: the agent has
 * all it needs, or will ask. A prompt that brings up an action hard to take
 * back is reviewed whatever its shape.
 *
 * After a review: only an issue worth the person's time shows a card or
 * changes the prompt. A failed goal, reference, context or scope check (each
 * defined in the rules as "the agent would go confidently wrong"), or a
 * finding the rules mark high-confidence. A missing test, a medium finding
 * or effort advice is kept for `/prompt-coach last`, and nothing is said.
 */

/** The checks whose failure is worth a card. `done` is not: the agent checks its own work. */
const IMPORTANT_CHECKS: readonly CheckId[] = ['goal', 'reference', 'context', 'scope']

/**
 * The checks only a reviewer that sees the session can judge: what looks
 * missing from a digest may be settled in the instruction files, the memory
 * or the part of the conversation the digest left out.
 */
const CONTEXT_CHECKS: readonly CheckId[] = ['goal', 'reference', 'context', 'scope']

/** An answer to the assistant is short: a longer prompt is taken to start something new. */
const ANSWER_MAX_CHARS = 300
const ANSWER_MAX_LINES = 3
/**
 * The assistant asked something when its last line ends on a question mark:
 * 「要我接著改 README 嗎？」. A `?` inside a URL or `a?.b` does not end a line.
 */
const ASKS = /[?？][\s)）」』"'*_`]*$/
/**
 * Words that point back at something: 「那個設定檔」, "that file". A prompt
 * after the assistant's question that has them may be a new task leaning on
 * an unclear reference (seen in a live run), so it is reviewed.
 */
const POINTING = /那個|這個|那些|這些|那邊|這邊|上面|上述|剛剛|剛才|前面|之前|\b(that|this|those|these|the above|earlier|previous)\b/i

/**
 * Wording that points at what the assistant proposed: 「照你的計畫」, "go
 * ahead", "sounds good". Within a short prompt it makes the prompt a go-ahead.
 */
const GO_AHEAD = /照你|照這|按你|依你|就這樣|開始吧|做吧|動手吧|就照|就用|\b(go ahead|sounds good|lgtm|as (you )?proposed|your plan)\b/i
const GO_AHEAD_MAX_CHARS = 40
/** Where a prompt made of go-ahead phrases splits into them: 「好，繼續」, "ok, do it". */
const GO_AHEAD_SPLIT = /[,，、.。!！~～;；]+/

const QUESTION_MAX_CHARS = 200
const QUESTION_END = /([?？]|嗎|呢)[\s)）」』"'.。]*$/
/**
 * Wording that makes a question a request to act: 「可以幫我修好嗎？」,
 * 「能不能把 timeout 改成 30？」, "Can you fix it?". A question about the work
 * ("why does the list need a key?") has none of it, whatever verbs it names.
 * Broad on purpose: a false match only costs a review.
 */
const REQUEST_WORDS =
  /幫我|幫忙|幫我們|請你|請幫|麻煩|能不能|能否|可不可以|可以幫|要不要|你可以|你能|順便|把|好嗎|好不好|行嗎|可以嗎|\b(can you|could you|would you|will you|can we|could we|please|pls|let's|lets)\b/i

/** Whether a prompt brings up an action that is hard to take back: such a prompt is always reviewed, however short. */
export function isRisky(text: string): boolean {
  return riskyWords(text).length > 0
}

/** Whether the assistant's last message ends by asking the person something: its last line ends on a question mark. */
function endsWithQuestion(rows: readonly Row[]): boolean {
  const lastRow = rows[rows.length - 1]
  if (lastRow === undefined || lastRow.role !== 'assistant') {
    return false
  }
  const lines = lastRow.text.trim().split('\n')

  return ASKS.test(lines[lines.length - 1] ?? '')
}

/**
 * Whether a prompt is only a go-ahead: go-ahead words and nothing else
 * (「好，繼續」), or a short line that points at what the assistant proposed
 * (「好，照你的計畫做吧」). A task after the word, as in 「好，把 README 改成
 * pnpm」 or "continue refactoring auth", is not one.
 */
function isGoAhead(text: string): boolean {
  if (isBareContinuation(text)) {
    return true
  }
  const flat = fold(text)
  // Each phrase is a go-ahead as a whole ("do it") or word by word ("ok go").
  const isGoAheadPhrase = (phrase: string) => isBareContinuation(phrase) || phrase.split(' ').every(isBareContinuation)
  const phrases = flat
    .split(GO_AHEAD_SPLIT)
    .map(phrase => phrase.trim())
    .filter(phrase => phrase !== '')
  if (phrases.length > 0 && phrases.every(isGoAheadPhrase)) {
    return true
  }

  return flat.length <= GO_AHEAD_MAX_CHARS && GO_AHEAD.test(flat)
}

/**
 * Why a prompt needs no model review, or undefined when it does. `rows` is
 * the conversation before the prompt. `isGoAheadReviewed`: the model's
 * rules have something to say about a bare go-ahead (Fable 5.2).
 */
export function localSkip(text: string, rows: readonly Row[], isGoAheadReviewed: boolean): SkipReason | undefined {
  const trimmed = text.trim()
  // An action hard to take back is looked at however the prompt is worded:
  // 「好，把舊資料表都刪掉」 is a go-ahead in form only.
  if (isRisky(trimmed)) {
    return undefined
  }
  if (isGoAhead(trimmed)) {
    return isGoAheadReviewed && isBareContinuation(trimmed) ? undefined : 'go-ahead'
  }
  if (
    trimmed.length <= ANSWER_MAX_CHARS &&
    trimmed.split('\n').length <= ANSWER_MAX_LINES &&
    !POINTING.test(trimmed) &&
    endsWithQuestion(rows)
  ) {
    return 'answer'
  }
  const flat = fold(trimmed)
  if (flat.length <= QUESTION_MAX_CHARS && trimmed.split('\n').length <= 2 && QUESTION_END.test(flat) && !REQUEST_WORDS.test(flat)) {
    return 'question'
  }

  return undefined
}

/**
 * A review from a reviewer that read a digest instead of the session: the
 * checks it cannot judge are set aside, and so are the notes that would
 * rest on them. Only `verify` notes, which quote the conversation, remain,
 * and only a high-confidence finding about the wording can be worth a word.
 */
export function contextBlind(review: Review): Review {
  const checks = { ...review.checks }
  for (const id of CONTEXT_CHECKS) {
    checks[id] = { status: 'na', note: '' }
  }

  return { ...review, checks, additions: review.additions.filter(addition => addition.kind === 'verify') }
}

/** What in a review is worth the person's attention: `check:<id>` and `finding:<id>`, in that order. */
export function importantIssues(review: Review): string[] {
  const issues: string[] = []
  for (const id of IMPORTANT_CHECKS) {
    if (review.checks[id].status === 'fail') {
      issues.push(`check:${id}`)
    }
  }
  for (const finding of review.findings) {
    const key = `finding:${finding.id}`
    if (finding.confidence === 'high' && !issues.includes(key)) {
      issues.push(key)
    }
  }

  return issues
}

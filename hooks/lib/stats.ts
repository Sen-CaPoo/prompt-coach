import type { Outcome, SkipReason } from './types'

/**
 * Counts of what the coach did, so whether it helps can be read instead of
 * guessed: how many prompts it let through unreviewed and why, how often it
 * spoke up, and what the person chose when it did, by kind of issue.
 *
 * Only counts are kept, never a prompt's words. Each session keeps its own
 * entry in the plugin's store (two sessions at once would otherwise lose
 * each other's counts: the store has no atomic update); `/prompt-coach
 * stats` adds them up.
 */
export type Stats = {
  /** Shape of the entry: a different number is started over. */
  v: 1
  /** When the entry was started and last written (ms). */
  since: number
  at: number
  /** By SkipReason. */
  skipped: Record<string, number>
  reviewed: number
  /** Reviews that failed or could not be read: sent as typed. */
  failed: number
  /** Reviewed with nothing worth saying: sent as typed, nothing shown. */
  silent: number
  /** Cards shown, and what the person did with them. */
  cards: number
  decisions: Record<string, number>
  /** Auto mode: notes attached, prompts rewritten, issues found with nothing to apply. */
  auto: Record<string, number>
  /** Per issue (`check:reference`, `finding:show_reasoning`): times found, and times the person took the suggestion from a card. */
  issues: Record<string, { seen: number; taken: number }>
  /** Time spent reviewing, summed, and the number of reviews it covers. */
  reviewMs: number
}

export const STATS_PREFIX = 'stats:'
/** A session's entry not written for this long is dropped when the stats are next read. */
export const STATS_KEEP_MS = 90 * 24 * 60 * 60 * 1000

export function emptyStats(now: number): Stats {
  return { v: 1, since: now, at: now, skipped: {}, reviewed: 0, failed: 0, silent: 0, cards: 0, decisions: {}, auto: {}, issues: {}, reviewMs: 0 }
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function counts(value: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    for (const [key, n] of Object.entries(value)) {
      if (count(n) > 0) {
        out[key] = count(n)
      }
    }
  }

  return out
}

/** A stored entry as Stats, or undefined when it is not one this version wrote. */
export function readStats(value: unknown): Stats | undefined {
  if (typeof value !== 'object' || value === null || (value as { v?: unknown }).v !== 1) {
    return undefined
  }
  const raw = value as Record<string, unknown>
  const issues: Stats['issues'] = {}
  if (typeof raw.issues === 'object' && raw.issues !== null) {
    for (const [key, entry] of Object.entries(raw.issues)) {
      const e = (entry ?? {}) as { seen?: unknown; taken?: unknown }
      issues[key] = { seen: count(e.seen), taken: count(e.taken) }
    }
  }

  return {
    v: 1,
    since: count(raw.since),
    at: count(raw.at),
    skipped: counts(raw.skipped),
    reviewed: count(raw.reviewed),
    failed: count(raw.failed),
    silent: count(raw.silent),
    cards: count(raw.cards),
    decisions: counts(raw.decisions),
    auto: counts(raw.auto),
    issues,
    reviewMs: count(raw.reviewMs),
  }
}

function bump(record: Record<string, number>, key: string, by = 1): void {
  record[key] = (record[key] ?? 0) + by
}

export function addSkip(stats: Stats, reason: SkipReason, now: number): Stats {
  const next = readStats(stats) ?? emptyStats(now)
  bump(next.skipped, reason)
  next.at = now

  return next
}

export function addFailure(stats: Stats, elapsedMs: number, now: number): Stats {
  const next = readStats(stats) ?? emptyStats(now)
  next.reviewed += 1
  next.failed += 1
  next.reviewMs += elapsedMs
  next.at = now

  return next
}

/** Coach-mode choices that took the suggestion. */
const TAKEN = new Set(['applied', 'edit'])
const DECISIONS = new Set(['applied', 'edit', 'original', 'auto-sent', 'cancelled'])

/**
 * One reviewed prompt, once its fate is known. `isCard`: a card was shown
 * (coach mode); otherwise `outcome.action` is what auto mode or the silent
 * pass did.
 */
export function addOutcome(stats: Stats, outcome: Outcome, isCard: boolean, now: number): Stats {
  const next = readStats(stats) ?? emptyStats(now)
  next.reviewed += 1
  next.reviewMs += outcome.elapsedMs
  next.at = now
  for (const issue of outcome.issues) {
    const entry = next.issues[issue] ?? { seen: 0, taken: 0 }
    entry.seen += 1
    if (isCard && TAKEN.has(outcome.action)) {
      entry.taken += 1
    }
    next.issues[issue] = entry
  }
  if (isCard) {
    next.cards += 1
    bump(next.decisions, DECISIONS.has(outcome.action) ? outcome.action : 'cancelled')
  } else if (outcome.action === 'appended' || outcome.action === 'rewrote') {
    bump(next.auto, outcome.action)
  } else if (outcome.issues.length > 0) {
    // Auto mode found something but had nothing it may apply on its own.
    bump(next.auto, 'flagged')
  } else {
    next.silent += 1
  }

  return next
}

/** All sessions' entries added up. */
export function sumStats(entries: readonly Stats[], now: number): Stats {
  const total = emptyStats(entries.length === 0 ? now : Math.min(...entries.map(entry => entry.since)))
  for (const entry of entries) {
    for (const [key, n] of Object.entries(entry.skipped)) {
      bump(total.skipped, key, n)
    }
    total.reviewed += entry.reviewed
    total.failed += entry.failed
    total.silent += entry.silent
    total.cards += entry.cards
    for (const [key, n] of Object.entries(entry.decisions)) {
      bump(total.decisions, key, n)
    }
    for (const [key, n] of Object.entries(entry.auto)) {
      bump(total.auto, key, n)
    }
    for (const [key, issue] of Object.entries(entry.issues)) {
      const sum = total.issues[key] ?? { seen: 0, taken: 0 }
      sum.seen += issue.seen
      sum.taken += issue.taken
      total.issues[key] = sum
    }
    total.reviewMs += entry.reviewMs
    total.at = Math.max(total.at, entry.at)
  }

  return total
}

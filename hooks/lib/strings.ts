import type { Stats } from './stats'
import type { AdditionKind, CheckId, Language, SkipReason } from './types'

/**
 * Every word the person reads, in each interface language.
 *
 * Claude Code heads a plugin's transcript rows, toasts and command output
 * with the plugin's name, and a pane with the title it is opened with, so
 * those strings do not repeat it. The card in the band, the dialog question
 * and a drop notice are shown bare, so they name the coach.
 *
 * What the card says is for anyone who writes prompts: plain words, no review
 * terms. `/prompt-coach last` keeps the review's own terms for those who want them.
 *
 * The names and descriptions of the settings are not here: each build's
 * marketplace entry carries them in its own language.
 */
export type Strings = {
  name: string
  commandDescription: string
  commandHint: string
  reviewing: string
  checks: Record<CheckId, string>
  additions: Record<AdditionKind, string>
  /** A label and its text, with the colon of the language. */
  labelled: (label: string, text: string) => string
  tipsLabel: string
  /** Said for a failed check whose note came back empty. */
  checkHints: Record<CheckId, string>
  tipFinding: (evidence: string, why: string, suggestion: string) => string
  tipsMore: (count: number) => string
  findingsLabel: string
  promptLabel: string
  keptRest: string
  effortLower: string
  effortRaise: string
  applyPrompt: string
  sendOriginal: string
  editInBox: string
  cancel: string
  escHint: string
  autoSendIn: (seconds: number) => string
  autoSent: (seconds: number) => string
  askQuestion: (count: number) => string
  reviewFailed: (reason: string) => string
  appended: (count: number) => string
  rewrote: string
  originalWas: (text: string) => string
  rewriteRefused: (reason: string) => string
  hintsLeft: (count: number) => string
  /** Auto mode found something worth a word, and had nothing it may apply on its own. */
  flagged: (count: number) => string
  dropCancelled: string
  dropEdit: string
  dropBusy: string
  refusal: Record<string, string>
  modeNames: Record<'coach' | 'auto' | 'off', string>
  styleNames: Record<'append' | 'rewrite', string>
  status: (lines: { mode: string; style: string; engine: string; model: string; effort: string; profile: string }) => string
  switched: (mode: 'coach' | 'auto' | 'off', modeName: string, styleName: string) => string
  unknownWord: (word: string) => string
  noLast: string
  lastHeader: (score: number, action: string, via: string, ms: number) => string
  actions: Record<string, string>
  unknownModel: string
  /** In `/prompt-coach last`: what was worth saying, or that nothing was. */
  issuesLine: (labels: readonly string[]) => string
  skipReasons: Record<SkipReason, string>
  statsReport: (total: Stats, sessions: number) => string
  noStats: string
  statsReset: (sessions: number) => string
}

/** An issue key (`check:reference`, `finding:show_reasoning`) in words. */
export function issueLabel(s: Strings, key: string): string {
  const [kind, id = ''] = key.split(':')
  if (kind === 'check' && id in s.checks) {
    return s.checks[id as CheckId]
  }

  return `${s.findingsLabel} ${id}`
}

/** `label n` pairs with a count above zero, joined; `none` when there are none. */
function listed(pairs: readonly (readonly [string, number | undefined])[], separator: string, none: string): string {
  const shown = pairs.filter(([, n]) => (n ?? 0) > 0).map(([label, n]) => `${label} ${n}`)

  return shown.length === 0 ? none : shown.join(separator)
}

function sumOf(record: Record<string, number>): number {
  return Object.values(record).reduce((sum, n) => sum + n, 0)
}

function day(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** The issues, most often found first. */
function issueRows(s: Strings, total: Stats): [string, { seen: number; taken: number }][] {
  return Object.entries(total.issues)
    .sort((a, b) => b[1].seen - a[1].seen)
    .map(([key, entry]) => [issueLabel(s, key), entry])
}

/** Text ending as a sentence: the stop is added where the model left none. */
function sentence(text: string, stop: string): string {
  return /[。！？.!?」』）)"'…]$/.test(text) ? text : `${text}${stop}`
}

const zhTW: Strings = {
  name: '提示詞教練',
  commandDescription: '提示詞教練：切換模式（coach／auto／off）、自動模式的做法（append／rewrite），或查看狀態、上一次的評審與統計',
  commandHint: '[coach|auto|off|append|rewrite|status|last|stats]',
  reviewing: '評審這則 prompt 中…',
  checks: { goal: '目標', done: '完成標準', reference: '指涉', scope: '範圍', context: '缺資訊' },
  additions: { target: '對象', symptom: '問題', verify: '驗證', ask_first: '先問' },
  labelled: (label, text) => `${label}：${text}`,
  tipsLabel: '觀念解析',
  checkHints: {
    goal: '沒有說清楚要做什麼。',
    done: '沒有說怎樣算完成。',
    reference: '提到的東西沒有指明是哪一個。',
    scope: '沒有說哪些地方可以改、哪些不能動。',
    context: '少了只有你知道的資訊。',
  },
  tipFinding: (evidence, why, suggestion) =>
    `${evidence === '' ? '' : `「${evidence}」這句：`}${[why, suggestion]
      .filter(part => part !== '')
      .map(part => sentence(part, '。'))
      .join('')}`,
  tipsMore: count => `另有 ${count} 項，用 /prompt-coach last 查看`,
  findingsLabel: '寫法',
  promptLabel: '建議提示詞',
  keptRest: '（原文其餘不變）',
  effortLower: 'effort 建議調低',
  effortRaise: 'effort 建議調高',
  applyPrompt: '套用建議提示詞',
  sendOriginal: '用原文送出',
  editInBox: '放回輸入框修改',
  cancel: '取消送出',
  escHint: 'Esc 也可以取消',
  autoSendIn: seconds => `${seconds} 秒後自動用原文送出`,
  autoSent: seconds => `${seconds} 秒沒有回應，已用原文送出`,
  askQuestion: count => `提示詞教練對這則有 ${count} 項建議，要怎麼送出？`,
  reviewFailed: reason => `這次沒有評審（${reason}），已照原文送出`,
  appended: count => `已附加 ${count} 項補充。Claude 讀得到，你的訊息沒有更動：`,
  rewrote: '已改寫這則 prompt。',
  originalWas: text => `原文：${text}`,
  rewriteRefused: reason => `沒有採用改寫版（${reason}）`,
  hintsLeft: count => `另有 ${count} 項建議沒有套用，用 /prompt-coach last 查看`,
  flagged: count => `這則有 ${count} 項值得注意的地方，沒辦法自動處理，用 /prompt-coach last 查看`,
  dropCancelled: '提示詞教練：已取消送出，原文在輸入框裡',
  dropEdit: '提示詞教練：建議提示詞已放進輸入框，改完按 Enter 送出',
  dropBusy: '提示詞教練：上一則還在處理，這則已放回輸入框，請稍候再送',
  refusal: {
    none: '評審沒有提出改寫',
    same: '改寫版和原文相同',
    long: '這則 prompt 較長，只做補充',
    grew: '改寫版比原文長太多',
    lost: '改寫版少了原文裡的內容',
    new: '改寫版出現了原文和對話裡都沒有的檔案、指令或網址',
    dated: '改寫版加入了不建議的寫法',
    continuation: '這是一句同意或繼續，不代你改寫',
    'not-task': '只有任務型的 prompt 會自動改寫',
    'nothing-failed': '沒有需要修正的項目',
    boundary: '原文含有限制或條件，為了不改到意思，只做補充',
    pasted: '原文較長或含貼上的內容，只做補充',
    risky: '改寫版出現原文沒有提到的高風險動作',
  },
  modeNames: { coach: '教練', auto: '自動', off: '關閉' },
  styleNames: { append: '只附加', rewrite: '整段改寫' },
  status: l =>
    `模式：${l.mode}\n自動模式的做法：${l.style}\n評審方式：${l.engine}\n目前模型：${l.model}（規則：${l.profile}）\n目前 effort：${l.effort}\n這裡的切換只在這個 session 有效；要改預設值，請輸入 /plugin configure prompt-coach@prompt-coach，或到 /config 調整。`,
  switched: (mode, modeName, styleName) => `這個 session 改為「${modeName}」模式${mode === 'auto' ? `（${styleName}）` : ''}。`,
  unknownWord: word => `不認得「${word}」。可用：coach、auto、off、append、rewrite、status、last、stats、stats reset。`,
  noLast: '這個 session 還沒有評審過任何 prompt。',
  lastHeader: (score, action, via, ms) => `上一次的評審：${score} 分 · ${action} · 評審方式 ${via} · ${(ms / 1000).toFixed(1)} 秒`,
  actions: {
    passed: '直接送出',
    appended: '已附加補充',
    rewrote: '已自動改寫',
    applied: '你選了建議提示詞',
    original: '你選了原文',
    'auto-sent': '沒有回應，自動用原文送出',
    edit: '你選了放回輸入框',
    cancelled: '你取消了送出',
    skipped: '沒有評審',
  },
  unknownModel: '這個模型沒有專屬規則，只套用通用規則',
  issuesLine: labels => (labels.length === 0 ? '沒有需要提醒你的地方，已直接送出' : `需要提醒你的地方：${labels.join('、')}`),
  skipReasons: {
    short: '太短',
    'go-ahead': '同意或繼續',
    answer: '回答 Claude 的提問',
    question: '單純提問',
    'no-context': '看不到對話（session 第一則或對話太長）',
  },
  statsReport: (total, sessions) => {
    const skipped = sumOf(total.skipped)
    const seconds = total.reviewed === 0 ? '0' : (total.reviewMs / total.reviewed / 1000).toFixed(1)
    const lines = [
      `統計：${day(total.since)} 起，${sessions} 個 session`,
      `經手的 prompt：${skipped + total.reviewed} 則`,
      `· 沒有評審 ${skipped} 則：${listed(
        (Object.keys(zhTW.skipReasons) as SkipReason[]).map(reason => [zhTW.skipReasons[reason], total.skipped[reason]] as const),
        '、',
        '無',
      )}`,
      `· 評審 ${total.reviewed} 則，平均 ${seconds} 秒：${listed(
        [
          ['沒問題直接送出', total.silent],
          ['出卡片', total.cards],
          ['自動附加補充', total.auto.appended],
          ['自動改寫', total.auto.rewrote],
          ['自動模式有建議但沒套用', total.auto.flagged],
          ['評審失敗', total.failed],
        ],
        '、',
        '無',
      )}`,
    ]
    if (total.cards > 0) {
      lines.push(
        `卡片上的選擇：${listed(
          [
            ['套用建議', total.decisions.applied],
            ['放回修改', total.decisions.edit],
            ['用原文', total.decisions.original],
            ['倒數後自動用原文', total.decisions['auto-sent']],
            ['取消（含逾時）', total.decisions.cancelled],
          ],
          '、',
          '無',
        )}`,
      )
    }
    const issues = issueRows(zhTW, total)
    if (issues.length > 0) {
      lines.push('各類建議（出現次數／在卡片上選了套用或放回修改）：')
      for (const [label, entry] of issues) {
        lines.push(`· ${label} ${entry.seen}／${entry.taken}`)
      }
    }
    lines.push('只記次數，不記 prompt 內容。用 /prompt-coach stats reset 歸零。')

    return lines.join('\n')
  },
  noStats: '還沒有任何統計。之後送出的 prompt 會開始累計。',
  statsReset: sessions => `已清除 ${sessions} 個 session 的統計。`,
}

const en: Strings = {
  name: 'Prompt Coach',
  commandDescription: 'Prompt Coach: switch mode (coach, auto, off) or auto style (append, rewrite), or show status, the last review and stats',
  commandHint: '[coach|auto|off|append|rewrite|status|last|stats]',
  reviewing: 'reviewing this prompt…',
  checks: { goal: 'Goal', done: 'Done criteria', reference: 'Reference', scope: 'Scope', context: 'Missing info' },
  additions: { target: 'Target', symptom: 'Problem', verify: 'Check', ask_first: 'Ask first' },
  labelled: (label, text) => `${label}: ${text}`,
  tipsLabel: 'Tips',
  checkHints: {
    goal: "It doesn't say what to do.",
    done: "It doesn't say what counts as done.",
    reference: 'It refers to something without saying which one.',
    scope: "It doesn't say what may change and what must stay as it is.",
    context: 'Something only you know is missing.',
  },
  tipFinding: (evidence, why, suggestion) =>
    `${evidence === '' ? '' : `"${evidence}": `}${[why, suggestion]
      .filter(part => part !== '')
      .map(part => sentence(part, '.'))
      .join(' ')}`,
  tipsMore: count => `${count} more; see /prompt-coach last`,
  findingsLabel: 'Wording',
  promptLabel: 'Suggested prompt',
  keptRest: '(the rest as typed)',
  effortLower: 'Consider a lower effort level',
  effortRaise: 'Consider a higher effort level',
  applyPrompt: 'Use the suggested prompt',
  sendOriginal: 'Send as typed',
  editInBox: 'Put it back to edit',
  cancel: 'Cancel',
  escHint: 'Esc cancels too',
  autoSendIn: seconds => `Sends as typed in ${seconds} s`,
  autoSent: seconds => `No answer in ${seconds} s; sent as typed`,
  askQuestion: count => `Prompt Coach has ${count} suggestion${count === 1 ? '' : 's'} for this prompt. How should it be sent?`,
  reviewFailed: reason => `No review this time (${reason}); sent as typed`,
  appended: count => `Attached ${count} note${count === 1 ? '' : 's'}. Claude reads them; your message is unchanged:`,
  rewrote: 'Rewrote this prompt.',
  originalWas: text => `As typed: ${text}`,
  rewriteRefused: reason => `The rewrite was not used (${reason})`,
  hintsLeft: count => `${count} more suggestion${count === 1 ? ' was' : 's were'} not applied; see /prompt-coach last`,
  flagged: count => `${count === 1 ? 'One thing' : `${count} things`} in this prompt ${count === 1 ? 'is' : 'are'} worth a look and could not be handled on their own; see /prompt-coach last`,
  dropCancelled: 'Prompt Coach: not sent; your prompt is back in the box',
  dropEdit: 'Prompt Coach: the suggested prompt is in the box; edit it and press Enter',
  dropBusy: 'Prompt Coach: still working on the previous prompt; this one is back in the box, send it again in a moment',
  refusal: {
    none: 'the review proposed none',
    same: 'it matches what you typed',
    long: 'the prompt is long, so it gets notes only',
    grew: 'it grew far past the original',
    lost: 'it dropped something you typed',
    new: 'it names a file, command or URL that is in neither your prompt nor the conversation',
    dated: 'it added wording the review advises against',
    continuation: 'a go-ahead is never rewritten for you',
    'not-task': 'only task prompts are rewritten unattended',
    'nothing-failed': 'nothing needed fixing',
    boundary: 'your prompt sets a limit or a condition, so it gets notes only',
    pasted: 'the prompt is long or holds pasted material, so it gets notes only',
    risky: 'it brought up a risky action your prompt did not mention',
  },
  modeNames: { coach: 'coach', auto: 'auto', off: 'off' },
  styleNames: { append: 'append', rewrite: 'rewrite' },
  status: l =>
    `Mode: ${l.mode}\nAuto style: ${l.style}\nReview engine: ${l.engine}\nModel: ${l.model} (rules: ${l.profile})\nEffort: ${l.effort}\nSwitching here lasts for this session. To change the defaults, run /plugin configure prompt-coach-en@prompt-coach, or edit them in /config.`,
  switched: (mode, modeName, styleName) => `This session now runs in ${modeName} mode${mode === 'auto' ? ` (${styleName})` : ''}.`,
  unknownWord: word => `Unknown word "${word}". Try: coach, auto, off, append, rewrite, status, last, stats, stats reset.`,
  noLast: 'No prompt has been reviewed in this session yet.',
  lastHeader: (score, action, via, ms) => `Last review: score ${score} · ${action} · via ${via} · ${(ms / 1000).toFixed(1)} s`,
  actions: {
    passed: 'sent as typed',
    appended: 'notes attached',
    rewrote: 'rewritten automatically',
    applied: 'you chose the suggested prompt',
    original: 'you chose your own wording',
    'auto-sent': 'no answer; sent as typed',
    edit: 'you put it back to edit',
    cancelled: 'you cancelled',
    skipped: 'not reviewed',
  },
  unknownModel: 'no rules for this model; the general rules apply',
  issuesLine: labels => (labels.length === 0 ? 'Nothing worth your attention; sent as typed' : `Worth your attention: ${labels.join(', ')}`),
  skipReasons: {
    short: 'too short',
    'go-ahead': 'go-ahead',
    answer: 'answer to Claude',
    question: 'plain question',
    'no-context': 'no view of the session (its first prompt, or too long)',
  },
  statsReport: (total, sessions) => {
    const skipped = sumOf(total.skipped)
    const seconds = total.reviewed === 0 ? '0' : (total.reviewMs / total.reviewed / 1000).toFixed(1)
    const lines = [
      `Stats since ${day(total.since)}, ${sessions} session${sessions === 1 ? '' : 's'}`,
      `Prompts seen: ${skipped + total.reviewed}`,
      `· Not reviewed: ${skipped} (${listed(
        (Object.keys(en.skipReasons) as SkipReason[]).map(reason => [en.skipReasons[reason], total.skipped[reason]] as const),
        ', ',
        'none',
      )})`,
      `· Reviewed: ${total.reviewed}, ${seconds} s on average (${listed(
        [
          ['nothing to say', total.silent],
          ['card shown', total.cards],
          ['notes attached', total.auto.appended],
          ['rewritten', total.auto.rewrote],
          ['auto, suggestion not applied', total.auto.flagged],
          ['review failed', total.failed],
        ],
        ', ',
        'none',
      )})`,
    ]
    if (total.cards > 0) {
      lines.push(
        `On the cards: ${listed(
          [
            ['used the suggestion', total.decisions.applied],
            ['put back to edit', total.decisions.edit],
            ['sent as typed', total.decisions.original],
            ['sent as typed after the countdown', total.decisions['auto-sent']],
            ['cancelled or timed out', total.decisions.cancelled],
          ],
          ', ',
          'none',
        )}`,
      )
    }
    const issues = issueRows(en, total)
    if (issues.length > 0) {
      lines.push('Suggestions by kind (found / used or put back to edit from a card):')
      for (const [label, entry] of issues) {
        lines.push(`· ${label} ${entry.seen}/${entry.taken}`)
      }
    }
    lines.push('Counts only, never what a prompt said. /prompt-coach stats reset clears them.')

    return lines.join('\n')
  },
  noStats: 'No stats yet. Prompts sent from now on are counted.',
  statsReset: sessions => `Cleared the stats of ${sessions} session${sessions === 1 ? '' : 's'}.`,
}

export function stringsFor(language: Language): Strings {
  return language === 'en' ? en : zhTW
}

/** The words for why a rewrite was refused; `lost:<span>` and `new:<span>` name the span. */
export function refusalText(s: Strings, reason: string): string {
  const [kind, ...rest] = reason.split(':')
  const span = rest.join(':')
  if ((kind === 'lost' || kind === 'new') && span !== '') {
    return `${s.refusal[kind] ?? kind}：${span}`
  }

  return s.refusal[reason] ?? reason
}

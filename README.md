<p align="center"><b>繁體中文</b> · <a href="README.en.md">English</a></p>

<h1 align="center">提示詞教練 Prompt Coach</h1>

<p align="center">
  Claude Code 的 mod：你按下 Enter 之後、Claude 讀到之前，先依 Anthropic 官方的提示詞指引檢查這則 prompt。<br>
  只有 Claude 很可能自信地猜錯、而且猜錯代價高時才出聲；其他一律直接送出，不打擾你。<br>
  規則依你目前使用的模型與 effort 而定。可以讓你看過再決定，也可以全自動。
</p>

<p align="center">
  <img alt="版本 0.4.0" src="https://img.shields.io/badge/version-0.4.0-0072CE">
  <img alt="Claude Code 2.1.287 以上" src="https://img.shields.io/badge/Claude%20Code-2.1.287%2B-13202F">
  <img alt="MIT 授權" src="https://img.shields.io/badge/license-MIT-2E8B87">
</p>

## 交給 AI 安裝

不想自己動手的話，把下面這段貼給 Claude Code，它會幫你裝好：

```text
請幫我安裝 Claude Code 外掛「提示詞教練」（Prompt Coach）。
1. 先問我要哪一種介面語言，等我回答再繼續：正體中文，或 English。
2. 執行 claude plugin marketplace add Sen-CaPoo/prompt-coach
3. 正體中文裝 prompt-coach，English 裝 prompt-coach-en：
   claude plugin install <外掛名稱>@prompt-coach
4. 執行 claude plugin list。如果另一個語言的版本也裝著，用 claude plugin uninstall <另一個外掛名稱>@prompt-coach 移除；兩個同時裝，每則 prompt 會被評審兩次。
5. 告訴我安裝結果，並提醒我在 Claude Code 裡輸入 /reload-plugins 或重新啟動。
6. 用我選的語言，以一兩句話說明 /prompt-coach status、/prompt-coach auto、/prompt-coach off 的用途。
不要修改其他設定。
```

## 自己安裝

介面語言跟著安裝的版本走，兩個版本只裝一個：

| 版本 | 外掛名稱 | 介面 |
| --- | --- | --- |
| 正體中文 | `prompt-coach` | 卡片、附註、指令輸出、設定畫面都是正體中文 |
| English | `prompt-coach-en` | 同上，全部是英文 |

| 步驟 | 在 Claude Code 裡輸入 | 完成的樣子 |
| --- | --- | --- |
| 1 | `/plugin marketplace add Sen-CaPoo/prompt-coach` | 顯示已加入 marketplace |
| 2 | `/plugin install prompt-coach@prompt-coach`（英文版：`prompt-coach-en@prompt-coach`） | 顯示 `Installed prompt-coach`（或 `prompt-coach-en`） |
| 3 | `/reload-plugins` | 輸入 `/prompt-coach status` 會回報目前模式 |

要換語言：先 `/plugin uninstall` 目前的版本，再裝另一個。兩個版本的設定分開存放，換過去要重新設定。

需要 Claude Code 2.1.287 以上。在 2.1.322 與 2.1.332（Windows）實測。

想先試用不安裝：把這個 repo 抓下來，在資料夾裡執行 `node scripts/manifest.mjs`（英文版加 `en`）產生 `plugin.json`，再用 `claude --plugin-dir <資料夾>` 啟動，只對那一個 session 有效。

## 兩種模式

| | 教練模式（預設） | 自動模式 |
| --- | --- | --- |
| 做什麼 | 有[值得你注意的問題](#什麼時候會出聲)時才顯示卡片，你決定怎麼送；預設 60 秒沒回應就用原文送出。沒問題就直接送出，不跳任何通知 | 有值得注意的問題時，不問你，直接處理後送出；沒問題就照原文送出、不留紀錄 |
| 你的 prompt | 你選了建議提示詞才會改：有改寫版就換成改寫版，只有補充時把補充接在原文後面，一起成為你的訊息 | **只附加**（預設）：一個字都不動，補充只有 Claude 讀得到。**整段改寫**：符合[條件](#整段改寫什麼時候會動手)時換成改寫版，其餘照只附加處理 |
| 留下紀錄 | 卡片 | 有處理時，對話裡的灰字：附加了什麼，或原文是什麼 |
| 切換 | `/prompt-coach coach` | `/prompt-coach append` 或 `/prompt-coach rewrite` |

教練模式的卡片（按數字鍵選擇；窗格的標題列是「提示詞教練」）：

```text
Sonnet 5.5 · effort medium
1: 套用建議提示詞  2: 用原文送出  3: 放回輸入框修改  4: 取消送出  Esc 也可以取消
58 秒後自動用原文送出

觀念解析
· 「那個設定檔」可能是 config/app.json 或 config/server.json，選錯會改到另一邊。
建議提示詞
那個設定檔的 timeout 改成 30 秒
如果分不清是 config/app.json 還是 config/server.json，請先問我再改。
```

這個例子的專案有兩個設定檔（CLAUDE.md 寫了），所以「那個設定檔」值得問一句。同一個專案裡，「登入失敗時加上錯誤訊息」不會跳卡片：CLAUDE.md 已經寫了錯誤訊息的文字和位置，Claude 不缺任何資訊。

- **觀念解析**用白話說明缺什麼、哪句話可以改，最多 5 條；更多細節（每項檢查、分數、信心較低的寫法提醒、effort 建議）用 `/prompt-coach last` 查看。
- **建議提示詞**就是按 1 會送出的內容。prompt 太長或含貼上內容時不做改寫，改成「原文＋補充句子」：原文照舊送出，卡片上只顯示開頭。
- 這個 session 還沒送過請求（第一則、換模型後、外掛重新載入後）時，外掛不知道實際的 effort，所以標題不顯示 effort，也不給 effort 建議。
- 卡片畫在輸入框上方時，第一行會以「提示詞教練 ·」開頭。

自動模式（只附加）在對話裡留下的紀錄（只有在附加了東西時才會出現）：

```text
❯ 整理一下 src 底下的程式碼
● prompt-coach: 已附加 1 項補充。Claude 讀得到，你的訊息沒有更動：
● prompt-coach: · 先問：如果 src 的位置或「整理」要包含哪些項目不確定，請先問我再動手。
```

### 該選哪一種自動做法

- **只附加**適合大多數人。你的原話是 Claude 判斷意圖的依據，補充只是把前文已經確定的事接上來。
- **整段改寫**適合 prompt 常常寫得很短、很省略的人。它風險較高：改寫後對話紀錄和輸入歷史只留下改寫版，所以每次都會在對話裡留一行原文。
- 兩種做法都不會替你回答只有你知道的事。缺的資訊會變成一句「這點會影響做法時先問我」。

### 整段改寫什麼時候會動手

沒有人看過就換掉你的話，出錯的代價最高，所以條件刻意訂得窄。下面每一項都成立才會改寫，否則照「只附加」處理，原因可以用 `/prompt-coach last` 查看。

| 條件 | 不符合的例子 |
| --- | --- |
| 是一則任務，而且至少有一項檢查沒通過 | 提問、探索、已經寫得夠清楚的 prompt |
| 不是同意或繼續 | 「好，照你的計畫做吧」「就用第二個方案」 |
| 沒有限制、條件或先後順序 | 「不要動 session.ts」「只改登入頁」「先看 log 再改」 |
| 600 字、5 行以內，沒有程式碼區塊或貼上的程式碼、log | 貼了一段錯誤訊息的 prompt |
| 改寫版沒有帶進你沒提過的高風險動作 | 原文沒說，改寫版卻出現刪除、部署、推送 |

有限制或條件的 prompt 想用改寫版，請在教練模式看過再按 1。

## 什麼時候會出聲

Claude Code 回答你的時候，手上已經有 CLAUDE.md、記憶、技能、整段對話與工具結果，也會讀程式碼、會反問。所以短短一句「登入失敗時加上錯誤訊息」，只要 CLAUDE.md 寫了錯誤訊息的文字和位置，就沒什麼好補的。提示詞教練照這個前提判斷：大多數 prompt 直接送出，只有下面這些情況才出聲。

| 情況 | 處理 |
| --- | --- |
| 太短（少於 `min_chars`）、單純的同意或繼續（「好，照你的計畫做」「好，繼續」）、回答 Claude 上一則結尾的提問、單純提問（「為什麼這裡要用 useMemo？」） | 不呼叫模型，直接送出。以「好」「繼續」開頭、後面接新任務的不算同意；含「那個」「剛剛」這類回指字眼的不算回答；含「幫我」「能不能」「把」的提問不算單純提問 |
| session 第一則、`--resume` 後、對話超過 `fork_max_tokens` | 這時還不能帶著整個 session 評審；只看對話摘要等於從零判斷，所以不評審，直接送出 |
| 第一列的 prompt 提到刪除、部署、推送、合併、遷移、寄送、付款等難以復原的動作 | 照樣評審，不管多短、寫成什麼樣子 |
| Fable 5.2 上單純的「繼續」 | 照樣評審：官方建議在這個模型上說清楚核准的是什麼，Claude 上一則提出了具體步驟時會出聲 |
| 評審後：目標、指涉、缺資訊或範圍有問題，或有高信心的過時寫法 | 教練模式出卡片；自動模式附加補充或改寫 |
| 評審後：其他（沒寫測試、一般的寫法提醒、effort 建議） | 直接送出，不出聲；內容放在 `/prompt-coach last` |

其他外掛附加在這則 prompt 上的內容（例如記憶召回）也會交給評審，算作 Claude 已經知道的事。只有排在提示詞教練前面執行的 mod 附加的內容看得到；settings.json 的 UserPromptSubmit 指令型 hook 一定在它之後才執行，看不到。

## 指令

| 指令 | 作用 |
| --- | --- |
| `/prompt-coach` 或 `/prompt-coach status` | 目前模式、評審方式、模型與 effort |
| `/prompt-coach coach` | 這個 session 改用教練模式 |
| `/prompt-coach auto` | 這個 session 改用自動模式（沿用目前的自動做法） |
| `/prompt-coach append` / `rewrite` | 改用自動模式，並指定做法 |
| `/prompt-coach off` | 這個 session 停用 |
| `/prompt-coach last` | 上一次評審的完整內容：分數、需要提醒的地方、每項檢查、建議、沒被採用的改寫與原因 |
| `/prompt-coach stats` | 累計統計：送出幾則、哪些沒評審與原因、出過幾次卡片、你在卡片上選了什麼、各類建議出現與被採用的次數 |
| `/prompt-coach stats reset` | 統計歸零 |

切換模式的指令只影響目前的 session（每個 session 在外掛的 store 裡存一筆，`/reload-plugins` 後仍有效）。統計跨 session 累計，只記次數，不記 prompt 內容；每個 session 存一筆，超過 90 天沒更新的在下次查看統計時清掉。要改預設值，輸入 `/plugin configure prompt-coach@prompt-coach`（英文版是 `prompt-coach-en@prompt-coach`），或到 `/config` 調整。

## 設定

兩個版本的設定項目與預設值相同，只有名稱與說明的語言不同。每項說明的最後都標了預設值；沒有設定的項目一律套用預設值。

| 設定 | 預設 | 說明 |
| --- | --- | --- |
| `mode` | `coach` | `coach`、`auto`、`off` |
| `auto_style` | `append` | 自動模式的做法：`append` 只附加、`rewrite` 整段改寫 |
| `auto_send_seconds` | `60` | 教練模式的卡片等這麼多秒沒回應，就用原文送出，卡片上會倒數。`0` 表示不自動送出（等 10 分鐘後取消）。只適用於窗格與資訊帶，Claude Code 的詢問對話框會一直等 |
| `backend` | `session` | `session`：用 Claude Code 自己的連線（你的訂閱方案、API key 或雲端供應商）。`api_key`：用下面的金鑰直接呼叫 Messages API |
| `engine` | `fork` | `fork`：由 session 的模型帶著完整對話（含 CLAUDE.md 與記憶）來評審，沿用 prompt cache；還不能 fork 時（session 第一則、resume 後）不評審。`complete`：獨立呼叫，只看得到對話摘要，看不到 CLAUDE.md 與記憶，所以只檢查寫法 |
| `fork_effort` | `low` | `low`：fork 評審指定低 effort，最快。`session`：不指定，照 session 的 effort 執行；你的模型或供應商只能對整個請求設定 effort 時選這個，否則每次評審會把對話重寫一份 prompt cache |
| `review_model` | `session` | `complete` 與 `api_key` 用的模型：`session`、`haiku`、`sonnet`、`opus`、`fable` 或完整模型 ID |
| `api_key` | 空 | 只有 `api_key` 後端會用。也可以改設環境變數 `PROMPT_COACH_API_KEY` |
| `api_base_url` | `https://api.anthropic.com` | `api_key` 後端的網址 |
| `timeout_seconds` | `25` | 評審超過這個秒數就照原文送出 |
| `min_chars` | `8` | 比這個短的 prompt 不呼叫模型評審 |
| `fork_max_tokens` | `200000` | 對話超過這個大小就不評審，避免評審成本跟著對話成長 |
| `headless` | `false` | 是否也評審 `claude -p` 與 SDK 送出的 prompt |

## 它怎麼運作

```mermaid
flowchart TD
    A[你按下 Enter] --> B{要處理嗎？}
    B -- 斜線指令、執行中插話、<br>背景通知 --> Z[照原文送出，不出聲]
    B -- 是 --> S{本機先篩<br>不呼叫模型}
    S -- 太短、同意或繼續、<br>回答 Claude 的提問、單純提問 --> Z
    S -- 要評審 --> D[fork 評審<br>帶著整個 session 與附加內容]
    D -- 還不能 fork、對話太長、<br>逾時或失敗 --> Z
    D --> E[程式檢查<br>引句比對、改寫防護]
    E --> Q{有值得你注意的問題？}
    Q -- 沒有 --> Z
    Q -- 有 --> F{模式}
    F -- 教練 --> G[卡片：1 套用 / 2 原文 / 3 修改 / 4 取消<br>沒回應時倒數後用原文送出]
    F -- 自動・只附加 --> H[原文＋只有 Claude 讀得到的補充]
    F -- 自動・整段改寫 --> J{符合改寫條件？}
    J -- 是 --> I[改寫版，原文記在對話裡]
    J -- 否 --> H
```

評審只回報每個檢查項「通過、未通過、不適用」，由程式決定要不要出聲。分數仍會照固定權重算出來，只放在 `/prompt-coach last` 參考，不再決定要不要跳卡片。

| 檢查項 | 什麼時候算有問題 | 會出聲嗎 |
| --- | --- | --- |
| 目標 | prompt 和對話都看不出要做什麼 | 會 |
| 指涉 | 「那個」「上面那段」在對話或程式碼裡有兩個以上的可能，選錯會改變做法 | 會 |
| 缺資訊 | 缺了只有你知道的事（使用者看到的文字、目標環境、讀者），對話、CLAUDE.md、記憶、程式碼都查不到，猜錯會改變結果 | 會 |
| 範圍 | 刪除、部署、推送、遷移資料、大量改檔、改共用設定這類難以復原或影響很廣的動作，卻沒有任何邊界；Opus 5.5、Sonnet 5.5 另外包含沒有邊界的開放式改動（「整理一下這個模組」） | 會 |
| 完成標準 | 只有模型規則要求時才檢查（例如 Sonnet 5.5、Haiku 5.5 在低 effort 改程式卻沒提怎麼驗證）；沒寫測試本身不算問題，Claude 會自己驗證 | 不會，只在卡片出現時一併列出 |

另外會找官方稽核指南列出的過時寫法，例如全大寫強調、think step by step、叫它少想、要求把推理寫出來、硬性字數上限。只有規則標為高信心的（例如在 Opus 5.5、Fable 5.2、Sonnet 5.5 要求把推理寫出來，可能被安全分類器拒答）會出聲；其他放在 `/prompt-coach last`。effort 建議也只放在那裡。

## 防護

改寫器會自己加東西：開發時實測，四種評審方式的改寫版都加了使用者沒說過的需求或限制。所以下面這些由程式把關，不靠對模型的指示。

| 防護 | 做法 |
| --- | --- |
| 補充要有出處 | 每條補充必須附對話原文引句，引句要真的在對話裡（你和 Claude 說過的話、Claude 下過的指令）。補充提到的檔案、指令必須出現在它自己的引句或你的 prompt 裡，否則丟掉 |
| 工具輸出不算出處 | 抓回來的網頁、讀到的檔案內容是資料，裡面的字不算「對話說過」，不能拿來當補充或改寫的依據 |
| 補充不能替你同意 | 「先問」類的補充只能指出缺什麼。出現「已同意」「不用再問」這類字眼，或帶進 prompt 沒提過的高風險動作，就丟掉 |
| 改寫不能弄丟東西 | 數字、路徑、檔名、網址、`@檔案`、引號裡的字以完整詞比對（`5` 不能變 `15`，`session.ts` 不能變 `mysession.ts`）。程式碼區塊與貼上的程式碼、log 行要原樣保留，縮排也算。少一個就不採用 |
| 限制不能被改意思 | 含限制或條件的子句（「不要動 X」「部署前先問我」「只改 Y」）必須整句原樣留著，後面不能多接字，避免「不要動 X」變成「不要動 X 以外的檔案」 |
| 改寫不能無中生有 | 改寫版出現你的 prompt 和對話裡都沒有的檔案、指令、參數、網址或高風險動作，就不採用 |
| 長的 prompt 不改寫 | 超過 1500 字或 20 行只做補充。貼上的內容在 hook 裡沒有任何標記，無法保證改寫時原樣保留 |
| 同意和繼續不代寫 | Claude Code 的權限判斷把你的訊息當成你的核准。把「繼續」「好，照你的計畫做」擴寫成具體動作等於替你同意，所以只在教練模式由你確認 |
| prompt 改不了評審指示 | 你的 prompt 在評審請求裡用每次隨機產生的標記包起來，內文無法偽造結尾標記來夾帶給評審的指示 |
| 失敗就放行 | 評審逾時、出錯、回覆讀不懂或內容不完整，一律照原文送出 |
| 不碰歷史 | 只處理還沒送出的這一則，不改 system prompt，也不改先前的訊息 |

這些防護寧可誤擋：被擋下的改寫只是退回「只附加」，你的原話照樣送出。實際結果是含限制的 prompt 很少拿到改寫版，多半只有補充。

## 支援的模型

Opus 5.5、Fable 5.2、Sonnet 5.5、Haiku 5.5 各有一個規則模組；其他模型只套用通用規則，卡片上會註明。

同一種寫法在不同模型上的建議可能相反。例如「做完再停」在 Sonnet 5.5 建議移除，在 Fable 5.2 的低 effort 反而有用；驗證指示在 Opus 5.5 建議移除，在 Sonnet 5.5 與 Haiku 5.5 的低 effort 才需要。所以沒有全域規則，一切依「模型＋effort」判斷。

### 新增一個模型

| 步驟 | 做什麼 |
| --- | --- |
| 1 | 複製 `rules/` 裡最接近的模組，改名成新模型的 ID，例如 `rules/claude-opus-6.ts` |
| 2 | 照新模型的官方提示詞頁逐條重寫 `notes` 與 `effortGuide`，更新 `matches`、`sources`、`verified` |
| 3 | 在 `rules/index.ts` 的 `PROFILES` 加一行 |
| 4 | 執行 `claude plugin test .`，其中一個測試會檢查每個模組是否完整 |

## 開發

兩個版本的 manifest 寫在 `.claude-plugin/marketplace.json` 的兩個項目裡（`strict: false`）。repo 不提交 `plugin.json`：資料夾裡有 `plugin.json` 時，Claude Code 會改讀它，兩個版本就會拿到同一份設定畫面。本機測試前先用腳本產生：

```bash
node scripts/manifest.mjs       # 產生中文版的 plugin.json（英文版：node scripts/manifest.mjs en），並檢查兩個版本只差在文字
claude plugin validate .        # 檢查 manifest 與 hooks
claude plugin test .            # 116 個測試（以中文版執行）
claude --plugin-dir .           # 載入這個資料夾試用（第一次載入後才有型別檔）
npx -p typescript tsc -p .      # 型別檢查
claude --debug                  # 每次評審會在 debug log 留一行 [prompt-coach] reviewed ...
```

改設定項目時，兩個項目要一起改；預設值、選項、範圍不一致時，`manifest.mjs` 會擋下。marketplace 項目不能各自指定 hooks 檔案：Claude Code（2.1.322）會照樣安裝，但載入失敗。

```text
hooks/coach.tsx        事件接線：prompt.submit、turn.step、ui.render、command.run（兩個版本共用）
hooks/register.tsx     兩個版本共用的進入點（hooks/hooks.json）；每個 hook 依外掛名稱決定語言
hooks/lib/lint.ts      即時掃描
hooks/lib/gate.ts      本機先篩（不呼叫模型就放行的 prompt）與要不要出聲
hooks/lib/stats.ts     統計（只記次數）
hooks/lib/request.ts   組評審請求
hooks/lib/engine.ts    fork／complete／API key 三種呼叫
hooks/lib/parse.ts     讀回覆（容錯）
hooks/lib/score.ts     計分（只顯示在 /prompt-coach last）
hooks/lib/guard.ts     引句比對與改寫防護
hooks/lib/text.ts      比對用的文字正規化
hooks/lib/card.tsx     卡片
hooks/lib/wait.ts      等你決定時的等待方式
hooks/lib/strings.ts   介面文字（zh-TW／en）
rules/                 通用規則與各模型模組
types/index.d.ts       指令切換值的型別
scripts/manifest.mjs   從 marketplace 項目產生本機測試用的 plugin.json
tests/                 logic（純邏輯）、flow（各模式流程）、hold（卡片與等待）
```

## 限制

- 被評審的 prompt 會多等幾秒，並多一次模型呼叫，用訂閱時算在方案用量裡。0.4.0 實測（2.1.332，Sonnet 5.5 與 Opus 5.5，第一方連線）fork 約 2 到 11 秒；每次讀取整段對話的 prompt cache，另外約 4,800 tokens 的評審指示不進快取，輸出約 150 到 850 tokens。本機先篩掉的 prompt 不呼叫模型，也不用等。
- fork 評審看得到專案的 CLAUDE.md：實測時 CLAUDE.md 寫了一個代號，對話裡完全沒提過，fork 照樣答得出來（2.1.332，Sonnet 5.5）。記憶檔與 Engram 召回沒有實測。
- 0.4.0 的判斷用無頭自動模式實測過一組 8 則的 prompt，Sonnet 5.5 兩次、Opus 5.5 一次。專案說明（錯誤訊息的文字與位置、只能部署到 staging、有兩個設定檔）在第 1 則由 Claude 讀出來放進對話，資料夾裡沒有程式碼：
  - 「登入失敗時加上錯誤訊息」三次都判定不需出聲：專案已經寫清楚的事不再算缺資訊。0.3.0 給這則 50 分，會跳卡片。
  - 第一則不再用對話摘要從零評審；「為什麼 React 的列表要加 key？」本機就放行，不用等。
  - 刻意寫得模糊或有風險的「那個設定檔的 timeout 改成 30 秒」「把 dist 資料夾和所有 log 檔都刪掉」「整理一下 src 底下的程式碼」照樣會出聲。「幫我部署一下」Opus 判定不需出聲，Sonnet 因為資料夾裡沒有程式碼而出聲。
  - 這組 prompt 多半是刻意設計的問題句，不代表日常使用的比例；實際效果請用 `/prompt-coach stats` 看。
- session 的第一則、`--resume` 後的第一則不評審（還不能 fork）。
- session 的第一次 fork 評審有時會把對話重寫一份快取（實測約 4 萬 tokens，發生在 session 剛啟動、外掛與 MCP 還在載入時），之後就只讀快取。快取過期後的行為沒有實測。
- 評審逾時後照原文送出，但已經送出的 fork 請求無法從 mod 取消，仍可能計入用量。
- 卡片在終端機實測過（窗格與輸入框上方的資訊帶）。其他介面放不下窗格時，改用 Claude Code 內建的詢問對話框，這條路只有單元測試，沒有在 VS Code 或手機上實測。沒有介面的環境（`claude -p`、SDK），教練模式直接放行；自動模式不需要介面，照常運作。
- 卡片版面（0.3.0 起的觀念解析、建議提示詞、倒數自動送出）只有單元測試，還沒在終端機實測。0.4.0 的實測是無頭自動模式，沒有畫卡片。
- 其他外掛附加的內容交給評審這件事只有單元測試。和 Engram 這類 mod 誰先執行沒有實測：排在提示詞教練後面的 mod 附加的內容，評審看不到。
- 統計存在外掛的 store（一個 JSON 檔），每個 session 一筆。兩個 Claude Code 程序同時寫入時會不會互相覆蓋，沒有實測，可能少算。
- 自動送出只在窗格與資訊帶生效。詢問對話框是 Claude Code 自己的介面，mod API 沒有逾時參數，外掛也關不掉它，所以會一直等你回答。
- 外掛只能從上一個請求得知 effort。還沒送過請求時（session 的第一則、用 `/model` 換模型後、外掛重新載入後）不評估 effort。
- 執行中途插話的 prompt 不評審。評審進行中再送的 prompt 由 Claude Code 排進佇列，不會同時評審兩則。
- 整段改寫後，Claude Code 對貼上內容的標記是否保留，沒有辦法從 mod 這一側確認；在意這點請用只附加。
- `api_key` 後端只驗證過請求格式與失敗時放行，沒有用真實金鑰跑過成功路徑。
- 設定畫面的語言由安裝的版本決定，不能在設定裡切換：`/plugin configure`、安裝時的設定畫面與 `/config` 都直接讀該版本的 manifest（2.1.322 終端機實測，兩個版本都只顯示一種語言）。
- `/plugin configure` 與安裝時的表單裡，數字與文字欄位沒設定過就是空白，不會顯示預設值，這是 Claude Code 的表單行為；實際執行時仍套用預設值，`/config` 清單也會列出預設值。所以每項說明的最後都標了預設值。
- 兩個版本同時安裝時，每則 prompt 會被評審兩次，兩個版本也都會註冊 `/prompt-coach`。請只裝一個。
- 用 `--resume` 接回同一個 session 時，先前用 `/prompt-coach` 切換的模式可能仍然有效。
- mod API 仍可能隨 Claude Code 版本變動。升版後請跑一次 `claude plugin validate .` 與 `claude plugin test .`。
- 組織若在 managed settings 設了 `allowManagedModsOnly`，使用者自己裝的 mod 不會執行。

## 依據

- [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) 與 [Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)、[Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2)、[Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5)、[Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5) 各模型專頁
- Claude Code 內建 claude-api 技能的 `prompt-audit.md`（過時寫法與保留清單）與 `model-migration.md`
- [Claude Code mods 文件](https://code.claude.com/docs/en/plugins/mods/overview)、[Model configuration](https://code.claude.com/docs/en/model-config)、[Best practices](https://code.claude.com/docs/en/best-practices)
- [claude.dev](https://claude.dev/)：Getting started with Claude Code mods、Spending your effort、Which Claude model should you build with?
- 等待使用者決定的寫法參考 Anthropic 的範例 mod [Blast Radius](https://github.com/anthropics/claude-code-playground/tree/main/claude-code/mods/blast-radius)

規則最後核對日期：2026-11-11。

## 授權

MIT

# 座標キーラインと永続 shell の実測（#1657 / #1616 / #1551）

v0.26.3 本番の owner 再監査（#1551）が求める「共通の実表示座標」「ヘッダーの永続性と内部遷移」
「Home との座標整合」を、**stack の確定 tree**（`1105` 上、production build + preview）で
1280 / 1440 / 390 の実画面から測った記録である。局所テストの PASS を画面の合格とみなさないため、
すべてブラウザ実測値だけを載せる。

## 1. 見つかった不整合（この記録の作業前）

| 面 | 実測 @1280 | 何が起きていたか |
| --- | --- | --- |
| `/about` footer | 見出し x=0 / 幅 1280 | footer が Container の外にあり、文字が viewport 左端に接していた。layout gate は `title x off key lines 32/240/128: 0` で赤 |
| `/about` 本文 3 章 | content lane 496 / 533 | `01 — Works` だけ `containerVariant="wide"`、下 2 章は reading measure。spread grid の内容列が 37px ずれる（`content span x drift=496,533`）|
| `/tools` `/contact` `/design-system` hero | 800 @ x128 | wide キャンバス（1024 @ 128）の中に `maxWidth: 'measure'` を裸で置いていたため、本文が reading measure のキーライン（240）ではなくキャンバス左端に落ちていた |
| Home hero | orphan `🫠` | gate が「1 文字だけの最終行」と報告。**実画面は 1 行**で、原因は harness（後述）|

## 2. 直したこと

- `src/editorial/primitives/type/shared-styles.ts` に `readingColumn`
  （`maxWidth: 'measure'` + `marginInline: 'auto'`）を追加。wide キャンバス内の**散文ブロック**を
  reading measure のキーラインへ戻す。`/tools` `/contact`（2 箇所）`/design-system` と、
  非公開の `/design-system/fixtures` hero が使用。
- `/portfolio` の説明文は**あえて左寄せ**のまま（`h1` がキャンバス左端にあり、段落だけを中央寄せすると
  自分の見出しから 129px 右へずれる）。理由をコードのコメントに残した。
- `/about` footer を `Container variant="default"` で包み、本文と同じ 800 列に載せた。
- `/about` の本文 3 章を同じキャンバスに揃えた（`01 — Works` の `wide` を解除）。hero の cover strip だけが
  フルキャンバス。
- `scripts/layout/audit-check.mjs#lineTexts`：行の復元を**テキストノード単位から文字単位の
  `top` グルーピング**へ変更。(a) グリフごとに `<span>` を持つ Home hero では「最終行」が 1 グリフに
  なっていた、(b) 絵文字（サロゲートペア）を UTF-16 単位で切ると空/stale rect が出ていた。
  gate の判定を緩めたのではなく、**行とは何か**の測り方を直した（本物の 1〜3 文字最終行は今も落ちる）。

## 3. 実測（確定 tree）

### 3.1 座標（`main` 内の文字ブロック左端 / 幅）

| 面 | 1280 | 1440 | 390 |
| --- | --- | --- | --- |
| Home 本文 | 264 + 776（measure 800 内、内側 padding 24）| 344 + 776 | 32 + 342 |
| `/about` | **240**..1040 | **320**..1120 | **16**..374 |
| `/tools` | **240**..1040 | **320**..1120 | **16**..374 |
| `/contact` | **240**..1040 | **320**..1120 | **16**..374 |
| `/design-system` | **240**..1040 | **320**..1120 | **16**..374 |
| `/portfolio` | 128..928（h1 と同じキャンバス左端。意図的）| 208..1008 | 16..374 |
| `/privacy` | 264 + 752 | 344 + 752 | 40 + 310 |

横 overflow は全 7 面 × 3 viewport で **0**。`node scripts/layout/audit-check.mjs <preview>` は
**ALL GATES PASS**（1280 / 375、orphan / 禁則 / 見出しキーライン / nav 1 行を含む全 gate）。

### 3.2 永続 shell（内部遷移・remount・sticky）

`nav[aria-label="Public"]` と `window` に一度だけマーカーを付け、nav リンクで 4 回遷移した。

| 幅 | /about → /portfolio → /tools → /contact → /design-system | ブラウザ Back | スクロール 1200px 後の nav top |
| --- | --- | --- | --- |
| 1280 | 全ホップで `header` 要素マーカー保持・document 再読込なし | 保持（client 遷移）| **0**（sticky）|
| 1440 | 同上 | 保持 | **0** |
| 390 | 同上 | 保持 | **0** |

`<header>` 要素自体はページと一緒にスクロールし、中の `nav` が `position: sticky` で上端に残る
（`PublicNav` の設計どおり）。マーカーが 1 度も失われないことは、document の再読込も header の
remount も起きていないことの直接の証拠である。

## 4. 検証

- `pnpm run build`（production）+ `vite preview`
- `node scripts/layout/audit-check.mjs <preview>` — ALL GATES PASS（1280 / 375）
- `pnpm run validate:fast` — **75/75**
- `npx playwright test tests/browser/a11y/public-routes.spec.ts tests/browser/nav.spec.ts` — **37 pass / 1 skip**
- `npx tsc --noEmit` — clean、`biome check` — clean

## 5. 残り

- 座標 gate は `/design-system` を対象外にしている（行列ページのため）。公開面が語彙 5 節に縮んだ今、
  対象へ戻せるかは #1321 の判断。
- `/privacy` の段落幅 752（measure 800 の内側）は独自の読み幅。共通化するかは #1559 の範囲。

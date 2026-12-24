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

## 3.3 見出しと landmark（同じ実測の副産物）

全公開ルートの**描画後 DOM** を測ったところ、3 面でページ唯一の `<h1>` が `<main>` の外にあった。

| 面 | 実測 | 内容 |
| --- | --- | --- |
| `/activity` `/commission` `/privacy` | h1 が `main` の外 | `PageHero` が `<main>` の兄弟として描かれていた。landmark で移動する読者は、ページ題名に会わずに本文へ着く（`/design-system` は #1321 で解消済み）|
| `/keyboard` | h1 id = `_R_r36_-title` | `useId()` 由来の生成 id。`aria-labelledby` と共有 URL 断片が、描画ごとに変わる値を見ていた |

修正: hero を `<main id="main">` の内側へ（3 面）。`/keyboard` は見出し id を
`keyboard-title` / `keyboard-layers-heading` に固定し、`useId` は tab / panel の
対応付け（インスタンスごとの一意性が要る場所）にだけ残した。

再発防止は**描画後 DOM のテスト**: `tests/browser/a11y/public-routes.spec.ts` が
公開ルートごとに「`<main>` 1 個・`<h1>` 1 個・h1 は main の内側・id は authored な
lowercase kebab」を assert する。axe の `landmark-one-main` は main の存在しか、
`page-has-heading-one` は h1 の存在しか見ないため、入れ子は機械では見えていなかった。

実測（15 コンテンツ route）: すべて `<main>` 1・`<h1>` 1・h1 in main・authored id、
overflow 0。`/tools/prototype` は Tool が viewport を所有する shell（#911）なので対象外。

## 4. 検証

- `pnpm run build`（production）+ `vite preview`
- `node scripts/layout/audit-check.mjs <preview>` — ALL GATES PASS（1280 / 375）
- `pnpm run validate:fast` — **75/75**
- `npx playwright test tests/browser/a11y/public-routes.spec.ts` — **37 pass**（うち描画後 landmark / h1 構造 15 件）
- `npx tsc --noEmit` — clean、`biome check` — clean

## 5. 残り

- 座標 gate は `/design-system` を対象外にしている（行列ページのため）。公開面が語彙 5 節に縮んだ今、
  対象へ戻せるかは #1321 の判断。
- `/privacy` の段落幅 752 は **Panel の `padding="6"` による内側**（800 − 24 × 2）であって、独自の読み幅では
  ない（確定 tree の実測で x=264 / 752、Panel の外は 800）。前版の記述は誤りだったので訂正する。

## 6. 文字サイズ体系と、座標 gate の対象拡大（#1618 / #1657）

### 6.1 座標 gate の対象を全公開コンテンツ面へ

`scripts/layout/audit-check.mjs` の `PAGES` は `/` `/about` `/contact` `/portfolio`
`/tools` `/tools/prototype` の 6 面しか見ていなかった。長尾の本文面は「開いてみるまで
自前の座標・自前の文字サイズで描かれていることが分からない」状態で、実際 `/privacy` と
`/projects/dotfiles` が key line から外れていた。対象を 15 面（`/portfolio/my-web-2026`
`/stack` `/now` `/activity` `/keyboard` `/links` `/commission` `/privacy`
`/projects/dotfiles` を追加）へ広げた。`/design-system` だけは従来どおり対象外
（行列ページ、#1321 の判断）。

広げた初回実行で 2 面 4 件が落ちた。どちらも「見出しが key line に無い」で、原因は
別々だった。

| 面 | 実測 | 原因 | 修正 |
| --- | --- | --- | --- |
| `/privacy` | h2 x=519（1280）/ 176（390） | 開閉見出し（`<summary>`）が eyebrow と h2 を同じ flex 行に並べ、h2 が eyebrow の後ろへ押し出されていた。さらに白いカード面が本文面の唯一のカードだった | eyebrow と chevron を 1 行、h2 をその下へ。`bg.surface` + radius + 全周 padding のカードを廃し、hairline の区切りに。h2 は x=240 / 16 |
| `/projects/dotfiles` | h2 x=264（1280）/ 40（390） | 鮮度ラベル（`stale — 最終確認から 14 日以上経過`）を `h2` にしていた。状態語が文書構造の見出しとして並び、しかも行頭の `StateMark` の後ろに置かれていた | 状態は `<p>`（id は `dotfiles-freshness-status`）。帯の accessible name は `aria-labelledby` が非見出し要素を参照して維持 |

`/projects/dotfiles` の「紹介データを表示できません」は 32px だった。セクション見出しは
24px 上限（#1618）へ。

### 6.2 ページ題名の文字サイズを描画後 DOM で固定（#1618）

`/stack` だけが旧 display face（`2xl`→`3xl` = 32→40px、`-0.01em`）を残していた。
`pageTitleHero`（24px、PC のみ 32px）へ寄せ、台帳は 1 箇所に戻した。

再発防止は**描画後 DOM のテスト**: `tests/browser/a11y/public-routes.spec.ts` に
「type scale」describe を追加し、公開ルートごとに PC1280 で h1 ≤ 32px、SP390 で
h1 ≤ 24px、`letter-spacing` が `normal` であることを assert する（15 面 × 2 幅）。
文字サイズは source 側の判断なので `validate:fast`（静的门）では見えず、旧 face を
残したページは「開くまで分からない」状態だった。

### 6.3 実測（確定 tree）

| 項目 | 1280 | 390 |
| --- | --- | --- |
| h1 サイズ | 24 または 32（`/` `/about` `/contact` `/now` `/tools` `/stack` `/design-system` は 32、他は 24） | 全 15 面 24 |
| h1 tracking | `normal` | `normal` |
| 座標 gate | 15 面すべて pass | 15 面すべて pass |

## 7. 検証（追加分）

- `node scripts/layout/audit-check.mjs <preview>` — ALL GATES PASS（15 面 × 1280 / 375）
- `npx playwright test tests/browser/a11y/public-routes.spec.ts` — **52 pass**（landmark 15 + type scale 15 + axe）
- `npx vitest run src/projects src/home/privacy src/routes src/editorial` — **577 pass**
- `pnpm run validate:fast` — **75/75**、`tsc --noEmit` / `biome check` clean

## 8. セクション見出し以下の段階（#1618）

h1 だけを固定しても、その下の段階は各ページが自由に選べた。段階を機械で見えるようにした結果、
4 面で「レベルごとに表示サイズを上げる」旧習慣が残っていた。

| 面 | 実測（修正前） | 原因 | 修正 |
| --- | --- | --- | --- |
| `/activity` | 年の区切り h3 = 24px + `-0.01em` | 年バケットを `xl`（24px）で描いていた | `lg`（18px）。区切りは罫線が担う |
| `/projects/dotfiles` | README 抜粋 h3 = 24px × 5 | 摘出セクションの見出しを `xl` で反復 | `lg`（18px） |
| `/design-system` | 色の下位見出し h3 = 24px × 7（`-0.01em`） | 下位見出しの共通 literal が `xl` | `lg`（18px）。C-7 の重複 literal 検出により `titleHeadingLg` へ集約 |
| `/design-system` | サーフェス帯 h3 = 24px × 3（`-0.01em`） | 同上 | `titleHeadingLg` へ集約 |

`titleHeadingLg`（`src/editorial/primitives/type/shared-styles.ts`）は既に存在していた共有 face で、
3 ファイルが同じ literal を書き写していたのを UI-contract C-7 が検出したため、そこへ寄せた。

### 8.1 段階の上限（実測 14 面 × 1280 / 1440 / 390）

| レベル | 上限 | 実測最大 |
| --- | --- | --- |
| h2 | 24px | 24（`/privacy` の開閉見出しのみ） |
| h3 / h4 / h5 / h6 | 18px | 18 |
| h1 | 32px（PC）/ 24px（SP） | 32 / 24 |

`tests/browser/a11y/public-routes.spec.ts` の type scale describe に、この上限を描画後 DOM で
assert する検査を追加した（h1 の 2 幅検査と同じ test 内）。`heading-order`（axe）は順序しか
見ないため、大きさの逆転は機械では見えていなかった。

## 9. 検証（追加分 2）

- `pnpm run ui:contract:check` — 0 violation / 217 suppressed / 0 duplicate group
- `npx playwright test tests/browser/a11y/public-routes.spec.ts` — **52 pass**
- `npx vitest run src/keyboard src/routes/design-system src/projects src/routes/activity` — **94 pass**
- `pnpm run validate:fast` — **75/75**、座標 gate は 15 面 ALL GATES PASS

## 10. 全ブラウザ spec（確定 tree）と、残る 2 種の環境依存

`tests/browser` 全体（`--workers=2`）: **235 passed / 6 skipped / 4 did not run / 8 failed**。
失敗 8 件は 3 種に分かれ、うち 1 種はスタック由来の追随漏れだった。

| 種別 | 件数 | 判定 |
| --- | --- | --- |
| `pages/commission.spec.ts` の locator | 1 | **スタック由来**（landmark 修正で hero が `<main>` の内側へ入り、`#main` スコープでは hero の badge とサービス表の同名ラベルが両方解決された）。サービス節（`section[aria-labelledby="commission-services-heading"]`）へスコープを絞って解消 |
| `portfolio/page.spec.ts` の D1 書き込み | 1 | 環境（`--workers=2` で local D1 が `SQLITE_BUSY`）。`--workers=1` では通過 |
| `tools/prototype.spec.ts` の Tool artifact 配信 | 6 | 環境（`vite preview` は `/tools/prototype/app/index.html` に 404。当該ファイルは `dist/client/tools/prototype/app/index.html` に存在し、本番は Static Assets binding が配信する。spec 自体はスタックで未変更） |

`--workers=1` で `pages/commission.spec.ts` / `portfolio/page.spec.ts` / `portfolio/views.spec.ts` を
再実行: **33 passed / 4 skipped**（カテゴリ 4 面の構成・URL 状態・ページャの中央配置・戻る/進むを含む）。

Tool artifact の 6 件を確定させるには Worker の preview（Static Assets binding を含む配信）が要る。
`vite preview` では測れない、というのが実測（404）と artifact の存在（`dist/client/.../index.html`）の差。

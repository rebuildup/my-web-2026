# 状態表示の色依存を検証する（Issue #411）

> **証跡 media の扱い**: Issue #1622（unit C）で `docs/verification/**` の committed 画像を撤去した。
> 本文が `*.webp` / `*.png` の path を指す箇所は当時の判断の記録であり、ファイルは存在しない。
> 判定は各 gate の終了コードと unit test が担保する。

> 検証対象: `/` の Status セクション（`src/home/status/`）と `/portfolio` の
> カード category 表现（`src/portfolio/components/cards/Tile.tsx`）。
> 判定の物差しは [WCAG 2.2](https://www.w3.org/TR/WCAG22/) の
> **SC 1.4.1 Use of Color (Level A)**。参照実装は
> [colors.md §accent.\* token roles](../../../src/editorial/colors.md)。

## 何を直したか

修正前は、両 surface とも **色以外の channel で状態が伝わっていなかった**。

| surface | 修正前の状態表現 | 色を消すと |
| --- | --- | --- |
| Status badge | `ok` だけ accent 塗り、`degraded` と `unreachable` は同じ neutral 塗り | 3 状態すべて同じ角丸ピル |
| Portfolio card rule | `accent.category.<facet>` を塗った 4px の rule（4 hue × 同一形状） | 4 category すべて同じ bar |

`StateMark`（`src/editorial/primitives/feedback/StateMark.tsx`）が形状語彙を持ち（1 要素の `<span>` + `clip-path`。
inline `<svg>` は採用しない — 理由下記）、
status 4 状態は **円 / 三角 / 交叉 / 破れた輪**、category 4 種は
**菱形 / 正方形 / 横棒 / シェブロン** を使う。badge / card の既存テキストと
併せることで **shape + text の 2 channel** になり、色は補強に降格した。
マークは `aria-hidden` で、**accessible name はテキスト側の責務**のまま。

> **Issue #502 の追記**: status 状態は 3 → 4 に増えた。4 種目の `unobserved`
> （未観測 = 観測そのものが存在しない）は **破れた輪** で、 health 語彙の
> 追加に合わせて `StateMark` に足した（`src/home/status/health.ts` が
> 状態語彙の所有者）。測定値と bit map は下表に追記済み。

## 該当する WCAG 2.2 の項目

| 基準 | レベル | 該当箇所 | 判定 |
| --- | --- | --- | --- |
| SC 1.4.1 Use of Color | A | status badge / category rule | 適合 — 形状 + テキストの 2 channel |
| SC 1.1.1 Non-text Content | A | `StateMark` の `<span>` | 適合 — 装飾なので text alternative 不要。`aria-hidden="true"` で AT には露出しない（機械検査で確認） |
| SC 1.4.11 Non-text Contrast | AA | マーク（`currentColor` 継承）、4px rule（**Issue #794 で rule は削除**） | 適合 — 下表の測定値 |
| SC 1.3.1 Info and Relationships | A | status 行 | 適合 — 構造は変更なし（`<dl>` / `<dt>` / `<dd>`）。色を情報の符号化に使っていない |
| SC 4.1.2 Name, Role, Value | A | status / portfolio | 適合 — 新しい role / 属性は無く、mark は accessibility tree から消える |

### 非テキストコントラスト（`src/editorial/type/tokens.ts` の値から算出した実測）

| 要素 | light | dark |
| --- | --- | --- |
| `text.muted`（neutral badge 内の mark とラベル、`bg.subtle` 上） | 4.34 : 1 | 5.37 : 1 |
| `text.inverse`（accent badge 内の mark、`bg.accent` 上） | 5.93 : 1 | 5.93 : 1 |
| `accent.category.*` の rule（`bg.canvas` 上）— **Issue #794 で廃止** | 4.92 – 7.90 : 1 | 9.87 – 14.93 : 1 |

SC 1.4.11 の下限は 3 : 1。mark は自前の色を持たず `currentColor` を継承するため、
**ラベルが満たすコントラストを過不足なく継承**する。

## 機械検査（この Issue で機械的に確認したこと）

| 検査 | 手段 | 結果 |
| --- | --- | --- |
| 3 状態が別々の mark kind を要求する | `src/home/status/tiles.test.tsx`（SSR markup の `data-state-mark`） | pass（Issue #502 で 4 状態へ） |
| 4 category が別々の mark kind を要求する | `src/portfolio/components/cards/Tile.test.tsx`（SSR markup の `data-state-mark`） | pass |
| **8 形状のシルエット（解決結果）が相互に異なる** | `src/editorial/primitives/feedback/StateMark.test.tsx` — inline `clip-path` + Panda utility class（=`border-radius` の有無）を突き合わせて比較 | pass（8/8 ユニーク。`design` を `null` に落とす等の回帰で落ちる） |
| mark が 1 要素・子要素 0 | 同上 | pass（8 kind すべて `<span …></span>`。per-card +1 node の根拠） |
| 全 kind が同じ継承色（`currentColor`）で、kind 固有の色クラスを持たない | 同上 | pass（kind ごとに増える class token は `ok` の radius Utility 1 個のみ） |
| 実寸 8px で 8 形状が互いに混ざらない | `SHAPE_CLIP` の polygon を 8×8 SVG に変換してラスタライズ（libvips、alpha ≥ 128 で二値化）し、ペア間 RMS を比較（0 = 同一 / 255 = 完全反転） | pass（status 4 種の最小ペア 135.2、category 4 種の最小ペア 149.5。下段のビットマップ） |
| shape が装飾のまま（AT に露出しない） | `tiles.test.tsx` / `ProjectCard.test.tsx` / Chromium `Accessibility.getFullAXTree` | pass（`image` / `graphics-symbol` ノード 0、static text に `reachable` / `degraded` / `unreachable` が出現。`not observed` は同じ 2 channel 構成 — `aria-hidden` + 語彙テキスト） |
| facet 無しカードが category cue を捏造しない | `ProjectCard.test.tsx` | pass（mark 0、`data-category` 不在） |
| greyscale 化で情報が消えない | **committed WebP 自体**を decode し、全ピクセルの `r / g / b` を測定（色相を 0 にした状態の機械検査） | pass（4 枚とも最大 channel delta **1**。差が 2 以上のピクセルは 0 個 = lossy WebP の丸めのみ。厳密な `r == g == b` ではない） |
| lint / 境界 | `biome check` / `pnpm run architecture:check` | pass |

### mark のシルエットは markup で検査し、描画結果では 8px で測る

上の 3 行目〜5 行目（手段が `StateMark.test.tsx` の行）がシルエットの「機械」の担当である。
ここで検査しているのは
**mark が何を要求しているか（`data-state-mark`）ではなく、ブラウザが実際に描くものを
どう指定しているか（inline `clip-path` + utility class）** である。`data-state-mark`
だけを見る検査では、`design` の polygon を `null` に変えて菱形を正方形に潰しても
通過してしまう（mark 名だけ違う 2 つが同じ形を描く）。`StateMark.test.tsx` は
それを落とすための検査であり、`tiles.test.tsx` / `ProjectCard.test.tsx` は
「surface が正しい語彙エントリを要求している」ことの検査である。役割は重なっていない。

一方で、**異なる 2 つの形状が実寸で十分離れているか**は markup の検査では判定できず、
8px ラスタライズの数値で示す。`StateMark.tsx` の `SHAPE_CLIP` を
そのまま 8×8 の SVG に変換してラスタライズし（`#` = 塗られている）:

```text
ok (disc)          degraded (triangle)   unreachable (cross)  design (diamond)
..####..           ........             ..###...             ...##...
.######.           ...##...             .###....             ..####..
########           ...##...             .####...             .######.
########           ..####..             #######.             ########
########           ..####..             .#######             .######.
########           .######.             ...####.             ..####..
.######.           .######.             ....###.             ...##...
..####..           ########             ...###..             ...##...

unobserved (broken ring)
...##...
.#####..
.####...
####....
#####...
.#####..
.#####..
...##...

code (square)      writing (bars)       tool (chevron)
########           ########             ........
########           ........             ...##...
########           ########             ....##..
########           ########             ....##..
########           ........             ....##..
########           #####...             ....##..
########           #####...             ...##...
########           #####...             ........
```

ペア間 RMS（0 = 同一、255 = 完全反転）:

| family | ペア | RMS |
| --- | --- | --- |
| status | `ok` / `degraded` | 168.7 |
| status | `ok` / `unreachable` | 135.2 |
| status | `ok` / `unobserved` | 142.5 |
| status | `degraded` / `unreachable` | 156.2 |
| status | `degraded` / `unobserved` | 149.5 |
| status | `unreachable` / `unobserved` | 135.2 |
| category | `design` / `code` | 174.6 |
| category | `design` / `writing` | 168.7 |
| category | `design` / `tool` | 149.5 |
| category | `code` / `writing` | 149.5 |
| category | `code` / `tool` | 229.9 |
| category | `writing` / `tool` | 196.5 |

最小ペアでも RMS 135 / 255 であり、同じ面積でも**塗り分布が一致していない**ことが
機械的に確認できる。読みやすさの判断は 96px の単独レンダリングで行い、
実寸 8px では「混ざらない」ことだけを数値で確認している。
**ただしこの測定は libvips のラスタライザによる代理測定であり、Chromium の実描画と
同一ではない**（ピクセル単位では一致しない）。この測定は repository に
スクリプトとして残していない（§既知の制約）。

greyscale は「すべての状態を 1 枚に写して色だけ外す」ため、
**色が state の唯一の channel なら 2 枚が同じに見える**。
この検査はその反証になる。色覚シミュレーションではない点には注意（下節）。

## 人間の評価（機械では判定できない部分）

| 項目 | 状態 |
| --- | --- |
| greyscale フレームで 3 状態を並べたとき、shape + 語彙が即座に判別できる | 目視確認済み（撮影は**実寸 8px** = `size="sm"`。96px の単独レンダリングでも全 7 形状の区別は確認したが、読みやすさの判断は実寸で行った） |
| light / dark 双方で mark の輪郭が背景から分離する | 目視確認済み（WebP 2 枚） |
| 200% zoom・縮小表示（360px 1 列）での可読性 | 目視確認済み（`status-states.webp`） |
| 色覚シミュレーション（deuteranopia / protanopia）による実機確認 | **未実施**（環境に simulator がない。上の greyscale は近似であり代替ではない） |
| Windows High Contrast（`forced-colors: active`）での実機確認 | **未実施**。mark は `currentColor` なので forced colors でも形は残るが、実機確認は別 Issue |
| スクリーンリーダー実機（NVDA / VoiceOver）での読み上げ | **未実施**。AT 側は Chromium の accessibility tree で確認済み（name がテキスト由来、mark は不在） |

## スクリーンショット

| ファイル | 内容 | 環境 | 合否 |
| --- | --- | --- | --- |
| `status-monochrome.webp` | Status 3 状態を 1 枚にまとめた greyscale | Storybook fixture 相当の静的 render / Chromium 1400×900 @2x / `colorScheme: light` | ✅ 3 状態が形状で判別可能 |
| `status-monochrome-dark.webp` | 同上（dark appearance） | 同上 / `colorScheme: dark` | ✅ |
| `status-states.webp` | 正常 / 失敗 / 空 snapshot / 縮小幅（360px） | 同上 / light | ✅ 4 状態（正常 / 縮小幅 / 失敗 / 空 snapshot）が形と語で判別可能。**空 snapshot は Issue #502 以降 `unobserved`（破れた輪）の形と語になる** |
| `category-monochrome.webp` | 4 category の card を greyscale で | 同上 / light | ✅ 4 種が形状で判別可能 |
| `category-monochrome-dark.webp` | 同上（dark） | 同上 / dark | ✅ |
| `category-appearance.webp` | 同一 4 card の通常表示（色あり） | 同上 / light | 参考（色 Removed 前の対比用） |

## Issue #502 の追記 — `unobserved`（未観測）state

health 語彙に 4 種目が加わった（`src/home/status/health.ts`）。**観測に失敗した**
（`unreachable`）ことと、**観測そのものが存在しない**（`unobserved`）ことは別の事実で、
修正前はどちらも `unreachable` にフォールバックしていたため、色を消すと
3 状態 = 3 個の同形ピルになっていた。追加した `unobserved` は
**破れた輪**（`polygon(50% 50%, 85.4% 14.6%, …)`）で、上表の bit map と
RMS のとおり `ok` / `degraded` / `unreachable` と最小 135.2 の離隔を保つ。

| 項目 | 状態 |
| --- | --- |
| 形状の幾何学的非同一（8 kind すべて） | `src/editorial/primitives/feedback/StateMark.test.tsx`（commit 済み） |
| 8px ラスタライズの RMS | **上表の値**。§既知の制約のとおり測定スクリプトは未 commit（2026-10-22 に一時スクリプトで再測定） |
| 実描画の証拠 | `docs/verification/ops/status-incident-context.webp`（desktop 1440）/ `status-incident-context-mobile.webp`（mobile 390）。未観測の行と到達不能の行が同じフレーム内に並ぶ |
| AT 実機（スクリーンリーダー）での読み上げ | **未実施**（#411 と同じ制約。AT 側は Chromium の accessibility tree で確認済み） |

## 再現手順

fixture 自体は Storybook に置いてある（`pnpm run build-storybook` でコンパイルされる）。

- `home/StatusTiles` → `Monochrome` / `MixedHealth` / `EmptyStatuses` / `NarrowViewport` / `IncidentContext`（Issue #502 の未観測 state と既知障害ブロック）
- `portfolio/ProjectCard` → `AllCategories` / `Monochrome` / `NoFacets`
- `Editorial/StateMark` → `Vocabulary` / `SmallSize` / `DefaultSize`

dark / light は `prefers-color-scheme` 切替なので、**1 つの story を 2 回
emulate** した（story 側を 2 つに増やしていない）。

## 既知の制約

- **Storybook dev preview は起動できる。** 2026-10-31 に実測した結果
  （`pnpm exec storybook dev --port 6019`）: dev server は起動し、`/index.html` と
  `/iframe.html` はともに 200、`@id/__x00__virtual:/@storybook/builder-vite/vite-app.js`
  も 200 で落ちることはない。Chromium で `iframe.html?id=home-statustiles--monochrome` を
  開くと story の本文が描画され、console error は 0 件である。起動時に出る
  `Missing required secrets for Worker "my-web-2026"` と `[Better Auth]: Base URL is not set`
  は `@cloudflare/vite-plugin` と better-auth の警告であって、起動も描画も妨げない。
  **この記録が以前いた「Storybook 8.6 と Vite 7 の非互換で iframe が 404 を落とす」という
  制約は再現しなかったため、訂正して削除した（Issue #737）。**
  本 Issue のスクリーンショットは、Storybook で描画できることは確認したが、
  同じ fixture 構成を静的 render して撮影したものである。

- **スクリーンショットと 8px ラスタライズ測定は、repository から再生成できない。**
  上の 6 枚は「Storybook fixture と同構成の静的 render」からの撮影であり、
  `scripts/make-*-verification-report.mjs` 系の再生成スクリプトは本 Issue では
  追加していない（既存のパターンに「静的 render した story 構成」を撮る枠が
  ないため）。8px の RMS / ビットマップも `.tmp` の一時スクリプトで測った値で、
  commit した測定スクリプトは無い。**所有者判断（Issue を作るか、既存の
  report スクリプトに枠を足すか）は open**。

- **Issue #794 で portfolio card の左 rule は削除された。** 上の表の
  「Portfolio card rule」は #411 時点の**修正前**の状態と、その後の rule 付き
  状態を記録した履歴である。owner 判断（2026-11-01）「左バーは消す。border も
  残せない。面の区別は塗りで行う」により、`ProjectCard` は色相を一切塗らず、
  `bg.surface` の面 + `StateMark` + カテゴリ語でカテゴリを伝える。したがって
  `accent.category.*` の非テキストコントラスト行は**この surface には適用されない**
  （role 自体は `/design-system` の identifier tile で存続する）。実測は
  [`portfolio/category-surface-fill.md`](../portfolio/category-surface-fill.md)。

- **形状は inline `<svg>` ではなく CSS（`clip-path` / `border-radius`）で描画している。**
  当初 `<svg>` で実装したが、`test/fixtures/markdown-xss-fixtures.ts` は
  article 領域内の `<svg` を「実行可能 markup」として検出する（Issue #451 の
  `<svg onload>` コーパス）ため、`/portfolio` 一覧の card（1 行 = 1 `<article>`）が
  `test/contract/media/markdown-xss.test.ts` を落とした。セキュリティ不変条件を
  装飾のために弱める判断はしなかった。副次的に、1 要素・子要素 0 で
  per-card DOM cost も最小（+1 node）になった。

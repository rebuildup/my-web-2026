# #1266 — デザイン候補 G / H / I 比較索引

正本: `docs/visual/three-design-proposals-goal-2026.md`（PR #1400 / `1266-three-design-goal`, fixed `f64f6091`）。
この索引は「比較できる状態にする」ための入口であり、採用・統合の判断は owner が行う。

## 候補一覧

| 案 | コンセプト | branch | concept |
| --- | --- | --- | --- |
| G | Specimen Archive / 標本アーカイブ | `1266-proposal-g` | `specimen-archive/concept.md` |
| H | Signal Deck / 番組デッキ | `1266-proposal-h` | `signal-deck/concept.md` |
| I | Companion Garden / どうぶつえん | `1266-proposal-i` | `companion-garden/concept.md` |

- 共通 baseline: `1266v3` = `60f4018d`
- 前ラウンドの D/E/F（`1266-proposal-d/e/f`）は比較 baseline であり、今回の3案には数えない。
- 実装方式: `#app-root[data-proposal]` で候補を切替え、`src/editorial/proposal.css` が token / chrome / 構造を scoped に再構成する。route・データ・機能契約は変更しない。
- 構造差分の担保: `src/editorial/primitives/*` と hero / route hero に `data-grid` / `data-hero-part` / `data-heading-part` / `data-record-*` / `data-index-*` / `data-media-frame-*` / `data-panel*` の semantic hook を追加し、CSS のみで hero 配置・見出し処理・panel/record/index/media の文法を案ごとに変更している。

## 起動方法

各 worktree で:

```sh
pnpm install   # 未実施の場合
MY_WEB_2026_DATA_SOURCE=production-readonly pnpm dev -- --port <3010|3011|3012> --strictPort
```

`data-proposal` は `src/routes/__root.tsx` に固定（admin path では無効）。G=3010, H=3011, I=3012 で検証した。

## 検証済み（2026-12-02 時点）

- `pnpm run typecheck` / `pnpm run css:check` / `pnpm a11y:contrast:check` / `pnpm a11y:reduced-motion:check` / `biome check`（変更 src 面）— 3 worktree すべて pass
- 15 公開 editorial surface × 3 候補で HTTP 200・横 overflow 0・DOM 機能カウント一致（desktop 1440、production-readonly）— `equivalence.md`
- first-view 60 枚/案、full-page 72 ファイル/案（縦長分割含む）、reduced-motion first-view 60 枚/案、contact sheet 4 枚/案、実ページ scroll 動画 10 本/案、`compare-1266v3` 並置シート — `evidence.md` / `gallery.md`

## 未実施 / 残リスク（AC 対応表）

- AC-01/02: 3 refs・起動手順・比較索引・同条件画像/動画は整備済み。最終的な「構造的に異なる」判定は owner の実見を要する。
- AC-03〜07: 素材 provenance・加工方針・機能同等性（動的ルート全網羅含む）・reduced-motion・性能観測（dev + 本番ビルド preview とも実測済み、`equivalence.md`）は整備済み。残: axe e2e（preview build 前提の正式 harness）、実機 a11y、素材の新規作画/合成など更なる加工。
- AC-08/09: 本索引と concept/evidence は整備済み。独立視覚レビューは環境制約により未実施（画像入力非対応の実行エージェント）。owner または視覚入力可能なレビュアーによる実見が残条件。

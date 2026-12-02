# #1266 — デザイン候補 D / E / F 比較索引

正本: `docs/visual/three-design-proposals-goal-2026.md`（PR #1400 / `1266-three-design-goal`）。
この索引は「比較できる状態にする」ための入口であり、採用・統合の判断は owner が行う。

## 候補一覧

| 案 | コンセプト | branch | concept |
| --- | --- | --- | --- |
| D | Screening Room / 上映プログラム | `1266-proposal-d` | `screening-room/concept.md` |
| E | Control Surface / 計測盤 | `1266-proposal-e` | `control-surface/concept.md` |
| F | Festival Grounds / 祭り場 | `1266-proposal-f` | `festival-grounds/concept.md` |

- 共通 baseline: `1266v3` = `60f4018d`
- 実装方式: `#app-root[data-proposal]` で候補を切替え、`src/editorial/proposal.css` が token / chrome / 構造を scoped に再構成する。route・データ・機能契約は変更しない。
- 構造差分の担保: `src/editorial/primitives/*` と hero / route hero に `data-grid` / `data-hero-part` / `data-heading-part` / `data-record-*` / `data-index-*` / `data-media-frame-*` / `data-panel*` の semantic hook を追加し、CSS のみで hero 配置・見出し処理・panel/record/index/media の文法を案ごとに変更している。

## 起動方法

各 worktree で:

```sh
pnpm install   # 未実施の場合
pnpm db:migrate:apply:local   # /about /portfolio 等の data route に必要
pnpm dev:mock  # http://127.0.0.1:3000
```

`data-proposal` は `src/routes/__root.tsx` に固定（admin path では無効）。

## 検証済み（2026-12-02 時点）

- `pnpm run typecheck` — 3 worktree すべて pass
- `pnpm run css:check` — 3 worktree すべて pass
- `biome lint`（editorial / hero / route 変更面）— pass
- `pnpm run a11y:reduced-motion:check` — pass（新規モーション追加なし）
- 実レンダリング smoke: 16 公開 route × 3 候補で HTTP 200・横 overflow 0 を確認（desktop 1440）

## 未実施 / 残リスク（AC 対応表）

- AC-01/02: 構造差分・全公開面の first-view/full-page/contact-sheet（desktop/mobile × light/dark）・主要 route の scroll 動画・interaction 静止画・reduced-motion 証跡は `img/proposals/<案>/` に整備済み。
- AC-03〜07: スクロール連動 parallax・状態別証跡・機能同等性表・dev 条件性能観測は整備済み。残: 本番ビルド性能再計測、axe/実機 a11y、素材加工・キャラクター性の深化（AC-03 残課題）。
- AC-08/09: 本索引と concept は整備済み。比較資料・manifest・Issue 記録は随時更新。
- `composition:lint` は capture 未実行のため現状 FAIL（証跡未生成でありコード不具合ではない）。

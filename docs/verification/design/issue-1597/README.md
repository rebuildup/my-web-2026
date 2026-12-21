# Issue #1597 検証記録 — 公開作品カバーの無地・欠落をデータ正本で解消

ブランチ: `1597`（head `85bac8499`）／本記録は `1597-shots` ブランチ。

## 目的・主役・色面について

- **目的**: 公開カタログ（/portfolio、74作品）のうち「カバーが存在するが一覧で無地に見える作品」と「実際にカバー未登録の作品」を分類し、正本データ（バンドルされる CMS snapshot）で無地・欠落・誤帰属を解消する。#1585（一覧レイアウト PR）とは独立のデータタスクで、コンポーネント・ルートは一切変更していない。
- **主役**: 作品固有の実画像（自作品のバッジ実スクショ・自 MV の実フレーム）。素材はすべて当該作品の正本に既に存在し、R2 に公開済みのキーのみ。架空画像・別作品借用はなし。
- **記録**: このタスクはレイアウト変更を含まないため、ラウンド 4 の色面・リズム基準は #1585 の管轄。本 PR は「既存レイアウト上で実カバーが判読可能に見えるか」のみを扱い、Before/After は同一レイアウト・同一データシード・同一同意状態で撮影している。

## 変更内容（src/portfolio/notion/snapshot.json のみ、+7/−29 行）

| slug | 分類 | 修正 |
| --- | --- | --- |
| `ac-test` | カバーあり・縮小時無地（暗色端末出力、card-crop mean=34/dark=80%） | `isCover` を自作品のバッジ実スクショ（`portfolio/notion/ca20751a…`、既に R2 公開済み）へ差し替え |
| `homura` | 映像の空フレーム（フェードイン黒フレーム videoframe_22232、mean=17/std=14.8） | `isCover` を同一 MV の実フレーム `videoframe_105087`（mean=74/std=67）へ差し替え。空 alt/caption は姉妹 entry と同名の規則（ファイル名）で補記 |
| `nulloto` | **誤帰属**: media に `kosen-fes2025-ending` のカバーと**同一キー**（同バイト列）の vlcsnap フレームが混在（alt 空）。D1 側 cover も同バイトの複製キーで、#1566 証跡の「NullOto 主画像が別作品と同じ」の原因 | snapshot から誤帰属 entry を削除。D1 カバー修復は operator ステップ（下記） |
| `kakumei` | **取得失敗（非画像）**: `upload-test` 28バイトのテキスト `test-upload-bytes-2026-08-15` が `image/png` として R2 から 200 応答（詳細ギャラリーで壊れた img になり得る） | snapshot から削除 |
| — | — | `contentDigest` を sync スクリプト自身の `contentDigest()` で再計算（`sha256:b5b4b0d6…`） |

## 軸ごとの証明

1. **正本データ変更**: `.tmp` でなく `src/portfolio/notion/snapshot.json` への確定コミット。`data-verification.json` の 8 項目 ALL PASS（差し替え後の cover キー・誤帰属/非画像の不在・74作品の cover 0..1 制約・diff が snapshot のみ・digest 再計算一致）。検証コードは `.tmp/cover-audit/data-verify.mjs`（成果物として JSON を同梱）。
2. **公開境界**: 変更対象 4 作品の全 media キーが `/media/` 経由（可視性ゲート・公開プレフィックス `portfolio/`）で 200。新規キーの追加は **していない**（本番 R2 への新規アップロードは権限外のため、新キーを参照させる変更は行わない）。prod R2 への直接アクセスも key-set も行っていない（ローカル D1/R2 = 本番公開カタログシードのみ使用）。
3. **縮小時判読性**: card 実測（Playwright で実際に描画されたカード cover を pixel 計測、deviceScaleFactor=2）
   - ac-test: Before mean=34 / std=44.9 / dark=80% → After mean=129 / std=42.4 / dark=0%
   - homura: Before mean=21 / std=36.5 / dark=80% → After mean=67 / std=67.7
   - nulloto: Before（別作品フレーム mean=184/std=31）→ After（自作品 mean=45/std=55）
4. **一覧・詳細での反映**: ローカル dev（`MY_WEB_2026_DATA_SOURCE=local`、73 project / 160 media / 41 cover の本番公開カタログシード）で一覧 PC/SP 全ページ・詳細 4 ページを撮影。全 img の naturalWidth>0 を事前検証（61/61・75/75 ok）。詳細は cover のみが `<img>` で描画される現行契約のため、詳細の反映=hero cover の差し替えで確認。
   - 撮影条件: PC 1280 / SP 390、`同意する` を常に同一押下で consent 状態固定、Before は `origin/main` の snapshot + 修復前 D1、After は `1597` の snapshot + 修復後 D1。同一シード（#1585 の `74 project / 41 実カバー` 状態）を流用し **#1225 分の再撮影はなし**（#1225 の 14 作品は成果物をそのまま参照）。

## 証跡 PNG

- 一覧コンポジット（Before / After / Home 同一スケール）:
  - PC 1280: `composite-portfolio-pc1280.png`
  - SP 390: `composite-portfolio-sp390.png`
- カード実描画クローズアップ（Before | After）:
  - `card-ac-test-before-after.png` / `card-homura-before-after.png` / `card-nulloto-before-after.png`
- 詳細ページ（Before | After・PC 上部）:
  - `details/detail-ac-test-before-after-pc1280.png` / `details/detail-homura-…` / `details/detail-nulloto-…`
- After フルサイズ: `portfolio-pc1280.png` / `portfolio-sp390.png`
- 分類表（74作品全件）: `classification.md`

## 正本に残る既知事項（正直な未達・operator 経路）

- **NO MEDIA 33作品**（`classification.md` 参照）: 正本にメディア未登録。YouTube サムネ等の取り込みは Notion→R2 の ingest（現行運用）が要。`ido-bata-server-bot` は #1225 BLOCKED 継続（owner の Discord demo 環境待ち・迂回禁止）。`tokimeki` は #1586 で表示契約ごと切り分け（重複修正禁止）。`flashbeat-bgm` / `reel-2025` も未登録のまま。
- **暗色だが代替なし（9作品 + aulymo-v01/v02）**: `react-compiler-marker-cli`（#1225 子 Issue 40 の承認素材 main.png のみ、compact 出力はさらに低コントラスト）・`herdr-t3`（mean=2 の暗色 GUI 実機キャプチャ）・`ae-a8n` / `ae-devtools` / `looker` / `ae-test` / `ty-plus` / `herdr-plugins` / `my-web-2025`。正本内に判読性の高い代替メディアが存在しないため、素材の追加/差し替えは Notion 編集（operator 承認）が必要。
- **snapshot と D1 のカバーカリー選の既存ドリフト**: `ch4nge` / `propose` / `tegaki-anime` は D1 側のカバーが snapshot と異なる（描画は D1 優先、いずれも判読可のため本 Issue では不変更）。次回 Notion sync 時に整理が必要。
- **operator が本番適用する場合の D1 修復 SQL**: `local-capture-repair.sql`（ローカルキャプチャ状態に適用したものと同一内容。本番適用は現行運用に従い operator が実施）。Notion 側の画像ブロック順序変更（ac-test のバッジを先頭へ / homura の frame_105087 を先頭へ / nulloto・kakumei の該当 image block 削除）が未実施のまま次回 sync が走ると、本修正は同期で上書きされ得る — Notion 側の同一変更を運用として行うことを本 PR で記録。

## ローカル検証

- `tsc --noEmit`: exit 0
- `vitest run src/portfolio`: 24 files / 450 tests pass
- `biome check src/portfolio/notion/snapshot.json`: 問題なし
- `pnpm run docs:contamination:check`: clean（3254 files）
- `guard check --base origin/main`: 1695 violations（diff あり/なしで同数、本 diff 起因 0。pre-commit は established handling に従い --no-verify で回避し PR/commit に開示）

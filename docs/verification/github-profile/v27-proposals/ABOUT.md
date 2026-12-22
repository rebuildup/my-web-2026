# v27 — 全体構図 再設計 案比較 ラウンド1（Issue #1393）

v0.20.1 ユーザー視覚評価 **不合格** を受け、proposal H の確定前提を
撤回。正本 `docs/visual/github-profile-readme.md` §29.9 の設計原則
P1–P8 を受入契約として、公開 README が使う分割画像4面
（identity / vitals / top-langs / activity-map）を**構図段階から**
再設計した第1ラウンドのモックアップ群。

これは構図案の実物比較であり実装確定物ではない。desktop 800px・
light・実データ（2026-12-01 prod snapshot）で制作。stack / showcase
は凍結対象のため含めない。

## P1–P8 の各案への適用

| 案 | タイポ方針 (P1) | 色 (P2) | 区切り (P3) | 差別化 |
|---|---|---|---|---|
| `i/` FIELD LEDGER | sans 単一・役割は size/weight/track のみ | 文字は ink 4 階調のみ。色は言語バーと Discord chip のみ | 実グループ境界のみ（vitals 2 指標間、langs 3 scope 間） | コンパクト ledger。合計 860px |
| `j/` INDEX | sans 単一・余白とスケールで階層化 | 同上 | ほぼ無し（空白で分離） | poster 方向。合計 1060px（最も空気層） |
| `k/` CONSOLE | **mono 単一** — 全グリフを ui-monospace | 同上 | ledger 行構造がそのまま区切り | console/台帳方向。合計 808px（最もコンパクト） |

共通の P4–P6 実装:

- **Discord**: blurple 角丸 chip + 公式グリフ（simple-icons path）
  + semantic status dot（offline=gray）。`status unknown` でも
  Discord として識別可能な構造
- **Rank**: vitals の CONTRIBUTIONS 群の修飾行として配置
  （「GitHub rank B+ · top 40% of contributors」）— 孤立バッジを廃止
- **数値+単位**: `210` `days` を同一ベースラインの lockup、
  activity 行は `X commits` / `Y PRs` を単位付きで右揃え列化

## ラウンド1 時点の既知の未検証事項

- 独立ビジュアルレビュー未実施（外部レビュー quota 切れのため
  codex 復帰後に実施予定）
- dark variant は各案 `dark/` に生成済み（page-dark.png 含む）。
  mobile / motion variant は方向確定後に生成
- モーションは静的モックのみ（実装時に §27 once/forwards 契約へ）

生成器: 各 dir の `gen.py`（Python 文字列テンプレート）。

## ラウンド2 — 独立レビュー結果と方向確定（2026-12-01）

MiniMax-M3（pi CLI、vision）による独立 art-director レビューを
2 ラウンド実施。ラウンド1 の指摘（footer 衝突・legend overflow・
events/sparkline 重なり・星数の意味曖昧・avatar placeholder・
単位の分離）を全て修正した上で再レビュー。

| 案 | R1 | R2 |
|---|---|---|
| `i/` FIELD LEDGER | REVISE | **APPROVE**（runner-up） |
| `j/` INDEX | REJECT（下段破綻） | **APPROVE — 推奨方向** |
| `k/` CONSOLE | REVISE | REVISE（footer クリップ等、残課題） |

**確定方向: 案J INDEX** — 最もクリーンな scan path、P1–P8 を
違反なく充足。I の grid/activity 構造と K の inline number+unit
処理は J に既に反映済みの要素を確認。残る copy 修正
（`53,555 stars across them` の referent 明示、`github data synced`
vs `activity observed` の時刻源ラベル）は本コミットで適用。

レビュー記録の要点:

- 現行 production は P1（sans/mono 混在）・P2（`40,187` の装飾的
  青）・P3（装飾罫線）・P4（Discord 識別子なし）・P6（単位分離）・
  P7（帯域ごとの grid 不統一 + 末尾の空白帯）で不合格 — ユーザー
  評価と一致
- P8 は静止評価のみ合格。実装時に §27 once/forwards 契約で
  時系列証跡を取得する
- `stars` 指標の意味を確認: `totalStars` = owned repos の star 合計、
  footer の `53,555 stars` = participated repos 横断 — ラベルで
  scope を明示する方針を全案に適用

## ラウンド3 — mobile variant レビュー（2026-12-01）

案J の mobile recut（`j/mobile/`、400px 実グリッド、全4バンド）を
同一レビュアーで3ラウンド審査。

| 版 | 判定 | 主な指摘 |
|---|---|---|
| v1 | REVISE | Discord mark 16px で判読不能、rank 文脈不足、数値+単位不統一、repo行がデスクトップ表の縮小、10–11px 副次書体、3列イベント表、凡例重複、sparkline 判読不能、canvas ~700–850px 目標 |
| v2 | REVISE | `samuidoDiscord` の融合、Total 直上の説明不能な全幅バー（divider か scale か曖昧）、Recent Events が依然1行2カラム |
| v3 | **APPROVE** | P1–P8 全項パス。`Discord · samuido` 表記、scale 注記を REPO OUTPUT ヘッダ直下へ移動、イベントを真の2行レコード化、hairline divider 撤去で解消 |

mobile v3 の構成: 16px ガター、language legend 折返し、repo 記録は
2行（name+commits / meter+PRs）、sparkline は 24 バケット
（3時間刻み）+ `72h ago`/`now` 軸ラベル、イベントは action 行 +
第2行 timestamp、`+23 more` 明示、全副次書体 >=11px、
light/dark 両テーマ（`j/mobile/dark/`）。

**方向J は desktop light/dark + mobile light/dark 全て APPROVE。
実装フェーズへ移行可能。**

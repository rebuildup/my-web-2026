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

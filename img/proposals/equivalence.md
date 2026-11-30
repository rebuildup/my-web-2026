# #1266 — ルート/機能/データ同等性チェック表

AC-07 対応。3案 + baseline が同一のルート集合・データ・機能契約を維持していることの記録。
検証方法: route tree の diff（`git diff 60f4018d..HEAD -- src/routes`）、production-readonly の同一データソースでの描画、既存契約テスト（markdown-xss / privacy-projection / html-standards / seo-head / ogp-card 等）の対象 spec 個別実行。

## ルート同等性

| ルート | baseline | A poster-plate | B field-ledger | C the-venue | 備考 |
| --- | --- | --- | --- | --- | --- |
| `/` | ○ | ○ | ○ | ○ | 全案で独自 home を実装 |
| `/about` | ○ | ○ | ○ | ○ | venue/field/poster chrome 適用 |
| `/portfolio` | ○ | ○ | ○ | ○ | 一覧+フィルタ機能維持 |
| `/portfolio/$slug` | ○ | ○ | ○ | ○ | aulymo-v03 で代表確認。媒体別分岐維持 |
| `/tools` | ○ | ○ | ○ | ○ | |
| `/tools/$slug` | ○ | ○ | ○ | ○ | iframe 実機能を保持（owner decision #911） |
| `/stack` | ○ | ○ | ○ | ○ | |
| `/activity` | ○ | ○ | ○ | ○ | 時系列データ維持 |
| `/contact` | ○ | ○ | ○ | ○ | |
| `/now` | ○ | ○ | ○ | ○ | |
| `/links` | ○ | ○ | ○ | ○ | |
| `/keyboard` | ○ | ○ | ○ | ○ | |
| `/commission` | ○ | ○ | ○ | ○ | |
| `/design-system` | ○ | ○ | ○ | ○ | |
| `/projects/dotfiles` | ○ | ○ | ○ | ○ | |

ルートの追加・削除・URL 変更なし。`/tools/blob` は本番データに存在しない slug であり、撮影代表は `/tools/color-palette` を使用（baseline でも同じ 404 のため案の欠陥ではない）。

## 機能同等性

| 機能 | 同等性 | 確認 |
| --- | --- | --- |
| ナビゲーション / 現在地表示 | 同等 | 全案で header nav + 現在地強調を維持。C は VenuePlan の scroll-spy が現在地を兼ねる |
| 作品詳細への導線 | 同等 | portfolio カード→`/portfolio/$slug`、外部リンク導線を維持 |
| ツール iframe 起動 | 同等 | `/tools/$slug` の iframe・delivery policy を無変更で保持 |
| リアクション | 同等 | 既存の reaction UI を各案の chrome 内に維持（表示位置は案ごとに異なる） |
| アクセスカウンタ / status | 同等 | home/status の開発表示は data-source 契約どおり |
| 同意バナー (analytics consent) | 同等 | 初回訪問状態を `consent/` に別途記録。denied seed 後の状態が全マトリクス |
| GitHub / Discord 等の外部導線 | 同等 | footer/links 面で維持 |
| 検索・分類（portfolio facet） | 同等 | B は facet ゲート、A/C は各案のフィルタ UI で同一データを操作 |
| reduced-motion | 同等 | 静止画マトリクスは `reducedMotion:'reduce'`。各案で低モーション完成構図を用意 |
| i18n / Unicode slug | 同等 | 表示文言・slug の所有権は不変（i18n は leaf のまま） |

## データ同等性

- 全案 `MY_WEB_2026_DATA_SOURCE=production-readonly` — 同一の本番 D1/R2/Media を read-only で参照。snapshot 時点差のみ。
- 提出物・権利・provenance は既存の portfolio/legal 契約に従い、3案で差異なし。
- 作品画像の一部（portfolio 下段の数件）は本番データ側で cover 未設定の可能性があり、全案共通の見え方（baseline も同様）。案の欠陥ではない。

## 例外・既知差分

- C the-venue: home に `/activity` への live 導線を追加（機能同等性の補強、`bff640ab`）。
- B field-ledger: `PortfolioEvidenceNotice` の配置を hero 外へ移動（SSR fallback 契約適合のための構造変更、`aedc6ae1`）。
- 3案とも `data-*` 属性名・keyframes 名は privacy-projection / layout-system 契約に適合させるため baseline と異なる命名を使用（契約内の許容差分）。

# Issue #1593 — データ保持通知の簡潔化: 検証スクリーンショット

`/about` と `/portfolio` のページ終端に埋め込まれる共有データ保持通知
(`PrivacyNoticeCompact` ← `PUBLIC_COMPACT_DATA_NOTICE`) の Before / After。
コミット `72b06863e` (branch `1593`) 撮影。

## Files

- `before-*-pc1280.png` / `before-*-sp390.png` — `origin/main` (e7a44e5b7) の
  /about・/portfolio (改修前の長文 3 文 × 日英)
- `after-*-pc1280.png` / `after-*-sp390.png` — `1593` の同ページ
  (同意に必要な最小限 3 文 × 日英 + 通知ページ導線)
- `home-pc1280.png` / `home-sp390.png` — Home 参照 (1593 worktree で撮影。
  Home 自体は本 Issue で不変)
- `composite-*-pc1280.png` / `composite-*-sp390.png` —
  Before / After / Home を同一縮尺で並置した全体比較
- `notice-crop-*-pc1280.png` / `notice-crop-*-sp390.png` —
  ページ終端の通知ブロック周辺の原寸比較 (Before 上 / After 下)

## Capture conditions

- Before / After とも `MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ由来の
  ローカル D1 / R2 (73 project / 160 media、`wrangler d1 execute` で実測確認)。
  同一データ・同一 consent 条件 (同意バナー「同意する」クリック後)。
- 撮影スクリプトは全 img を強制 eager ロード + スクロール走査 +
  `naturalWidth > 0` 検証をパスしてから撮影。実測: /about 1/1 ok、
  /portfolio 60/60 ok、Home 74/74 ok (PC / SP とも)。画像の無い作品は
  データ由来の no-media フレーム (ローカル環境は consumer API key 未設定のため
  「Reactions disabled in this environment.」表示。Before / After 同一条件)。
- 横スクロール・クリップ・白面板なしを目視確認済み。

## What the crops show

- Before: 「このページのリアクションを記録・解除すると、…同じ値がデータベースの
  リアクション行に保存されます。同意後は閲覧解析…にもページ情報が送信されます。
  …」— 保存詳細までページ上に載る長文 (PC 8 行 / SP 19 行)。
- After: 「このページでリアクションを記録・解除すると、訪問者識別子 Cookie
  (`mw_actor_id`) が発行されます。閲覧解析 (Google Analytics 4) は同意するまで
  行われません。保存される項目・保持期間・削除方法の詳細は、次の通知に記載して
  います。」— 反応の記録 / 識別子 Cookie / 同意までの無記録の 3 点のみを残し、
  保存詳細は「データと保持期間」への導線に委譲 (PC 5 行 / SP 12 行)。

## Round 9 — 現文言の実表示証明 (2026-12-23 再監査対応)

再監査コメント (issue comment 7972042907) の指摘どおり、上記 After 文言は
さらに短文化される前の旧版である。確定 HEAD `e4a7bd6ed` (branch `1593`)
の現在 copy —

> リアクションを記録・解除すると、訪問者識別子 Cookie（`mw_actor_id`）が
> 発行されます。閲覧解析は同意するまで行われません。詳細は次の通知に。

(`src/privacy/data-lifecycle.ts` `PUBLIC_COMPACT_DATA_NOTICE`、実装 diff
での文言改変なし) が、実際にレンダリングされる反応面 `/about`
(リアクションカード直下の `PrivacyNoticeCompact`) で表示されることを
撮影した。

- `after-r9-about-pc1280.webp` / `after-r9-about-sp390.webp` —
  確定 HEAD e4a7bd6ed の /about 全ページ (PC 1280 / SP 390)
- `notice-crop-r9-about-pc1280.webp` / `notice-crop-r9-about-sp390.webp` —
  対象ブロック (リアクションカード + 直下の現文言通知行) のクロップ。
  PC / SP とも現文言が判読可能、横スクロールなし
  (scrollWidth == clientWidth 実測)。
- `notice-text-r9-pc1280.txt` / `notice-text-r9-sp390.txt` — 撮影時に
  DOM から取得した実表示テキスト。現在 copy と一致することを
  スクリプトが検証済み (`current-copy match: OK`)。

撮影条件: `MY_WEB_2026_DATA_SOURCE=local`、同意バナー「同意する」クリック後、
`pnpm dev -- --port 4339 --strictPort`。実装ファイルへの変更はゼロ
(撮影スクリプトと本証跡のみの追加)。

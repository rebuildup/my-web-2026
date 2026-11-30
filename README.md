# #1266 design program — wave-1 + wave-2 visual captures

統合候補スクリーンショット集。全16ルート × Desktop/Mobile × Light/Dark。

## 撮影条件

- **After**: branch `1266` = `release-0-17-0` (0caf8d3d) + merges of #1316 / #1318 / #1319 / #1320 / #1317, HEAD `7a87dee4`
- **Before**: `release-0-16-0` (`a1f73664`) — #1266 再設計プログラム開始前の最終リリース
- viewport: desktop 1440×900 / mobile 390×844, `deviceScaleFactor: 2`, `prefers-color-scheme` emulation, `reducedMotion: reduce`
- data: production-readonly（実 D1 / R2 / Media）。lazy 画像は decode 完了まで settle 後に撮影
- consent banner は `denied` を seed（初回訪問 UI を除外）
- full-page は 16,000px ごとに分割（`--partN`）。first-view は各条件の viewport 相当を上端から切り出し

## Overview contact sheets

- [before / Desktop · Light](./img/sheets/overview-before--desktop-light.png)
- [after / Desktop · Light](./img/sheets/overview-after--desktop-light.png)
- [before / Desktop · Dark](./img/sheets/overview-before--desktop-dark.png)
- [after / Desktop · Dark](./img/sheets/overview-after--desktop-dark.png)
- [before / Mobile · Light](./img/sheets/overview-before--mobile-light.png)
- [after / Mobile · Light](./img/sheets/overview-after--mobile-light.png)
- [before / Mobile · Dark](./img/sheets/overview-before--mobile-dark.png)
- [after / Mobile · Dark](./img/sheets/overview-after--mobile-dark.png)

## Pages

- [/about](./pages/about.md)
- [/activity](./pages/activity.md)
- [/commission](./pages/commission.md)
- [/contact](./pages/contact.md)
- [/design-system](./pages/design-system.md)
- [/](./pages/index.md)
- [/keyboard](./pages/keyboard.md)
- [/links](./pages/links.md)
- [/now](./pages/now.md)
- [/portfolio](./pages/portfolio.md)
- [/portfolio/kosen-fes-2025](./pages/portfolio-kosen-fes-2025.md)
- [/portfolio/my-web-2026](./pages/portfolio-my-web-2026.md)
- [/projects/dotfiles](./pages/projects-dotfiles.md)
- [/stack](./pages/stack.md)
- [/tools](./pages/tools.md)
- [/tools/color-palette](./pages/tools-color-palette.md)

原寸 PNG はローカル `.tmp/1266-wave2/{before,after}/` に保管（gitignored）。本ブランチの画像は WebP q90。
## #1266 3案デザイン候補（Goal f64f6091 / AC-01〜09）

- [img/proposals/](./img/proposals/README.md) — baseline `1266v3` + 3案（poster-plate / field-ledger / the-venue）の同条件静止画・first-view contact sheet・スクロール動画・manifest・独立レビュー記録。

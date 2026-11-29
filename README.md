# #1266 design program — wave-3 visual captures

統合候補スクリーンショット集（owner 再レビュー用）。全16ルート × Desktop/Mobile × Light/Dark。

## 撮影条件

- **Before（比較基準）**: branch `1266` = `7a87dee4`（wave-2 統合候補。owner が差し戻した状態）
- **After**: branch `1266v3` = `60f4018d`（`1266` + PR #1345 / #1347 / #1348 / #1346 / #1344 の merge。hero protagonist vocabulary wave 3）
- viewport: desktop 1440×900 / mobile 390×844, `deviceScaleFactor: 2`, `prefers-color-scheme` emulation, `reducedMotion: reduce`
- data: production-readonly（実 D1 / R2 / Media、`MY_WEB_2026_DATA_SOURCE=production-readonly` + remoteBindings）。lazy 画像は decode 完了まで settle 後に撮影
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

- [/](./pages/index.md)
- [/about](./pages/about.md)
- [/activity](./pages/activity.md)
- [/commission](./pages/commission.md)
- [/contact](./pages/contact.md)
- [/design-system](./pages/design-system.md)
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

原寸 PNG はローカル `.tmp/1266-wave3/{before,after}/` に保管（gitignored）。本ブランチの画像は WebP q90。firstview
crop は `img/firstview/{before,after}/`、ページ別 before/after シートは `img/sheets/<slug>--before-after.png`。

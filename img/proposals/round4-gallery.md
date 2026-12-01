# #1266 round-4 — 実装 head と実画像の対応表

3案の最新 head と、それを撮影した固定コミットの画像へのリンク。
first-view 1440×900（consent 解除・lazy media 読込済み）。全頁版は各行末の full リンク。

| route | A poster-plate | B field-ledger | C the-venue |
| --- | --- | --- | --- |
| `/` | ![a-home](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/a-home-fv.png) | ![b-home](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/b-home-fv.png) | ![c-home](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/c-home-v3-fv.png) |
| full-page | [a full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/a-home-full.png) / [b full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/b-home-full.png) / [c full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/c-home-v3-full.png) |
| `/portfolio` | ![a-portfolio](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/a-portfolio-fv.png) | ![b-portfolio](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/b-portfolio-fv.png) | ![c-portfolio](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/c-portfolio-fv.png) |
| full-page | [a full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/a-portfolio-full.png) / [b full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/b-portfolio-full.png) / [c full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/c-portfolio-full.png) |
| `/activity` | ![a-activity](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/a-activity-fv.png) | ![b-activity](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/b-activity-fv.png) | ![c-activity](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/c-activity-fv.png) |
| full-page | [a full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/a-activity-full.png) / [b full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/b-activity-full.png) / [c full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/c-activity-full.png) |
| `/contact` | ![a-contact](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/a-contact-fv.png) | ![b-contact](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/b-contact-fv.png) | ![c-contact](https://raw.githubusercontent.com/rebuildup/my-web-2026/436355f1/img/proposals/reviews/round4/c-contact-fv.png) |
| full-page | [a full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/a-contact-full.png) / [b full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/b-contact-full.png) / [c full](https://raw.githubusercontent.com/rebuildup/my-web-2026/c6f35f932a7f796f391c5cb0c445263765def850/img/proposals/reviews/round4/captures/c-contact-full.png) |

## 対応関係

- A `ed7bb24d` / B `bf164df4` / C `dfcede8b` — 全て `origin` push 済み・remote と一致確認済み
- v2 撮影（A/B/C の portfolio・activity・contact、A/B の home）は head と同一コード
- C home のみ `dfcede8b`（spotlight 追加）後に v3 再撮影 — `captures/c-home-v3-*`
- 画像の固定コミット: fv = `436355f1`、full/v3 = `c6f35f93`（いずれも `1266-design-captures` 上の到達可能コミット）

## レビュー記録

`reviews/round4/` — 有償 VL（home のみ）と無料 VL（全15面）の観測を保存。VL 判定は構造再設計の証拠であり、デザイン品質の受入とは区別する。

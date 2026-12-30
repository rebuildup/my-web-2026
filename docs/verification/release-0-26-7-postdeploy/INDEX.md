# v0.26.7 post-deploy evidence index

- Captured: 2026-12-30 (JST), against production `https://rebuildup.dev`
- Deployed commit: `00003e97f5bb676d6ae894d9e71b9429f2737e82` (tag `v0.26.7`)
- `/api/v1/health` at capture time: `version=0.26.7`
- Conditions: chromium, dsf 1, viewport 1280x800 / 390x844, full-page,
  `load` + font-ready + settle. All 24 captures: published routes 200,
  `/portfolio/ido-bata-server-bot` 404, `overflowX=0`
  (`capture-summary.json`). scrollHeight は frozen candidate
  `a2c48eddf` の local capture と全 route で一致。
- Frozen-candidate evidence: `evidence-0267-a2c48eddf` @ `2c111f0cc`
  （`0267-frozen-a2c48eddf/`、監督再判定対応の再撮影5面を含む）。

## Files

- `v0267-<name>-pc1280.webp` / `v0267-<name>-sp390.webp` — 公開12面
  （home, about, portfolio, proj-ube-kosen-map, proj-reel-2025,
  proj-ugoita, links, contact, privacy, tools, tool-text-counter,
  rej-ido-bata-server-bot）× 2 viewports
- `proj-ube-kosen-map` / `proj-reel-2025` / `proj-ugoita` の PC 画像は
  配備後本番で lazy media を scroll-through / YouTube 実再生
  （`readyState=4, currentTime 進行`）させた状態で撮影
- `interaction-verify.json` — 実操作の機械判定: text-counter `abc`
  入力の期待値一致（両幅）、YouTube 再生状態（両幅×2作品）、
  ube-kosen-map 全 img load、未公開 route の 404
- `capture-summary.json` — per-route status / height / overflow / errors

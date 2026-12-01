# Round 32 — portfolio detail FULL-page VL + list segmentation

Full-page VL on `/portfolio/foldlayers` detail ×3:
**A 7 / B 5 / C 7** (fv pass earlier: A 5 / B 6 / C 4-5).

## Triage

- **B "unloaded gray block"** — the YouTube facade iframe
  (`loading="lazy"`, 16:9 `bg.subtle`) below the cover; fullPage
  screenshot artifact, iframe src valid. False positive.
- **B "H1 wraps Aeプラグイ/ン"** — REAL, persisted after
  `lineBreak:'strict'` (ン is not kinsoku-small). Fixed by widening
  the case split 5/7 → **6/6** (`2eaab92a`+`7db452c2`): title now
  wraps 「Aeプラグイン」/「FoldLayers」 (2 clean lines, verified
  per-char line measurement). Exhibit ~440px still in-fold.
- **A "adjacent cards empty gray"** — adjacentPlate is a text-only
  plate by design (title+meta, no thumb slot). Intentional.
- **A "PRICE label next to date"** — no such meta row in DOM;
  VL misread. False positive.
- **A "dead whitespace under hero"** — void beside the video
  facade inside the media column; standard split-column behavior
  with unequal column heights, copy col is `alignSelf:center`.
- **A "emoji sticker on artwork"** — MeltySprite hero placement,
  intentional character grammar.
- **C "dead band ~370px media→H1"** — vitrine-then-wall-text is
  the piece-first museum grammar; noted, not changed.
- **C list full-page** — 19011px tall exceeded Playwright
  fullPage capture; segmented into top/mid/bot viewport shots.

Files: r32-*-detail-full (webp+png), r32-c-list-{top,mid,bot},
b-detail-fv5 (post-fix fv).

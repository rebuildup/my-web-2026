# ADR-0029: prefers-reduced-motion に対する無条件モーション再生

- Status: Accepted (2026-12-18、Issue #1534 — オーナー判断による
  Issue #403 方針の反転)
- Issue: my-web-2026#1534
- 関連: Issue #403（旧 opt-out 契約）、Issue #1516 / PR #1536
  （前段の #1534 対応）、`scripts/check-reduced/motion.mjs`、
  `docs/verification/a11y/README.md`

## 1. 背景

Issue #403 は `prefers-reduced-motion: reduce` を「モーションを
止める信号」として扱い、3 層の opt-out 契約を敷いた:

- `src/styles.css` の `@media (prefers-reduced-motion: reduce)`
  における global `animation/transition: 0.01ms !important` floor
  と `[data-motion]` の `animation: none !important` backstop
- `src/editorial/reduced-motion.ts` の `usePrefersReducedMotion()`
  を各 component が render 時に読み、`_motionSafe` / `_motionReduce`
  条件や `data-motion` / `data-motion-state` 属性で animation
  emit を切り替える層
- `scripts/check-reduced/motion.mjs` が上記契約の存在と pairing
  を検査する CI gate

v0.24.0 リリース後の実機確認で、Windows の「視覚効果」設定
（アニメーション効果オフ）が `prefers-reduced-motion: reduce`
を真にし、**サイト上の全アニメーションが一律停止**することが
判明した。オーナーはこの挙動を仕様として追認せず、方針を
反転することを決定した（Issue #1534 更新版）。

## 2. 決定

`prefers-reduced-motion: reduce` が立っている環境でも、
**全アニメーションを無条件に再生する**。

- `src/styles.css` の reduced-motion media query ブロックと
  `data-motion` backstop selector を撤去した。
- `src/editorial/reduced-motion.ts`（`usePrefersReducedMotion`）
  と `reduced-motion.stories.tsx` を削除し、全 consumer
  （`control-hover.ts`、`tiles.tsx`、`widget.tsx`、`Button.tsx`、
  `PetSprite.tsx`、`PetCompanion.tsx`、`units.tsx`、
  `src/routes/index.tsx`、personal pages、`motion.ts` 等）から
  preference 読み取りと opt-out 分岐を除去した。
- `check-reduced/motion.mjs` の契約を反転した: preference の
  読み取り・media query・Panda 条件・`data-motion` 系 hook・
  契約 module の再出現を **禁止** し、autoplay する media の
  検査は維持する。
- 検証契約も反転した: `capture-a11y-reduced/motion.mjs` は
  `reducedMotion: 'reduce'` context で `counterDraw` 等の
  animation が通常 context と同様に再生されることを実測する
  （`docs/verification/a11y/motion-parity.webp`）。

WCAG 2.2.2（Pause, Stop, Hide）の観点では、ページ上の
animation はいずれも装飾的・短時間で情報伝達を担わず、
ユーザー操作で開始される hover / drag 系が主体であるため、
無条件再生でも基準を損なわないというオーナー判断である。
`prefers-reduced-motion` を尊重しないことはこのサイトの
明示的な製品判断であり、一般的な推奨からの意図的な逸脱と
して記録する。

## 3. 影響

- `data-motion-part="drip"`（`src/personal/melting-face/Page.tsx`）
  は opt-out hook ではなく fragment 識別子であり、契約上
  存続する。gate の禁止 pattern は `data-motion` /
  `data-motion-state` の `=` 代入に限定される。
- OS / ブラウザの reduced-motion 設定はサイトの見た目を
  変えなくなった。ユーザーが動きを止めたい場合の手段は
  ブラウザ拡張等の外部手段に委ねる。
- Issue #403 の「情報を欠かさず動きを減らす」保証は、
  「動きがなくても情報が同じ」という性質（resting markup が
  同一情報を運ぶ）として各 surface に残るが、motion 停止を
  前提とした検査は全て撤去された。

# モーション / インタラクション基盤監査（Issue #1354、Epic #1266 wave-4）

> 目的: wave-4 アートディレクション正典（並行作業）が設計の前提とする
> **技術的グラウンドトゥルース**を固定する。実装は行わない。
> 対象ブランチ: `1266v3`（wave-3 統合候補、#1338 のヒーロー語彙を含む）。
> 調査日: 2026 年内、コミット `60f4018d` 時点。

## 0. TL;DR（推奨スタック）

| 領域 | 結論 |
| --- | --- |
| モーションライブラリ | **追加しない**。framer-motion / GSAP / lenis 等は依存に存在しない。CSS keyframes + `data-motion` 2 層契約で十分 |
| スクロールリビール | IntersectionObserver + Panda `animation`（または CSS transition on class）。CSS scroll-driven animations は **guarded feature**（後述）で採用には manifest 変更が必要 → 当面 IO + class が最小依存 |
| ホバー / フォーカス | 既存パターン（`transition: … 120ms ease`、`_hover` / `_focusVisible`）を踏襲。duration/easing のトークン化だけ検討 |
| ヒーローモーション | `src/editorial/hero/` の 6 variant に対し、SSR 安全な mount 後アニメーション（`usePrefersReducedMotion` + `data-motion`）で実装可能 |
| ページ遷移 | TanStack Router `defaultViewTransition`（1.170.42 に搭載済み）+ CSS `::view-transition-*`。ただし `view-transitions` は **guarded_features** → 採用には `quality/browser-baseline.json` の昇格宣言と ADR が必要 |
| reduced-motion | 既に厳格な 2 層契約（`src/editorial/reduced-motion.ts` + `src/styles.css` + `scripts/check-reduced-motion.mjs`）が `src/**` 全域を走査。新規モーションはこの契約に従う義務がある |
| 動画 / GIF 証跡 | Playwright（chromium）+ `recordVideo` で webm 採取可能。ffmpeg は開発機に存在し webm→gif 変換の前例あり（`scripts/build-github-profile-collage-proto.mjs`）。既存 capture 系は sharp 経由の静止画のみ |

---

## 1. 現行モーション棚卸し

### 1.1 依存ライブラリ

`package.json` にモーション系依存は**ゼロ**。
framer-motion / motion / GSAP / lenis / react-spring / popmotion の
いずれも `dependencies` / `devDependencies` に存在しない（grep 済み）。
UI モーションは全て手書き CSS（Panda `css()` の `animationName` /
`transition`）と、ごく少数の JS（`requestAnimationFrame`、scroll /
pointer リスナ）で構成されている。

### 1.2 keyframes の置き場所

Panda の `keyframes` は `panda.config.ts`（`theme.keyframes`、L56 以降）
に一元化されている。登録済み keyframes:

- `counterDigitRoll`（アクセスカウンタの数字ロール、Issue #412 系）
- `currentLocationChange`（`/current` 変更マーカー、Issue #316）
- `petReaction` / `petRun` / `petIdle`（`src/editorial/pet/PetSprite.tsx`、Issue #274 / #1044）
- `meltingFaceDrip`（`src/personal/melting-face/`、Issue #522）
- `engagementStep`（`src/personal/engagement/`、Issue #517）
- `adReveal` / `adPulse` / `adDrop` / `adSlideLeft` / `adSlideRight` /
  `adScaleIn` / `adPop` / `adWipeLeft` 他（`src/home/ads/units.tsx`、Issue #925）

設計上の既存規約（`panda.config.ts` L96-101 のコメントに明記）:
**entrance 系は opacity をアニメートしない**。opacity フェードは再生中に
全子孫をページ背景へブレンドし、axe の color-contrast スキャンが実違反と
して拾うため。transform / clip-path のみを動かす。

### 1.3 `data-motion` 契約（最重要の既存インフラ）

`src/editorial/reduced-motion.ts` が motion 面の契約を一手に所有する:

- `REDUCED_MOTION_QUERY` / `MOTION_HOOK_ATTRIBUTE` (`data-motion`) /
  `REDUCED_MOTION_PROP` (`reducedMotion`) を export（L59-85）。
- `usePrefersReducedMotion()` は `useSyncExternalStore` 実装
  （L211-217）。**サーバースナップショットは常に `false`**（L199-201）—
  SSR 文書は 1 つの静的成果物であり、クライアントが hydration 時に
  実 preference を読み直す。これにより hydration mismatch を起こさず、
  reduced-motion 利用者には reduced markup が届く。
- 各モーション面は `data-motion="<name>"` + `data-motion-state`
  （`animated` / `reduced` / `static`）を emit し、`src/styles.css`
  L361-465 の `@media (prefers-reduced-motion: reduce)` ブロック内に
  対応セレクタを持つ（Layer 2 backstop）。
- `scripts/check-reduced-motion.mjs` が `src/**`（`src/vendor/` 除く）を
  テキスト走査し、**全モーション面に render-time opt-out と
  stylesheet opt-out の両方**を要求する。`validate:fast` に組込み済み。
  → wave-4 で新しいモーションを足すと、このゲートが自動的に検査対象に
  なる。`data-motion` 名の追加には `styles.css` の対応ブロック追加が必須。

### 1.4 現存する JS モーション / スクロール処理

| ファイル | 内容 |
| --- | --- |
| `src/editorial/nav/SectionSpy.tsx` | IntersectionObserver（`rootMargin: '-30% 0px -55% 0px'` の「reading band」判定、L110-121）+ ResizeObserver（sticky 高さの `--section-spy-offset` 公開、L133-154）。SSR では `activeId=null` で非表示 → hydration 後にのみ出現。**スクロール連動 UI の最も完成度の高い既存例** |
| `src/editorial/pet/PetSprite.tsx` | `window.addEventListener('scroll', …, {passive:true})` + `requestAnimationFrame` スロットル（L417-439）。reduced-motion 時はリスナ自体を張らない（L419, L445） |
| `src/editorial/use-media-query.ts` | `useSyncExternalStore` ベースの viewport predicate。サーバースナップショットは常に `true`（L8-14） |
| `src/home/access/tiles.tsx` | カウンタ数字の keyframe 適用 + `data-motion`/`data-motion-state` emit の手本（L266-356） |
| `src/home/ads/units.tsx` | entrance variant 群 + pulse の手本（L145-265） |

### 1.5 hover / focus / transition の既存パターン

- Panda の条件セレクタ `_hover` / `_focusVisible` / `_active` が標準。
  例: `src/editorial/nav/SectionSpy.tsx` L192-193、
  `src/editorial/primitives/ToggleChip.tsx` L30-47。
- transition は **コンポーネント側でリテラル指定**が慣例:
  `transition: 'background-color 120ms ease, color 120ms ease'`
  （ToggleChip.tsx L33）。duration / easing のデザイントークンは
  `tokens.ts` / `semantic-tokens.ts` に**存在しない**（grep で
  animation/transition/keyframes の記述ゼロを確認）。
- `focusRing` 等の共有スタイルは `src/editorial/primitives/shared-styles.ts`。

### 1.6 ヒーロー語彙（#1338 / ADR-0028）

`src/editorial/hero/` に 6 variant が存在し、**現時点でモーションは
一切実装されていない**（`src/editorial/hero/` 配下に
animation/transition/keyframes の grep ヒットなし）:

- `PageHero.tsx`（`statement` variant を含む primitives）
- `EvidenceSplitHero.tsx` / `MediaBandHero.tsx` / `DataLedHero.tsx` /
  `PosterHero.tsx` / `FieldToneHero.tsx` / `copy.tsx` / `heroes.stories.tsx`
- variant 選択規則は `vocabulary.ts` + `docs/visual/hero-protagonist-vocabulary.md`。
  `data-hero` 属性が `<section>` に emit され composition lint（CL-14）
  が route 宣言と照合する。

## 2. SSR / hydration 制約

- TanStack Start SSR。`src/routes/__root.tsx` が document shell、
  `src/server.ts` が Hono / Start の振り分け。
- **クライアント専用処理の隔離パターンは確立済み**:
  - `useEffect` 内でのみ DOM / matchMedia / observer に触れる
    （SectionSpy、PetSprite、AnalyticsConsent、VisitTrailRecorder）。
  - 「mounted」パターン: `const [mounted,setMounted]=useState(false);
    useEffect(()=>setMounted(true),[])` → `if(!mounted) return null`
    （`src/editorial/analytics/AnalyticsConsent.tsx` L512-554）。
    SSR では何も出さず hydration 後にだけ出す安全な形。
  - `useSyncExternalStore` のサーバースナップショットを「中立値」に
    置く（reduced-motion は `false`、use-media-query は `true`）。
    どちらも hydration mismatch を起こさない設計。
- **SSR フラッシュの既存対策**: SectionSpy は SSR 時 `visibility:hidden`
  で「測定前の誤表示」を防ぎ、CLS を出さない設計コメントを持つ
  （L30-34）。wave-4 の scroll-reveal でも同じ「resting document が
  情報を運び、アニメーションは装飾」原則（reduced-motion.ts L16-19）
  に従う必要がある — つまり **reveal 前に内容を隠す実装（初期
  opacity:0 を SSR で出す）は契約違反**になりうる点に注意。
  安全な形は「可視の resting 状態から mount 後に一度だけ動かす」か、
  IO 検出後にのみ初期非表示クラスを付ける方式。

## 3. スクロール駆動の可能性

### 3.1 既存の IntersectionObserver 利用

`SectionSpy` が唯一の本格利用。パターンは確立済み:
`useEffect` → `document.getElementById` → `new IntersectionObserver`
（`typeof IntersectionObserver === 'undefined'` のガード付き）→
`disconnect` cleanup。**scroll-reveal はこのパターンを一般化するだけで
実装できる**。rootMargin の「reading band」発想（-30%/-55%）はそのまま
流用可能。

### 3.2 CSS scroll-driven animations の採用可否

`quality/browser-baseline.json` の `guarded_features` に
**`scroll-driven-animations`（`animation-timeline` / `scroll-timeline` /
`view-timeline`）が登録済み**（L1186 付近）。guarded = 「1 件でも
検出されると fail」。rationale: "Below the bar and purely decorative."
→ 採用するには manifest で features へ昇格（Baseline 状態・fallback
宣言・evidence が必要）+ おそらく ADR。Safari の対応が新しいため
現時点では非現実的。**推奨: IO + class 方式に留める**。

### 3.3 `view-transitions` も同様に guarded

`view-transitions`（`document.startViewTransition` /
`view-transition-name`）も guarded_features（L1145-1164）。
rationale: "navigation animation is not part of the editorial
obligation"。→ ページ遷移アニメーションを入れるなら manifest 昇格 +
ADR-0028 系の意思決定が前提。ブラウザサポート自体は Chrome/Edge/Safari
新しめで揃いつつあるが、Firefox は `types` 未対応（router は fallback
する設計）。

### 3.4 ブラウザターゲット

`docs/verification/standards/browser-baseline.md` +
`quality/browser-baseline.json`:
- browserslist / 互換変換は**存在しない**。Panda は素の CSS、
  Vite は素の JS を出す。
- declared floor: Chrome/Edge 129、Firefox 131、Safari 18、
  Safari iOS 18（Baseline core）。
- 採用バーは Baseline Widely available（新規利用可能から 30 か月）。
- CSS transitions（`:hover` 等の状態変化）は `features` に登録済み・
  baseline high → hover transition は無宣言で使える既存領域。
- **IntersectionObserver は baseline.json に未宣言**だが
  `SectionSpy` で `typeof === 'undefined'` ガード付きで使用中。
  scroll-reveal を本格採用するなら manifest への追加宣言を推奨
  （現状は検出対象外のため gate は黙るが、宣言の網羅性の観点で）。

## 4. ページ遷移

- ルータ: `@tanstack/react-router` 1.170.42 / `@tanstack/react-start`
  1.168.61（`package.json`）。`src/router.tsx` の `getRouter()`。
- 既存設定: `scrollRestoration: true`、`defaultPreload: 'intent'`（L80-82）。
- **`defaultViewTransition` / `NavigateOptions.viewTransition` は
  pinned バージョンで利用可能**（TanStack Router の RouterOptions に
  `defaultViewTransition: boolean | ViewTransitionOptions` があり、
  非対応ブラウザでは自動的に通常遷移へ fallback）。`types` には
  `(locationChangeInfo) => string[] | false` の関数形も渡せ、
  pathChanged/hashChanged 等で出し分け可能。
- SSR との関係: `document.startViewTransition` はクライアント API で、
  Worker SSR とは無関係（遷移はクライアント側で完結）。クロスドキュメント
  遷移は対象外（同一文書内 SPA 遷移のみ）。
- reduced-motion との関係: view transition はモーションなので、
  reduced-motion 利用者への扱いを決める必要がある。ブラウザ側では
  `@media (prefers-reduced-motion: reduce)` 内で
  `::view-transition-old/new(root)` の `animation` を潰す CSS で
  対処可能（`styles.css` の Layer 1 floor は `*` にしか効かず、
  view-transition pseudo-element は別ツリーなので個別対応が要る）。
  `check-reduced-motion.mjs` の走査対象・契約への組み込みも要検討。
- 現行の失敗 / 待機面: `defaultNotFoundComponent` /
  `defaultErrorComponent` / `defaultPendingComponent` が
  `src/router.tsx` L82-84 で bind 済み
  （`RoutePendingState` = `src/editorial/waiting/RoutePendingState.tsx`）。
  ルート個別の `loading.tsx` / `errorComponent` の使用は見当たらず、
  router default が全域をカバーする設計（Issue #501 / #489）。

## 5. 動画 / GIF 証跡の採取可能性

- Playwright: `@playwright/test` ^1.63.0、chromium のみ（Firefox/WebKit は
  0.1.0 対象外、`playwright.config.ts`）。`use: { trace, screenshot }`
  のみ設定済みで **`recordVideo` は未使用**。ただし
  `browser.newContext({ recordVideo: { dir, size } })` で webm が
  標準機能として採れる — `capture-design-matrix.mjs` 等の capture
  スクリプトは `chromium.launch` + `browser.newContext` を直接使う
  構造なので、context オプションを足すだけで動画化できる。
- ffmpeg: 開発機に `/opt/homebrew/bin/ffmpeg` あり。webm/mp4 → gif の
  前例: `scripts/build-github-profile-collage-proto.mjs`（L129-413、
  ffmpeg でフレーム連結・正規化・gif 化）。GIF 化のパイプラインは既存。
- capture 系スクリプト群（`scripts/capture-*.mjs`）は「Storybook
  fixture または dev server の実ページを Playwright で撮り、sharp で
  webp/png 化して `docs/verification/` に置く」統一構造。モーション証跡は
  「同じ context に `recordVideo` を足し、スクロール / ホバーを
  `page.mouse` / `page.evaluate` で駆動 → ffmpeg で gif 化」という
  拡張で既存資産に乗る。
- 既存の reduced-motion 証跡: `scripts/capture-a11y-reduced-motion.mjs`
  が `reducedMotion: 'reduce'/'no-preference'` の context emulation を
  既に使っている → motion on/off のペア証跡の枠組みはある。

## 6. 推奨（最小依存パス）

### やること

1. **新規モーションライブラリは追加しない**。依存ゼロのまま
   CSS keyframes（`panda.config.ts` に追加）+ Panda transition +
   `data-motion` 2 層契約で全て賄える。JS が要るのは IO 検出と
   ごく少数の scroll/RAF 処理のみで、PetSprite / SectionSpy が手本。
2. **duration / easing をトークン化するかは正典側の判断**。現状は
   コンポーネント内リテラル（`120ms ease` 等）。wave-4 でモーションを
   増やすなら `tokens.ts` に duration/easing 相当を足すか、
   `editorial/reduced-motion.ts` 隣に motion vocabulary を置くのが
   自然（editorial が視覚言語を所有する既存境界に合致）。
3. **scroll-reveal**: `SectionSpy` の IO パターンを一般化した
   `editorial` の小コンポーネント（仮 `Reveal`）として実装し、
   各 surface が opt-in する形が ADR-0008 の obligation 境界に合う。
   - 初期状態は **resting（可視）**。IO が「まだ見えていない」を
     検出した要素にのみ reveal 用クラスを付け、初回 intersection で
     外す — SSR 文書に `opacity:0` を焼き付けない（§2 の SSR フラッシュ
     / 契約問題を回避）。
   - reduced-motion 時は reveal 自体を emit しない
     （`usePrefersReducedMotion` 分岐）+ `styles.css` に
     `data-motion="scroll-reveal"` の Layer 2 ブロックを追加。
4. **hover states**: 既存の `transition: '… 120ms ease'` + `_hover` /
   `_focusVisible` をそのまま拡張。新規パターン不要。
5. **hero motion**: 6 variant の各コンポーネントに mount 後の
   entrance（transform/clip-path のみ、opacity 不可）を
   `usePrefersReducedMotion` + `data-motion` で追加。
   `vocabulary.ts` の variant ごとに motion の有無・種類を
   宣言できるようにすると composition lint との整合が取りやすい。
6. **page transitions**: `getRouter()` に `defaultViewTransition` を
   立てる + `styles.css` に `::view-transition-*` の reduced-motion
   opt-out + `quality/browser-baseline.json` で `view-transitions` を
   guarded → features へ昇格（Baseline 状態・fallback・evidence 記述）
   + ADR。**これは正典・意思決定が先**。技術的には 1 オプションで済む。
7. **scroll-driven animations（`animation-timeline`）は採用しない**。
   Safari 対応が浅く guarded のままが妥当。progressive enhancement
   として後で検討する余地は残るが wave-4 の必須要件にはしない。

### 落とし穴（pitfalls）

- **CLS**: reveal / hero motion でレイアウトを動かさない
  （transform/opacity のみ、opacity は contrast スキャン問題で原則不可
  → transform + clip-path が安全）。SectionSpy が `visibility` で
  誤表示を防ぐ先例あり。
- **reduced-motion**: `check-reduced-motion.mjs` が `src/**` を走査する
  ため、**モーションを足した瞬間にゲートが発火する**。render-time
  opt-out（`usePrefersReducedMotion` or `reducedMotion` prop）と
  stylesheet opt-out（`data-motion` + `styles.css` ブロック）の
  **両方**が必須。片方だけでは fail。
- **SSR flash / hydration**: SSR で `opacity:0` / `transform` の
  初期非表示を出すと、JS 無効・低速回線でコンテンツが見えない /
  hydration mismatch の元。mount 後にのみ状態を変える設計にする
  （AnalyticsConsent の `mounted` パターン、SectionSpy の
  `visibility:hidden` パターンが手本）。
- **opacity アニメーション禁止**（panda.config.ts コメント）:
  axe color-contrast が「半透明の途中状態」を実違反として拾う。
  entrance は transform / clip-path のみ。
- **autoplay メディア禁止**: `check-a11y-video-caption.mjs` /
  reduced-motion ゲートが `<video autoplay>` を拒否。hero に動画を
  使う場合はポスター + 明示再生か `preload="none"` の静止扱いが必要。
- **scroll-behavior**: `styles.css` L368 で reduced-motion 時に
  `auto` 強制済み。smooth scroll を導入するなら同じ floor が効く。
- **view transitions の pseudo-element**: `::view-transition-*` は
  `*` セレクタの floor が届かない別ツリー。reduced-motion opt-out を
  別途書く必要あり。

## 7. 補足: Epic #1266 / wave 文脈

- `docs/visual/home-design-brief.md` は現行の motion 抑制方針を明記
  （L98-104: "minimal… no entry transitions, no parallax, no
  scroll-linked effects"、L199/L406: "No new motion"）。
  wave-4 アートディレクションがこの方針を**改訂するかどうか**が
  正典側の主要論点。技術的には上記の通り全て実現可能だが、
  「scroll-linked effects」を入れるなら `scroll-driven-animations`
  ではなく IO + class で実装する形になる。
- `docs/visual/hero-protagonist-vocabulary.md` + ADR-0028 が hero の
  情報キャラクター別 variant を規定済み。motion は variant の
  protagonist 性を壊さない範囲で各 variant に割り当てるのが自然。

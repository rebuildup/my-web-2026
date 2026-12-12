# ADR-0028: Hero protagonist vocabulary — 第一画面の主役を宣言可能にする

- Status: Accepted (2026-11-28)
- Issue: my-web-2026#1338（Epic #1266 第三波 / Issue A）
- 正本 spec: `docs/visual/hero-protagonist-vocabulary.md`
- Revises: ADR-0023 §3 の構成原語の適用範囲を hero 入口へ拡張する。
  ADR-0022 の C-1〜C-8・tone 語彙・rhythm 語彙・1024px measure は**維持**する。

## 1. 背景

第一波・第二波の統合候補キャプチャ（16 ルート × desktop/mobile ×
light/dark）で、情報構造は改善したが**ファーストビューの視覚印象は
before/after でほぼ同一**だった。原因はページ実装ではなく、
`PageHero`（Issue #1163）が全公開ページの入口を
`eyebrow → h1 → lede → aside` のテキストのみ構文に固定し、
その構文を `composition-lint` / `ui-contract` が契約として強制して
いたことにある（canon doc §2）。均質化は事故ではなく契約が強制する
状態だった。

## 2. 決定

### 2.1 Hero は「protagonist の語彙」であり、単一 primitive ではない

`PageHero` の props を肥大化させるのではなく、入口構成を
**variant の閉語彙**として再設計する
（`src/editorial/hero/vocabulary.ts`）:

| variant | protagonist | component |
| --- | --- | --- |
| `statement` | コピー自体 | `PageHero`（既存 consumer はそのまま有効） |
| `evidence-split` | メディア/エビデンス 7/12 + 最小コピー 5/12 | `EvidenceSplitHero` |
| `media-band` | `Breakout` による全幅メディア帯 | `MediaBandHero` |
| `data-led` | 全幅の index/データ台帳（slim header の下） | `DataLedHero` |
| `poster` | display typography（JA+EN 同段） | `PosterHero` |
| `field-tone` | 非 ground の `tone` surface | `FieldToneHero` |

コピー文法（eyebrow → h1 → lede → children）は `HeroCopy`
（`src/editorial/hero/copy.tsx`）に集約し、全 variant が共有する。
**grid・rhythm・token 体系は「構図の統一」から「一貫性を保った多様な
構図の土台」へ役割転換する** — 12-track grid は protagonist の位置・
尺・視線誘導を支える座標系であり、全ページが同じ構図を取る理由に
ならない。

`statement` は例外 variant である: コピー自体が protagonist の
ページ（contact・links・parked notice 等）に限り有効。ページが
メディア・データ・分類 field を持つのに `statement` を選ぶことは
レビュー findings であり、スタイルの好みではない（canon doc §3.2）。

### 2.2 「どの protagonist を宣言したか」を lint 可能にする

- `PageSection` に `hero?: HeroVariant` prop を追加し、
  `<section data-hero="…">` を出力する。variant component と
  `PageHero` は自ら設定し、手組み hero は prop を直接渡す。
- collector（`scripts/collect-composition.mjs`）は `data-hero` を
  `section.heroVariant` としてモデルに記録する。
- `quality/composition-contract.json` の各 route が
  `heroVariant` を宣言し、judge の新ルール **CL-14**
  （`hero-variant-declaration`、Blocking）が両者を比較する:
  - 宣言 route に hero section が無い → fail（fail-closed、CL-6 の
    hero floor と同じ規約）
  - hero が `data-hero` を出さない、または契約と異なる → fail
  - `media-band` / `evidence-split` は hero 内に mediaArea > 0 を要求
  - `field-tone` は非 ground surface を要求
  - `statement` に追加の構造要件はない — 「コピーが protagonist で
    あるべきか」は幾何ではなく L-C レビューの問い

### 2.3 既存 consumer の扱い

10 箇所の `PageHero` consumer は**変更しない**（本 Issue の範囲外）。
`PageHero` は `statement` variant として `data-hero="statement"` を
出力するようになり、既存ページは現行構図のまま契約上「statement を
宣言したページ」として lint される。非 statement variant への
ページ別移行は Issue B（グループ別）で行う — 本 ADR は移行を
強制せず、可能かつ検査可能にする。

`Container` の 1024px measure は維持する。media-band / field-tone
のような画面幅を超える構図は `Breakout`（viewport / wide）が既に
担っており、hero 専用の幅コンテキストは追加しない（canon doc §3.3
の検討結果: 既存原語で足りる）。

## 3. Consequences

### Positive

- ファーストビューの均質化という構造的原因を除去した: ページは
  自身の情報特性から protagonist を選べる。
- 「どの protagonist を宣言したか」が `data-hero` →
  `routes[].heroVariant` → CL-14 の経路で機械検査できる。
- コピー文法の共有により、variant 間で読み順・型の声・a11y
  （h1 landmark、aria-labelledby）が分岐しない。

### Negative / Trade-offs

- variant 数が増え、ページ作者の選択コストと学習コストが増える。
  layout-system.md §5.4b の対応表と「statement は例外」原則で緩和。
- `data-hero` を出さない手組み hero は CL-14 で fail する —
  既存の独自 hero（home / portfolio / dotfiles / design-system /
  commission）には本 Issue で宣言を追加済みだが、今後の手組み
  hero は `PageSection hero=` を忘れないことが契約になる。
- 「statement が protagonist として妥当か」は依然として人間/
  モデル評価（L-C）の領分であり、CL-14 は宣言と実描画の一致だけを
  保証する。

## 4. Re-evaluation triggers

- Issue B のページ適用で、いずれの variant にも素直に収まらない
  hero が複数発見された（語彙の不足）。
- CL-14 の誤検出・見逃しがレビューを阻害した。
- canon doc（`docs/visual/hero-protagonist-vocabulary.md`）の
  評価方法（§4）で第一波/第二波キャプチャとの比較が行われ、
  variant 設計の修正が必要になった。

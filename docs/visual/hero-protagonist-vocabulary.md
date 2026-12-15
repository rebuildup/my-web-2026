# ファーストビューの主役設計 — hero vocabulary 改訂（Issue #1266 第三波）

日付: 2026-11-28 追補 / 前提: `site-concept-2026.md`、`site-audit-2026-11-28.md`、`.tmp/1266-wave2` キャプチャ一式

## 1. 観測された問題

第一波・第二波の統合候補キャプチャ（16 ルート × desktop/mobile × light/dark）を横断比較した結果、**情報構造は改善したがファーストビューの視覚印象は before/after でほぼ同一**であることが確認された。

原因はページ実装の巧拙ではなく、**デザインシステムが全ページの入口を一つの構文に固定している**ことにある。

## 2. 根本原因の特定

### 2.1 PageHero primitive の単一構文

`src/editorial/primitives/blocks/PageHero.tsx`（ADR-0023 §3 で「全公開ページの入口構成」として制定）は props が `eyebrow / title / titleEn / description / asideLabel / aside / children` に閉じており、生成される構造は常に:

```
mono eyebrow → h1 (pageTitleFlush) → EN subtitle → muted lede (maxWidth 640px)
→ optional mono-labeled aside (右 4/12, bottom-aligned)
```

つまり**テキストだけの左寄せブロック**。メディア・色面・データ・図版を第一画面の主役に据える props が存在しない。`aside` はテキストパネル想定で、視覚的主役を載せる設計になっていない。

### 2.2 消費者の一極集中

PageHero の利用者は 10 箇所: `routes/tools.index`、`routes/stack`、`routes/now`、`routes/activity`、`keyboard`、`contact`、`about/LinksPage`、`about/AboutPage`、`home/current`。portfolio index と home は独自 hero を持つが、いずれも同じ「eyebrow + display title + lede」の文法の変奏に留まる。

### 2.3 周辺 primitive が変奏を封じる

- `PageSection` — `rhythm` は hero/body/feature/closing の 4 値、padding のみを変える。面の性格（色面・bleed・地の反転）は `tone` に限定され、hero での使用は契約上想定されていない
- `Container` — `maxWidth: 1024px` 固定。hero が画面幅いっぱいの構図（poster 型・full-bleed media）を取れない
- `SectionHeading` — `default` / `spread` の 2 variant のみ。セクション入口も全ページ同一文法
- 結果として「eyebrow → title → lede → aside」という**全ページ共通の第一画面テンプレート**が出来上がり、ページの個性は title 文字列の差に縮退する

### 2.4 契約としての均質化

ADR-0023 は「composition は共有、意味は各ページ」を理想としたが、実装は composition の**構文まで**共有してしまった。`composition-lint` / `ui-contract` はこの構文を検査対象としており、逸脱は契約違反として検出される — 均質化は事故ではなく**契約が強制する状態**である。

## 3. 設計方針（第三波）

### 3.1 グリッドの役割転換

12-track grid・1024px measure・rhythm 体系は**維持**するが、その役割を「構図の統一」から「**一貫性を保った多様な構図の土台**」へ転換する。grid は protagonist の位置・尺・視線誘導を支える座標系であり、全ページが同じ構図を取る理由にはならない。

### 3.2 Hero vocabulary の拡張

`PageHero` を単一 primitive のまま props を肥大化させるのではなく、**入口構成の語彙（variants）**として再設計する。各 variant は「そのページの主役が何か」から選ばれる:

| variant（仮） | 主役 | 適合ページ例 |
|---|---|---|
| `evidence-split` | 大媒体 + 最小限のコピー | portfolio index、作品性の高い project |
| `media-band` | 全幅/大判メディア帯 + 重ねるコピー | home（Selected Works への導線）、tools index |
| `data-led` | 数値・index・一覧が主役、コピーは従 | /stack、/now、/activity |
| `poster` | display typography そのものが図像（大きな和文・EN の組版） | /about、/design-system |
| `field-tone` | 分類色面が第一印象を担う帯 | facet を持つ index、/commission |
| `statement` | 現行 PageHero の正当な継承（コピー自体が主役のページのみ） | /contact、/links 等 |

variant の選択はページの情報特性から行い、全ページ一律ではない。「statement 以外を使うことが既定、statement は例外として根拠を記録する」が原則。

### 3.3 契約の改訂

- `composition-lint` / `ui-contract`: hero variant を構成語彙として登録し、「ページがどの protagonist を宣言したか」を lint 可能にする
- ADR-0023 の改訂（または後続 ADR）: PageHero の単一構文強制を廃止し、hero vocabulary + per-page protagonist 宣言へ
- `Container`: hero 帯が 1024px を超える構図（media-band / field-tone）を取れるよう、hero 専用の幅コンテキストを検討（body は 1024px 維持）

### 3.4 ページ別 protagonist（初期案、詳細は個別 Issue）

| route | 第一画面の主役 |
|---|---|
| `/` | positioning statement + Selected Works への media 導線（現行 hero の延長で evidence を前に出す） |
| `/portfolio` | Selected Works の大媒体（evidence-split） |
| `/portfolio/$slug` | case study media-led（第一波で実装済み、波及確認） |
| `/about` | 人物像を伝える portrait/poster 的構成 |
| `/now` | いま動いている作品の roster（data-led、focus band の媒体化） |
| `/stack` | 工程の全体像を示す図版/一覧（data-led） |
| `/activity` | 最新ハイライトの編集面（data-led + media） |
| `/tools` | tool 群の媒体カタログ（media-band） |
| `/keyboard` `/projects/dotfiles` | 各ツール/プロジェクト固有の図版主役 |
| `/contact` `/links` `/commission` `/design-system` | ページ特性に応じ statement / field-tone を個別判断 |

## 4. 評価方法

- `.tmp/1266-wave2` の before/after を**比較基準として保持**。第三波の候補は同一 capture matrix（16 ルート × 4 条件、first-view + full-page）で取得し、同一条件のコンタクトシートを共有する
- 合格の目安: ファーストビューだけを見て「どのページか」「そのページの主役は何か」が視覚的に判別できること。hero が全ページで同じ構文をしていた状態の解消
- agy 包括レビューは quota 復帰後、`.tmp/wave2-review/spec-site.md` を第三波候補へ適用

## 5. 分解

- Issue A: editorial — hero vocabulary（variant 群）と契約改訂の設計・実装
- Issue B: ページ別 protagonist の適用（グループ別に分解）
- Issue C: `/tools/*/app/*` が dev server で 404（`/tools/color-palette` 空白 iframe の原因）— dist 未ビルド時の dev 配信経路の整備

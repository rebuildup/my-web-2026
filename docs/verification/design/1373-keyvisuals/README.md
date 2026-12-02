# Issue #1373 — Key Visual Production 比較 README

PRE-WEB ビジュアル制作フェーズの成果物。**実装ではなく比較用の制作物**。
各方向は HTML ソース + PNG（headless Chrome 撮影）で構成され、HTML を編集すれば再現できる。

## 成果物一覧

| Direction | Key Visual (1920×1080) | Styleframe | Storyboard | HTML ソース |
|---|---|---|---|---|
| **H-A home-publish-poster** | `home-publish-poster/keyvisual.png` | `home-publish-poster/styleframe.png` (1440×3269) | `home-publish-poster/storyboard.png` (1560×3253) | `home-publish-poster/*.html` |
| **H-B home-sprite-field** | `home-sprite-field/keyvisual.png` | `home-sprite-field/styleframe.png` (1440×3765) | `home-sprite-field/storyboard.png` (1560×3133) | `home-sprite-field/*.html` |
| **P-A portfolio-ledger-plates** | `portfolio-ledger-plates/keyvisual.png` | `portfolio-ledger-plates/styleframe.png` (1440×4573) | `portfolio-ledger-plates/storyboard.png` (1560×3133) | `portfolio-ledger-plates/*.html` |
| **P-B portfolio-dark-gallery** | `portfolio-dark-gallery/keyvisual.png` | `portfolio-dark-gallery/styleframe.png` (1440×4389) | `portfolio-dark-gallery/storyboard.png` (1560×3341) | `portfolio-dark-gallery/*.html` |

共有素材: `_assets/`（covers, tool-previews, melty, works, sitemark.svg, fonts, ornaments）

## 比較表

| 軸 | H-A ポスター | H-B スプライト・フィールド | P-A 目録プレート | P-B 展示ケース |
|---|---|---|---|---|
| **構図** | 巨大 SiteMark + 日輪 + レジストレーション。第一画面の視覚的強度は最高。主役が「サイトの表紙」として明確 | 縦書き大見出し + 散らばるプレート + Melty。情報密度が高く「フィールド感」があるが、主役の一点集中は弱い | 巨大「PORTFOLIO」タイポ + featured plate + ledger。目録としての構造が一目で分かる | 「展示中の74枚」+ スポットライト featured。展示室の比喩が強く、没入感がある |
| **素材統合** | SiteMark・日輪・装飾・作品スラッグが「一枚のポスター」として統合。素材が「飾り」ではなく「図像の部品」 | covers・previews・Melty・生成テクスチャが「物」として配置。統合は良いが「散らばり」の秩序が要検証 | プレート + № + facet + 年で統一文法。素材は「目録の項目」として機能 | covers が「展示物」として機能。film strip は動画作品の比喩として独自 |
| **モーション含意** | ティッカー・パララックス不要。静止画として完成度が高い。動きは「ほぼ不要」な設計 | parallax（背景遅く・プレート速く）+ marquee + Melty の idle アニメ。動きが物語を補強 | スクロール = ページをめくる。動きは最小限で、静的な「帳簿」の信頼性を優先 | spotlight のゆっくりした変化・film strip の送り。展示室の「歩く」感覚をスクロールで再現可能 |
| **web 実現性** | 高い。SVG/CSS のみ。パフォーマンス影響ほぼなし | 中〜高。CSS animation + transform。prefers-reduced-motion 対応必須 | 高い。グリッド + 罫線 + mono タイポ。№ 採番ロジックが必要 | 中。spotlight は CSS のみで可能。film strip は flex + 背景画像 |
| **サイトとの整合** | editorial 言語と完全一致。brand.500・mono・Zen Kaku Gothic をそのまま使用 | charcoal ground・facet 色・Melty を大胆に使用。dark ground は新規性があるが、editorial の「paper ground」原則からは逸脱 | paper ground・mono・facet ドット。最も保守的で既存言語との親和性が最高 | charcoal ground・hairline・sky アクセント。dark ground は editorial にないが、semantic-tokens に charcoal が既にあるため実装可能 |

## 推奨（暫定）

- **Home**: H-A（ポスター）を第一候補。第一画面の「一枚絵」としての完成度が最も高く、web 実装も最も容易。H-B は「動きのある版」として比較対象に残す
- **Portfolio**: P-A（目録プレート）を第一候補。74 件の量を「密度」で見せる構造が index の目的に最も合致。P-B は「featured の演出」として部分的に採用可能（dark gallery の spotlight を featured plate に応用）

## 却下した方向（記録）

詳細は `docs/visual/keyvisual-production-2026.md` §6。要約:

- 3 カラムカードグリッド（PR #1372 と同じ問題）
- 全画面動画ヒーロー（作品の証拠性を犠牲にする）
- Brutalist / 端末風（creator の多面性を狭める）
- 手描きイラスト風（Melty に吸収される）
- 新聞/雑誌風タイポグラフィ（日付・号数の嘘をつく）

## 再現方法

```bash
# リポジトリルートで
python3 -m http.server 8791
# ブラウザで http://localhost:8791/docs/verification/design/1373-keyvisuals/<direction>/<file>.html
# または headless Chrome:
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1920,1080 --screenshot=out.png \
  "http://localhost:8791/docs/verification/design/1373-keyvisuals/<direction>/keyvisual.html"
```

フォントは `_assets/fonts/fonts.css` で Zen Kaku Gothic New / Noto Sans JP を self-host。mono は OS フォールバック（JetBrains Mono woff2 は未同梱）。

## 素材の出自

- `_assets/covers/`: `rebuildup.dev/media/<r2Key>` から取得した公開作品カバー（本人作品、商用利用可）
- `_assets/tool-previews/`: `public/tool-previews/*.webp` のコピー
- `_assets/melty/`: `public/pets/melty/*.webp` からフレーム抽出（idle-strip は既存コマの連結 = derivative）
- `_assets/works/`: `public/github-profile/works/*.webp` のコピー
- `_assets/sitemark.svg`: `src/home/mark.tsx` のパスをそのまま SVG 化
- `_assets/ornaments/`: PIL で生成（halftone, grain, perf, hatch）
- `_assets/fonts/`: `public/fonts/` の woff2 をコピー

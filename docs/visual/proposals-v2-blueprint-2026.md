# #1266 — v2 制作 blueprint（2026-12-02 改訂）

§9 差し戻しを受けた新制作方針。G/H/I・D/E/F の scoped skin 案は比較資料として保持し、候補に数えない。

## 制作原則（正本 §1–§3 の具体化）

- **CSS スキンではなく実装**: 案ごとに route 層で異なる React 構成（scene component / layout / 素材 pipeline）を持つ。`data-proposal` + `proposal.css` の外観差し替えのみの案は不合格。
- **素材加工を実施**: 実素材の抽出・切り抜き・合成・再構成を行い、加工済み資産（静止画・SVG・canvas 素材）を repo に commit する。cover のそのまま配置は不可。
- **キャラクターに役割**: Melty（`public/pets/melty/` 8 poses）と SiteMark（`src/home/mark.tsx`）を各案の体験内で動かす。置物化しない。
- **時間的演出**: scroll 連動の連続的構図変化・場面転換・状態変化を実装。単発 fade/slide 不可。
- **視覚批評ループ**: 視覚入力可能なレビュー手段を制作・批評に組み込む。機械検査と美的判定を分離。

## 素材棚卸し（確認済み）

| 素材 | 場所 | 加工候補 |
| --- | --- | --- |
| Melty sprite 8 poses | `public/pets/melty/*.webp` | ポーズ切替・吹き出し合成・シーン配置の新規作画 |
| SiteMark | `src/home/mark.tsx` | 案ごとの役割設計（印章/標識/案内等） |
| tool previews | `public/tool-previews/*.webp` 15枚 | 実物 UI の切り抜き・再構成・モックアップ合成 |
| portfolio covers/media | portfolio obligation → R2/works.json | 媒体別トリミング・連結・フィルム化 |
| github-profile works | `public/github-profile/works/*.webp` | 一覧壁・タイムライン化 |
| 映像作品 | portfolio media（reel 等） | **フレーム抽出（ffmpeg）→ コマ割り/フィルム素材として commit** |
| フォント | `public/fonts/` | 案別タイポグラフィ設計 |

## 3案コンセプト（構造・時間・空間で複数軸差）

### J — SCREENING ROOM（試写室）
- **比喩**: 映像作品を「上映」する空間。作品=プログラム、閲覧=試写。
- **構造**: Portfolio index は上映スケジュール表（時刻割）ではなく「現在上映中/次回上映」の劇場型キュレーション。detail はフィルム・ストリップ状のシーン分割。
- **時間**: scroll = 上映進行。作品フレームが抽出画像として横断移動し、章ごとに「場面転換」（カット的な構図変化）。
- **素材加工**: reel/映像作品から ffmpeg で代表フレームを抽出し `img/v2/j-frames/` に commit。tool preview は「再生中モニタ」枠に合成。
- **キャラ**: Melty = 映写技師/案内。ポーズで「次の作品」「上映中」を示す。

### K — FIELD NOTES（観察帖）
- **比喩**: 制作過程を「採集・記録」するフィールドノート。作品=標本ではなく「観察エントリ」。
- **構造**: 時系列が主軸。Activity/Now/Stack を「日付見出し+観察カード」の一貫した日誌文法で再構成。Portfolio は「分類棚」ではなく「観察対象リスト→詳細で標本シート（図版+注記+測定値）」。
- **時間**: scroll = 日誌を遡る/進む。各エントリが「採取日→観察→考察」の3拍子で展開。sticky な日付目盛が進行を示す。
- **素材加工**: 作業途中の tool preview・github-profile works を「採取物」として切り抜き・注釈（手書き風 SVG マーク・測定線）合成。フォントは等幅+手書きの二層。
- **キャラ**: Melty = フィールド調査員。吹き出しで「今日の観察」を語る。

### L — WORKSHOP FLOOR（作業場の床）
- **比喩**: 机の上に作品・工具・メモが広がる物理的なワークショップ。閲覧=手に取って見る。
- **構造**: 平面ではなく**傾斜した床面（isometric/tilted plane）**に要素を配置。hero は机上の「今日の仕事」ジオラマ。各 route は同じ床の別エリア（棚/工具箱/掲示板/来客カウンター）。
- **時間**: scroll = カメラが床の上を滑走。要素が手前に「持ち上がる」parallax と、ホバーで「手に取る」tilt/lift。
- **素材加工**: tool previews・works covers を「紙片/写真/工具」として切り抜き、影・テープ・ピン留めの合成 SVG/CSS を commit。床の目盛・方眼は生成グラフィック。
- **キャラ**: Melty = 作業場の常駐者。棚から出てくる/道具を持つポーズ遷移。

## 実装方式（案共通の骨格、表現は案別）

- 候補ごとに `src/routes` 配下の page composition を分岐する仕組みを新設（`data-proposal` 検出 → 案別 scene component を render）。既存 primitive/トークンは機能・a11y 契約の範囲で再利用するが、構図・DOM・素材は案固有。
- 加工資産は `img/v2/<proposal>/` に commit（ffmpeg 抽出フレーム、合成 SVG、切り抜き webp）。
- 検証は既存資産を再利用: axe/geometry/dynamic-route/perf/interaction の各 audit を v2 にも適用。

## 未解決（制作開始前に確認）

- **視覚批評の実行手段**: 実行エージェントは画像入力非対応。視覚入力可能なレビュー経路（owner 実見 / 利用可能なローカル vision 手段）の確保が AC-08 の前提。機械検査のみで美的合格を主張しない。

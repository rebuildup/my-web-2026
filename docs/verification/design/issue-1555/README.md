# Issue #1555 — Design Verification Screenshots

PC(1280px) / SP(390px) の Before / After / Home 並置スクショ。
ラウンド4 (構成再設計, PR #1584 comment 「## 構成再設計 再提出 (ラウンド4)」) の再取得分。

## Files

- `before-about-*.png` — `main` の /about（改修前）。main の /about 最終変更
  (00b04d826, Issue #1562) は前回撮影より前のため再利用。
- `after-about-pc1280.png` / `after-about-sp390.png` — ラウンド4再設計後の /about 実寸フルページ。
- `composite-about-pc1280.png` / `composite-about-sp390.png` — Before(main) / After(1555) / Home 並置。
- `after-about-expanded-*.png` / `composite-about-career-expanded-*.png` — 経歴「詳しく見る」展開状態（既存監査条件）。
- `after-home-*.png` — Home 参照（同一ワークツリー・同一データで撮影）。

## Round-4 composition

- 人物導入を主役に: breadcrumb 直下にカードを置かず、Home hero と同じ地（canvas）
  に portrait + handle + 名前(h1) + 所属 + lead + 制作領域行 + SNS をひとまとまりで直置き。
- 白面はページに 1 面（スキル面）+ 作品カバー（メディア面）のみ。
  スキル面の中に Web/映像/ツール の 3 領域（箱でなく列/行）+ 48 アイコン 2 分類行を連続配置。
- 経歴（軸線タイムライン・現在地・予定・詳細展開）と制作物（1 大 + 2 小の非対称グリッド）
  は地に直置き。余白は 3 階層（hero→スキル 8/10、章間 10/16、群内 2–4）。

## Capture conditions

3 サーバーとも `MY_WEB_2026_DATA_SOURCE=local` + 本番公開データ
（rebuildup.dev 公開 index 由来: 73 project / 160 メディアオブジェクト）を
シードしたローカル D1 / R2 — 同一データ・同意条件。撮影スクリプトは全 img を
強制 eager ロード + `naturalWidth > 0` 検証をパスしてから撮影する
（/about 52/52, Home 74/74 画像 OK を各回出力）。PNG の文字切れ・異常折返しも
目視点検済み。ローカル環境のため Reactions ウィジェットは無効化表示になる
（本番では動作）。

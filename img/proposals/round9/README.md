# round9 — disclosure marker の案別化

head: A `b3124d3a` / B `5e26802e` / C `23fa66fb`

`Disclosure`（`<details>`/`<summary>` プリミティブ）のマーカーを UA 既定三角から
案別マーカーへ変更。activity 年別アーカイブ・stack・keyboard・dotfiles・
privacy notice など全 disclosure surface に適用。

| 案 | closed | open |
|---|---|---|
| A poster-plate | 版合わせ正方形（罫線のみ） | 45°回転 + 墨色充填の菱形（登録マーク） |
| B field-ledger | `+`（mono） | `−`（mono）— 測量ステーションの開閉 |
| C the-venue | 円（罫線のみ） | 墨色充填の円 — 展示室の灯り |

キャプチャ: `a-disclosure-marker.webp` / `b-disclosure-marker.webp` /
`c-disclosure-marker.webp`（/activity の open 状態 details を要素撮影）。

技術メモ: `summary::before` の `background-color` が computed transparent に
なる挙動を確認したため、充填表現は `box-shadow: inset 0 0 0 1em
{colors.text.default}` で実装。transform / border-color / content swap は
通常通り適用されることを Playwright computed style で実測済み。

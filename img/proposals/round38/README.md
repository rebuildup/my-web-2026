# round38 — video detail page VL + marginalia/CJK 修正（追加39）

対象: `/portfolio/yukikate`（YouTube facade を hero media に持つ
case detail）first-viewport 1440×900。VL: A 6 / B 7 / C 5
（mistral-large-4）。

## 対応した実欠陥

- **video facade の無ラベル空白ブロック ×3**（A `aff16956` /
  B `167df621` / C `d4333c01`）: lazy iframe が透過のまま
  YouTube player を待つ間、または embed がブロックされた場合に
  無地の灰色 16:9 が「壊れた画像」に見えた。frame 裏に
  `▶ VIDEO — YOUTUBE` の mono plate を敷設（iframe が上層、
  読み込み後は player が覆う）。DOM 実測: label 描画、
  elementFromPoint=IFRAME で上位維持。
- **A station marginalia の実衝突 ×2**（A `3f3acf05`）:
  `D.00 — CASE` / `P.00 — INDEX` が hero 最初の行
  （back-link / h1）に 38–47px 重なって印字されていた
  （DOM 実測 ox>4,oy>4）。station は section top+48px に
   hang し label 帯は ~+60px まで、hero の content は
  padding 40px で開始 → 衝突。detail hero は
  paddingBlockStart lg:16（64px）に、portfolio list hero は
  paddingBlockStart lg:16 追加。全14ルートの station×本文
  overlap sweep で 0 件を確認。
- **C h1 の CJK 語中分割**（C `b629de2c`）: 4fr copy column
  (~307px) に display size (64px) の CJK case title が入り
  「二次創/作】雪稈/文字pv」と orphan break。h1 を Split の
  上の full-measure row へ移動 → **1行** (y487)。media は
  y624–932 で fold 内 308px 確保。`keep-all` も併用したが
  run 全体が column を超えるため break は不可避 — full
  measure が本質的解決。

## 検証済み・対応不要

- consent banner（#1374 契約上の trade-off）
- ticker の partial glyph（marquee 仕様、intentional）
- "RIGHTS REVIEW clipped"（fold 下端の通常クロップ、in-flow）
- Melty mascot の media 重なり（actor grammar、意図的）
- "CASE PLAN wireframe"（venue plan は意図的スケッチ表現）

## head 対応

- A `1266-proposal-a` @ `3f3acf05`
- B `1266-proposal-b` @ `167df621`
- C `1266-proposal-c` @ `b629de2c`

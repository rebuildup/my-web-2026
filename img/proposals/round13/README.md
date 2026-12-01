# round13 — /portfolio + /about VL review → findability fixes

head at capture: A `77abdf1a` / B `1a30cf23` / C `095711fd`

first-viewport VL review (mistral-large-4) of `/portfolio` ×3 と
`/about` ×3。

## /portfolio — 「作品が fold に無い」指摘への対応

- **B `1a30cf23`**: P.00 hero の filter 群直下に SPECIMEN №001
  ストリップ（選出作品の cover + 題名 + リンク）を追加。
  初出 work link が y1281 → **y807**（fold 内）。
- **C `095711fd`**: G.00 Entrance hero に FEATURED — SPECIMEN 01
  ピル（pill grammar）を追加。初出 work link y1229 → **y782**。
- **A `77abdf1a`**: featured plate は既に fold 内（y462）。
  VL 指摘の実欠陥「est. 2024 —」縦 marginalia が intro 段落に
  重なっていた（x523–544 × 段落 x96–716）→ 左マージンへ移動
  （x32–53、衝突 0 を実測）。
- B/C の GALLERY/ARCHIVE ウォーターマーク opacity 0.05 → 0.035
  （本文可読性）。

## /about — 全指摘が誤検出/意図的と判定

- A「Yuske Kimura」typo → DOM 実測 "Yusuke Kimura" 正常（glyph 誤読）
- B「broken-image icon」→ requestfailed 0・全 img naturalWidth>0
  （MeltyActor sprite の誤認）
- B「stray 1.00」→ 該当要素なし
- C「PIECE 01 clipped」→ 該当要素なし（doorPlate の誤認、前回同様）
- consent chip / mascot / floor-plan micro labels = 仕様必須・計器 idiom

`*-portfolio-fv.webp` 3 点追加。

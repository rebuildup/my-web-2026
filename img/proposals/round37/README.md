# round37 — portfolio detail fold compression (追加38)

対象: `/portfolio/kosen-fes-2025` first-viewport (1440×900)。

round36 VL 初レビュー (A 7 / B 6 / C 5) の指摘「hero media が
fold 下端で切断」「C は chrome stack が fold の ~45% を占有」
への対応。計測により hero padding (PageSection rhythm=hero,
base16/lg32 = 128px) が主因と特定。

## 変更

- **A `78f2c312`**: heroSection paddingBlock 12→10、plate wrap
  marginTop 6→4。img y451→435、h1 y496→484。
- **B `14d4f726`**: PageSection に `paddingBlock` prop 追加
  （RHYTHM_PADDING を決定論的に override — className 追加は
  Panda 生成順で競合し C で効かなかった）。detail hero に
  `{base:'10', lg:'14'}`。img y629→557、h1 y608→536、
  **img 全体が fold 内** (557–886)。
- **C `f8a72207` + `122df9c7`**: 同 prop + detail hero を
  `Split` (copy 4fr / vitrine 8fr) 化し h1 を fold 内へ
  (y1099→500)。さらに vitrine 内 `8fr 4fr` grid が
  DidacticLabel の min-content (`PIECE — KOSEN-FES-2025`)
  で media track を ~300px に圧縮していた実欠陥を発見
  （DOM 実測 gridCols 300px/207px）→ 単列化し label を
  piece の下に file。img 300×230 → **547×420** (y533–953)。

## VL 再レビュー (pixtral-12b / mistral-large-4)

- pixtral-12b: A 6 / B 7 / C 6（小モデルで誤読多め:
  「QR code」「sidebar」等は DOM 上存在しない要素）
- mistral-large-4 (C): **6/10**（前回 5）— 「page title in
  fold, legible」と明記。残指摘: consent banner（#1374
  契約上の trade-off）、ticker の partial glyph（marquee
  仕様）、CASE PLAN wireframe 読み。

## head 対応

- A `1266-proposal-a` @ `78f2c312`
- B `1266-proposal-b` @ `14d4f726`
- C `1266-proposal-c` @ `122df9c7`

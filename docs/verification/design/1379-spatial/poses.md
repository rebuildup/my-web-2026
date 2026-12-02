# Issue #1379 — Melty 新規ポーズ研究

PR #1373 の `_assets/melty/`（idle / look×4 / run×2 / wave、各 1–2 コマ）を素材に、
**既存コマの再配列**と**幾何変形（squash & stretch）**だけで新しい読みのポーズを作った。
新規作画はしていない — 「既存スプライト資産の組み合わせでどこまで表現できるか」の検証が目的。

生成物はすべて `1379-spatial/_assets/*-strip.webp`（RGBA、192×208/コマ、背景透過）。
再生成は `tools/` ではなく下記レシピの通り PIL ワンライナーで可能。

## 既存コマの再パック（strip 化）

| strip | コマ列 | 用途 |
|---|---|---|
| `idle2-strip` | idle-f0 → idle-f1 | 横断・待機の基本ループ（既存 idle-strip は 6 コマあるが本検証では 2 コマ版を使用） |
| `look-strip` | look-up → look-right → look-down → look-left | 視線が一周する「見回し」。ポスター方向の登場モーション |
| `run-left-strip` / `run-right-strip` | 各 f0 → f1 | 左右走行。field-ledger のフィールド横断 |
| `wave-strip` | waving-f0 → waving-f1 | 手を振る。締めの挨拶・完成モーション |

## 新規ポーズ（合成・再配列）

### 1. `peek-strip` — 「ちら見」
look-left-f0 → idle-f0 → look-right-f0 → idle-f1

- **読み**: じっとしていた Melty が左右を窺う。制作途中の「確認する」仕草。
- **狙い**: look 系が単発 f0 しかないため、idle を挟んで「見て→戻る」のリズムを作る。
  gaze loop（look-strip）とは別に、**間のある**視線運動が欲しかった。
- **使用箇所**: poster-plate の ledger 行 reveal の合間、作品プレートの脇。
- **作画メモ**: 手描き版では「首だけが先に動き、体は idle のまま」の 2 段動作が必要。
  現状はコマ差し替えで首の動きだけが変わるので、体の保持は既に成立している。

### 2. `dash-turn-strip` — 「U ターン」
run-right-f0 → run-right-f1 → run-left-f0 → run-left-f1

- **読み**: 右へ走った Melty がその場で反転して左へ走り出す。
- **狙い**: run-left / run-right は別アニメとして存在するが、**連結すると「方向転換」が読める**。
  フィールドを往復する導線モチーフに使える。
- **使用箇所**: field-ledger の横断モーション（m3）、フィールドの境界を越える瞬間。
- **作画メモ**: 現状は脚の位相がそのまま切り替わるため「瞬間移動っぽさ」が残る。
  本実装で採用するなら中間に 1–2 コマの「踏ん張り（両足接地）」を追加したい。

### 3. `celebrate-strip` — 「完了の一拍」
waving-f0 → waving-f1 → waving-f0 → idle-f0

- **読み**: 手を振って、もう一度振って、静まる。
- **狙い**: wave は 2 コマしかなくループが単調。waving を 3 回分敷いて idle 着地にすることで
  「作業完了 → ほっとする」終端の読みを作る。
- **使用箇所**: 両方向のフッター近傍、モーションスタディの締め。
- **作画メモ**: 着地コマ（idle-f0）との差分が大きい（腕の角度）ので、
  実装時は最後の waving→idle を 200ms かけて crossfade すると破綻しない。

### 4. `hop-strip` — 「跳躍」（squash & stretch）
idle-f1(squash 0.86) → idle-f0 → idle-f0(stretch 1.16) → run-right-f0

- **読み**: 潰れて→伸びて→走り出す。ジャンプの予備動作〜発射。
- **狙い**: 新規コマを描かずに**スクワッシュ&ストレッチ**で跳躍の予備動作を捻出。
  全フレームを高さ 208 のキャンバス下端揃えで再配置し、接地線を維持。
- **使用箇所**: field-ledger のフィールド bleed を越える瞬間、poster-plate のプレート pin 時。
- **作画メモ**: 縦だけのスケールなので横に潰れない。1.16 倍は顔がやや縦長になるが
  「伸びている」範囲内。0.86 の潰れコマは足元が浮いて見えるため、実装では
  y 方向に 4–6px 落として接地感を足すとよい。

### 5. `hover-strip` — 「ふわふわ」（微小 squash）
idle-f0(squash 0.94) → idle-f1 → idle-f1(stretch 1.05) → idle-f0

- **読み**: 呼吸するようにごく僅かに伸縮する待機。
- **狙い**: idle の 2 コマループは「点滅」に近い。微小な squash 差を挟むことで
  「静かに息をしている」質感に変える。ループ長は同じ 4 コマ。
- **使用箇所**: 両方向の待機ポジション全般。動きを抑えたい箇所の代替ループ。
- **作画メモ**: 0.94/1.05 は知覚閾値ギリギリ。実機では 0.92/1.08 まで振っても
  「ぷるん」と読める範囲。それ以上は squash ではなく新規コマが必要。

## 却下・保留

- **spin / backflip**: 回転系コマが存在せず、既存フレームの回転合成はメッシュ感が出て却下。
- **sleep**: idle の顔に「眠そう」な差分がないため保留。新規作画が必要。
- **carry / hold**: 小物を持つポーズは全く別物になるため本フェーズ対象外。

## 再生成レシピ（抜粋）

```python
from PIL import Image
src='1373-keyvisuals/_assets/melty/'
F={n:Image.open(src+n+'.webp').convert('RGBA') for n in
   ['idle-f0','idle-f1','look-left-f0','look-right-f0',
    'running-left-f0','running-left-f1','running-right-f0','running-right-f1',
    'waving-f0','waving-f1']}
def sq(im, sy):  # 下端揃え squash
    w,h=im.size; r=im.resize((w,int(h*sy)), Image.LANCZOS)
    c=Image.new('RGBA',(w,208)); c.paste(r,(0,208-r.size[1]),r); return c
def strip(name, frames):
    s=Image.new('RGBA',(192*len(frames),208))
    for i,f in enumerate(frames): s.paste(f,(i*192,0),f)
    s.save(f'1379-spatial/_assets/{name}-strip.webp')
```

# ADR-0028: GitHub プロフィール SVG の render-contract 世代識別

- Status: Accepted (2026-11-28)
- Issue: my-web-2026#1451
- 関連: ADR-0027（配信面分割）、Issue #1331（ingest 時 SVG 事前生成）、
  Issue #1254（post-deploy smoke）

## 1. 背景

v0.21.0 リリース後、公開 README のプロフィール画像が旧デザインの
まま見えるという報告を受けて origin / R2 / Camo / README の各段を
実測した。origin は現行 0.21.0 を配信しており、Camo の差分は
presence テキストの数分の遅延のみで、旧レンダー世代の滞留は
確認されなかった。

しかし構造的な欠陥は残っていた。`rendered.ts` が R2 に保存する
SVG には**描画世代を識別する情報が一切ない**。HTTP 200・
`image/svg+xml`・`<svg>` 含有・byte floor を全て通過する
「旧レンダラーが生成した正常な SVG」を、新リリースが検知する
手段がなかった。snapshot 同期成功と画像更新成功を区別する
契約もなく、post-deploy smoke は HTTP 200 の確認に留まっていた。

## 2. 決定

### 2.1 世代識別は SVG root の `data-render-contract` 属性

README 埋め込み対象 surface（identity / vitals / top-languages /
activity-map / stack / presence）の renderer は、root `<svg>` に
`data-render-contract="<generation>"` を出力する。

`<generation>` は `src/http/github-profile/render-contract.json`
にコミットされる値で、`scripts/build-github-profile-render-contract.mjs`
が「その surface の SVG bytes を変え得るソースファイル」の
sha256 fingerprint から決定的に導出する。入力集合は手書きの
列挙ではなく監査付きである: byte 生成 entry point
（bands / model / presence / snapshot-reads / stack /
stats-source）の推移的 import closure を script が走査し、
fingerprint 入力にも documented exclusion にも属さない
到達ファイルがあれば `--check` が失敗する。type-only edge は
compile 時に消えるため closure から除外し、works 専用の
notion snapshot 連鎖のように README surface の bytes に
届かない部分木は justification 付きで exclusion に記録する。
到達不能になった exclusion も失敗対象なので、境界の記述が
陳腐化したまま残ることはない。`render-contract.ts` 自体も
入力に含め、アルゴリズム変更も世代を進める。compat surface
（`/profile` `/card` `/status` `/now` `/activity` `/current`）
は entry point に含めず、それらの変更で README surface の
世代は進まない。

### 2.2 データ鮮度と描画契約鮮度は別信号

- **データ鮮度**: 従来どおり `fresh-until` customMetadata・
snapshot row・`snapshot-health` が担う。今回の変更は触れない。
- **描画契約鮮度**: marker が担う。`readRenderedSurface` は
  marker が現行 generation と一致しない object を **miss**
  として扱う（旧世代・marker 無しの両方）。GET は live render
  で現行世代を即返し、次回 ingest が `put` で上書きする。
  `refreshRenderedSurfaces` は marker を欠く render 結果を
  保存しない（put 前に検査）。

### 2.3 キャッシュ更新は URL versioning ではなく miss → 上書き

README の画像 URL は変更しない。契約変更時の流れ:

1. 新 Worker が live render で新世代 marker 付き SVG を返す
   （origin / Worker cache は `s-maxage=300` で最長 5 分で追従）。
2. 旧世代 R2 object は `readRenderedSurface` で miss → live
   fallback に落ちるため、**古い bytes が origin から
   配信され続けることはない**。
3. 次回 snapshot ingest が同じ決定的 key を新世代 bytes で
   上書きする。
4. static `/github-profile/stack/*.svg` は build 時生成物なので、
   renderer 変更と同じ commit で再生成される。
5. Camo は origin の `Cache-Control` をそのまま proxy 応答に
   引き継ぐ（実測: camo 応答の `cache-control` が origin 値と
   一致し、`age` header で cache 滞留が観測できる）。

**キャッシュ時間の実測値（保証ではなく観測）**: API surface は
`max-age=300, s-maxage=300` なので、edge・Camo を合わせても
旧世代の滞留は最長 ~10 分程度で自己修復する。static stack
SVG は `_headers` の `/github-profile/*` rule により
`max-age=86400` であり、**Camo は最大 ~24 時間旧世代を
配信し続け得る**（deploy 直後の camo `age` が既に数時間
進んでいることを実測済み）。`_headers` は複数 match rule の
header を comma 結合するため、`/github-profile/stack/*`
だけに短い TTL を与える override は書けない
（`Cache-Control` の重複は不正な合成値になる）。

**旧世代が残った場合の復旧経路**:

- API surface: TTL 満了（~10 分）を待って post-deploy smoke を
  再実行する。自然治癒し、操作は不要。
- static stack SVG: camo cache の `max-age=86400` 満了（最長
  ~24 時間）を待って smoke を再実行する。自然治癒するが
  遅い。緊急に収束させる必要がある場合の選択肢は次項。
- 我々側から Camo entry を purge する手段はない
  （Camo の `PURGE` は GitHub 内部向けで、Cloudflare の
  cache purge は Camo の cache に届かない）。

**generation-scoped URL versioning（選択肢・未採用）**:

README の画像 URL に `?v=<generation>` を付ける方式。Camo の
cache key は proxy 対象 URL 全体なので、query が変われば
新規 cache entry として即座に origin を取りに行き、旧
generation の滞留を構造的にゼロにできる。render-contract
世代が進んだ時だけ README（rebuildup/rebuildup）側の URL を
更新する運用になり、通常の閲覧・データ同期では cache 効率を
維持できる。ただし README が別 repository であり、世代更新の
たびに cross-repo の URL bump が必要になる。現時点では
「bounded な ~24h の自然治癒 + smoke 再実行」を recovery
path とし、繰り返し問題になる場合にこの versioning を採用
する判断を残す。

### 2.4 検証の 3 層

- **fast gate**: `profile:render-contract:check`（JSON fingerprint
  と入力の一致）と `profile:stack-svg:check`（committed static
  SVG が現行 renderer と byte 一致）を `gates.fast` に追加。
  renderer 入力を変えて再生成し忘れると CI が落ちる。
- **unit**: `rendered.test.ts` / `router.test.ts` が「marker 無し・
  旧世代 marker の stored bytes は miss」を固定する。
- **post-deploy smoke**: README surface に `renderContract: true`
  を宣言し、`auditProfileImageSurface` が `data-render-contract`
  が現行 generation と一致することを要求する。HTTP 200 だけでは
  旧世代を検出できないため、これが「描画バージョン一致」の
  本番保証になる。camo block は公開 github.com/rebuildup
  profile page から実際の camo URL を抽出し、decode した
  target が contract surface（API band または static stack
  SVG）なら同じ generation を Camo 経由の応答にも要求する
  ——origin が新世代でも Camo が旧世代を保持していれば
  fail する。

## 3. 帰結

- renderer 系ファイルを変更する全ての PR は
  `pnpm run profile:render-contract:build` の再実行を要求される。
  これは意図的な摩擦で、「見た目が変わる変更」と「世代が進む
  こと」を同一 commit に強制する。
- 既存 R2 object（marker 無し）は deploy 直後から miss 扱いに
  なる。初回アクセスは live render（従来の fallback 経路）に
  落ち、ingest で自然に置き換わる — 移行手順は不要。
- `?grid=1` 等の live-only 経路・compat surface
  （`/profile` `/card` `/status` `/now` `/activity` `/current`）は
  対象外。これらは README が embed しないか、契約が別途定義される。

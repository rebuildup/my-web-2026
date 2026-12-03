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
が「その surface の SVG bytes を変え得るソースファイル」
（bands / presence / stack / stack-icons / design / motion /
model / jst / stats-source / card / 各 snapshot schema /
vendored rank）の sha256 fingerprint から決定的に導出する。
`render-contract.ts` 自体も入力に含め、アルゴリズム変更も世代を
進める。関係ない renderer（activity card / status / now /
current / compat profile）は入力に含めず、それらの変更で
README surface の世代は進まない。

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
   fallback に落ちるため、**古い bytes が配信され続けることはない**。
3. 次回 snapshot ingest が同じ決定的 key を新世代 bytes で
   上書きする。
4. static `/github-profile/stack/*.svg` は build 時生成物なので、
   renderer 変更と同じ commit で再生成され、`_headers` の
   `max-age=86400` 以内に全 reader が追従する。
5. Camo は origin の `Cache-Control` を透過するため 300s で
   再取得する。閲覧ごとの cache busting は行わない。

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
  本番保証になる。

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

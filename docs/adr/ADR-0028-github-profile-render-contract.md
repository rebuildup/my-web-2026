# ADR-0028: GitHub プロフィール SVG の render-contract 世代識別

- Status: Accepted (2026-11-28、2026-12-03 改訂 — §2.3 で
  generation-scoped URL versioning を採用)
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

`<generation>` は `src/http/github-profile/render/contract.json`
にコミットされる値で、`scripts/build-github-profile/render-contract.mjs`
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

### 2.3 キャッシュ更新は generation-scoped URL versioning + miss → 上書き

README の render-contract 画像 URL は `?v=<generation>` を必須
パラメータとして持つ（2026-12-03 改訂で採用）。Camo の cache key
は proxy 対象 URL 全体なので、query が変われば新規 cache entry
として即座に origin を取りに行き、旧 generation の滞留を構造的に
ゼロにできる。`v` は origin が無視する（API handler は宣言済み
param のみ読み、static asset は pathname で解決する）ため、
同一 generation では URL は不変 — 通常の閲覧・データ同期で
cache 効率は落ちない。

契約の実装は `scripts/github/profile-readme.mjs` が所有する:

- `GITHUB_PROFILE_README_IMAGES` は必須画像集合を閉じて宣言する
  （4 API surface × theme{light,dark} × layout{default,mobile}
  = 16 + static stack SVG 4 = 20）。surface・theme・layout
  variant の欠落は PASS にしない。
- `auditReadmeMarkdown` は全 contract 画像 URL の `v` が現行
  generation と一致すること、必須集合の存在、未知 variant の
  不在を検査する。`tests/browser/prod/smoke.spec.ts` が versioned phase で
  公開 README に対してこれを実行する。
- `syncReadmeImageVersions` は冪等な rewrite で、同一
  generation では byte 同一の markdown を返す
  （「世代が変わった時だけ URL が変わる」はテストで固定）。
- `pnpm run profile:readme:sync`（`--write`）が
  `rebuildup/rebuildup@main` の README.md を `gh api` で更新する
  cross-repo 手順。`pnpm run profile:readme:check` は read-only
  の live 監査。

**適用順序（重要）**: `v` bump は新 generation を deploy した
**後**にだけ実行する。v0.21.0 の Worker は marker を出力しない
ため、deploy 前に README を bump すると Camo が新 URL で旧
Worker の marker 無し bytes を TTL 満了まで保持し、post-deploy
smoke が赤くなる。正しい順序は merge → deploy → `profile:readme:sync`
→ Smoke #2（docs/release.md の post-deploy acceptance に組込）。

R2 / origin 側の収束は従来どおり miss → 上書きが担う:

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
`max-age=86400` であり、**versioning 導入前の URL では Camo が
最大 ~24 時間旧世代を配信し続け得る**（deploy 直後の camo
`age` が既に数時間進んでいることを実測済み）。`_headers` は
複数 match rule の header を comma 結合するため、
`/github-profile/stack/*` だけに短い TTL を与える override は
書けない（`Cache-Control` の重複は不正な合成値になる）。
versioning 後は `v` が変わった時点で Camo は新規 entry を
origin から取得するため、この ~24h 窓は「deploy → README
sync 完了」までの移行期間に限定される。

**旧世代が残った場合の復旧経路**:

- deploy 済み・README 未 sync の間: 旧 URL の camo entry は
  TTL 満了まで旧世代を返し得る。`pnpm run profile:readme:sync`
  を実行すれば新 URL が即座に現行世代を引くため、恒久的な
  滞留にはならない。急ぐ場合は README sync を先に行い、
  smoke の camo block で新 URL 経路を確認する。
- API surface: TTL 満了（~10 分）を待って post-deploy smoke を
  再実行する。自然治癒し、操作は不要。
- static stack SVG: camo cache の `max-age=86400` 満了（最長
  ~24 時間）を待つか、README sync で新 `v` URL へ切り替える。
- GitHub は camo URL への `curl -X PURGE` を公式の cache 削除
  手順として公開している（他の対処で解決しない場合の最終手段
  として sparing に使うよう明記）。我々の場合は最大 20 URL を
  個別 purge する必要があり、README sync + TTL 満了待ちの方が
  安全なため通常経路にはしないが、緊急時の復旧選択肢としては
  利用可能。Cloudflare の cache purge は Camo の cache に届か
  ない点は変わらない。

### 2.4 検証の 4 層

- **fast gate**: `profile:render-contract:check`（JSON fingerprint
  と入力の一致）と `profile:stack-svg:check`（committed static
  SVG が現行 renderer と byte 一致）を `gates.fast` に追加。
  renderer 入力を変えて再生成し忘れると CI が落ちる。
- **unit**: `rendered.test.ts` / `router.test.ts` が「marker 無し・
  旧世代 marker の stored bytes は miss」を固定する。
  `scripts/github/profile-readme.test.mjs` が URL versioning の契約を
  固定する — 世代変更で全 URL が更新され、同一世代では
  byte 同一（URL 不変）、必須画像の欠落・旧世代 pin・
  `v` 無しが全て fail する。
- **README 監査**: `pnpm run profile:readme:check` が公開
  README を live 取得し、必須 20 画像全てが現行 generation の
  `v` を持つことを検査する。sync script の `--write` が
  cross-repo 更新の実行経路。
- **post-deploy smoke**: README surface に `renderContract: true`
  を宣言し、`auditProfileImageSurface` が `data-render-contract`
  が現行 generation と一致することを要求する。HTTP 200 だけでは
  旧世代を検出できないため、これが「描画バージョン一致」の
  本番保証になる。camo block は公開 github.com/rebuildup
  profile page から実際の camo URL を抽出し、decode した
  target が contract surface（API band または static stack
  SVG）なら同じ generation を Camo 経由の応答にも要求する
  ——origin が新世代でも Camo が旧世代を保持していれば
  fail する。別 test が公開 README markdown を監査し、
  必須 surface・theme・layout variant の存在と `v` pin を
  versioned phase で保証する。

## 3. 帰結

- renderer 系ファイルを変更する全ての PR は
  `pnpm run profile:render-contract:build` の再実行を要求される。
  これは意図的な摩擦で、「見た目が変わる変更」と「世代が進む
  こと」を同一 commit に強制する。
- 既存 R2 object（marker 無し）は deploy 直後から miss 扱いに
  なる。初回アクセスは live render（従来の fallback 経路）に
  落ち、ingest で自然に置き換わる — 移行手順は不要。
- render-contract generation が進む release では、deploy 後に
  `pnpm run profile:readme:sync` による rebuildup/rebuildup
  への cross-repo commit が release 運用に組み込まれる
  （docs/release.md）。generation が進まない release では
  README は無変更 — sync は no-op で commit を作らない。
- `?grid=1` 等の live-only 経路・compat surface
  （`/profile` `/card` `/status` `/now` `/activity` `/current`）は
  対象外。これらは README が embed しないか、契約が別途定義される。

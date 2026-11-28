# 画像配信の実測と Stack 静的配信化 — 2026-11-28（Issue #1333）

v0.17.0 公開版に対する実表示レビュー「Selected Work に比べ他の
画像資産の読み込みにラグ」の原因切り分け記録。

## 計測方法

- origin: `curl -w %{time_starttransfer}` で
  `https://rebuildup.dev/api/v1/github-profile/<surface>` を
  desktop light 各 3 回 + mobile dark 各 8 回
- Camo: github.com/rebuildup/rebuildup の公開 README が実際に
  埋め込む camo.githubusercontent.com URL を抽出して計測
- ヘッダ: `curl -sI` で cache-control / cf-cache-status /
  content-encoding を確認

## 結果（抜粋・全値は Issue #1333）

| 経路 | TTFB | サイズ | キャッシュ |
|---|---|---|---|
| SVG surface（origin、warm 相当） | 0.17–0.96s、median ~0.4–0.6s | 3–18KB（br 後） | `cf-cache-status` 無し — エッジキャッシュ不達 |
| SVG surface（cold spike） | 最大 1.93s | 同上 | isolate cold + D1 + render を毎回支払う |
| stack（origin） | 0.17–0.81s | 149KB（br で ~50KB） | 同上。静的内容を request-time render |
| Camo warm | 0.09–0.4s | 同上 | camo エッジキャッシュヒット |
| Camo cold miss | 0.8–0.9s+ | 同上 | origin Worker render をそのまま踏む |
| showcase.webp | 0.2–0.4s | 4,638,668B | `cf-cache-status: HIT`、max-age=86400 |

## 切り分け

1. **主因は配信経路**: Worker 生成レスポンスには `s-maxage` が
   効かず（Cloudflare は Worker レスポンスを自動ではエッジ
   キャッシュしない）、cache 期限切れのたびに全 surface が
   D1 read + render を支払う。payload は br 後で小さく、
   SVG decode も支配的でない — 遅延はほぼ TTFB 律速。
2. **Stack 固有**: committed 静的アイコン集合を request-time
   に render しており、最大の SVG（149KB）を毎回生成していた。
3. showcase.webp が「速い」のは 4.6MB の payload にも関わらず
   Static Assets + `cf-cache-status: HIT` でエッジ配信されて
   いるため（サイズ自体は #1310 で別管理）。

## 対応（P0・本ブランチ）

- `scripts/build-github-profile-stack-svg.mjs` で 4 variant を
  build 生成し `public/github-profile/stack/` にコミット
- `/api/v1/github-profile/stack` は非 grid を 301 で静的
  asset へ転送（公開 URL 不変、max-age=86400）
- 生成物は従来の request-time 出力と **byte-identical**
  （light-desktop で production 現行 SVG と diff 一致を確認）
- after 計測は deploy 後に実施（301 → Static Asset の
  TTFB・cf-cache-status を prod で確認する）

## 残課題（#1333 P1）

動的 surface（identity/vitals/top-languages/activity-map/
presence）の snapshot sync 時 SVG 事前生成 vs cache-miss 時
生成の比較・採用。#1309・#1311 と整合させて継続。

# Issue #1471 — owner confirmation packet

更新日: 2026-12-12。これは本人が一度に確認できるよう、公開文言・事実・公開許可の未確認事項を集約した資料です。確認記録ではなく、文言・データ・公開範囲も変更していません。

## 1. time-sensitive な公開文言

`pnpm run copy:stale:check` の 2026-12-12 実測から作成。現在の集計は、記録上 current だが owner confirmation がない文言 50 件、記録のない review queue 9 件、英語 locale の未走査 30 件、現在の文言に一致しない旧記録 7 件です。active な日本語の 59 件を以下に列挙します。旧記録 7 件は現在の公開文言ではないため、再確認対象から除外しています。英語 locale は当該 gate の対象外です。

各項目について「現状の文言が事実として正確で、公開継続してよいか」を確認してください。修正・非公開が必要な場合は代替する正確な文言か、対象箇所と非公開指示を書いてください。文言の好みはこのレビュー対象ではありません。

### 記録は current、owner confirmation は未取得（50）

1. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/about/components/AboutPage.tsx:809`
   > 現在 / Today

2. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/about/components/AboutPage.tsx:810`
   > 今、時間を割いていること。半年程度の freshness を想定。

3. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/about/components/AboutPage.tsx:861`
   > active = 今、方向として進めていること。parked = 意図的に保留しているもの。

4. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/about/components/CareerTimeline.tsx:38`
   > 現在の状態

5. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/about/profile/career.ts:135`
   > 現在

6. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/about/profile/career.ts:141`
   > 公開済みの about identity と同一の現在状態。

7. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/about/profile/data.ts:97`
   > 依頼制の映像 / デザイン制作を継続的に受ける mode は、現時点では parked。需要と制作余力が見合ったときに再開する。

8. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/about/profile/skills.ts:237`
   > U-16 プログラミングコンテスト向けのゲーム制作で使用。現在の制作 toolchain には含まれない。

9. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/about/profile/skills.ts:272`
   > 現在使用

10. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-28** · `src/about/profile/skills.ts:313`
   > 現在の toolchain には含まれない、完了した制作での使用。

11. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-18** · `src/contact/commission/page.tsx:173`
   > 現在、制作依頼の受付は休止しています。

12. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-18** · `src/contact/page.tsx:1171`
   > 経路の実在は確認済みですが、最新の状態は未確認です。

13. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/contact/page.tsx:1196`
   > 現在、掲載している連絡先はありません。再開したときはこのページでお知らせします。

14. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/editorial/menu/route-labels.ts:125`
   > 現在地

15. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/home/ads/placements.tsx:141`
   > 今すぐプレイ

16. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-16** · `src/home/guide/ledger.ts:131`
   > 現在使っているキーボード配列の一覧と、その配置を確認するリファレンス。

17. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-16** · `src/home/guide/ledger.ts:146`
   > リポジトリとコミット履歴の一次情報。サイト内の「現在地」はここから要約している。

18. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-21** · `src/home/hero.tsx:59`
   > 現在地

19. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/home/hero.tsx:315`
   > などの映像制作も受けてきた。今は宇部高専 制御情報工学科の4年生として、Web

20. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/home/now/CurrentProjects.tsx:717`
   > 現在、公開している進行中のプロジェクトはありません。

21. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/home/now/CurrentProjects.tsx:798`
   > 現在地

22. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/home/status/tiles.tsx:67`
   > 各 binding と外部境界の最新到達性。createServerFn で観測したスナップショット。観測できなかった状態は「未観測」として、到達障害と区別して表示します。

23. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/components/KeyboardPage.tsx:610`
   > 最終同期から ${data.ageDays} 日経過しています。表示は取得時点の内容で、現在の設定と異なる可能性があります。

24. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/components/KeyboardPage.tsx:864`
   > 表示しているのは公開リポジトリの特定 commit から取得したバイト列です。採用元と最新 head を分けて記録します。

25. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/components/KeyboardPage.tsx:975`
   > 現在、配列を表示できません

26. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/components/KeyboardPage.tsx:977`
   > 同期マニフェストの検証に失敗したため、古い、または不完全なデータを現在の設定として表示しません。診断コードのみ記録しています。

27. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/load.ts:185`
   > 同期マニフェストの来歴を検証できませんでした。ページは古い内容を現在のものとして表示しません。

28. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/keyboard/sources/manifest.json:62`
   > macOS の Kanata 設定は key-map-kanata の最新 head ではなく、pc-setup installer が pin する config_ref を採用する。installer が更新されるまで自動追随しない。

29. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-18** · `src/portfolio/components/EmptyState.tsx:60`
   > 公開できる project はまだありません。公開済みの作品は /portfolio とトップページの現在地セクションから確認できます。

30. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/portfolio/components/entry/PortfolioCaseStudy.tsx:130`
   > 現在の評価

31. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/portfolio/data/seed.ts:140`
   > 累計販売 500 本以上 (as_of: ${new Date(EVIDENCE_AS_OF_2026_01).toISOString().slice(0, 7)})。download 数や現在販売状況は時間で変わるため、site 上で live に出す場合は別途 source を確認する必要がある。

32. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:703`
   > 現在地セクションの前回表示署名（ブラウザの localStorage `mw_home_current_projects_v1`）

33. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:707`
   > ホームの「現在地」に並ぶ各プロジェクトについて、識別子・名称・一行説明・保存された事実（日付・段階・計測値）とその出所を連結した文字列 1 本ずつ。訪問者の識別子、IP、閲覧履歴、端末情報は含みません。導出値（「1 か月」「12 日前」など）は保存しません。

34. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:708`
   > For each project in the home page’s “現在地” section, one string joining its id, name, one-line description, stored facts (dates, level, measured activity) and where each fact came from. No visitor identifier, IP address, browsing history or device data. Derived values (such as “1 か月” or “12 日前”) are not stored.

35. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:806`
   > 運営者本人の Discord アカウントの最新プレゼンス 1 件分:ステータス（online/idle/dnd/offline/unknown）、カスタムステータスの本文と絵文字、アクティビティ/リッチプレゼンスの名前・詳細・状態・時刻・画像キー・パーティ情報、クライアント種別。メッセージ本文・他のギルド参加者のプレゼンス・トークンは含まれません。

36. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:812`
   > 単一行を最新スナップショットで上書きします。フィードが止まっても行は残り、公開側は `generatedAt` の鮮度チェックで「不明」表示に落ちます。行の削除は運営者の手作業です。

37. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:857`
   > 運営者の GitHub アクティビティの最新スナップショット 1 件分:公開リポジトリの名前・URL・直近の活動集計とフィード項目、非公開リポジトリは `private-` に続く12桁の16進文字列による安定 ID（名称は公開しません）と集計値のみ（実名・URL・owner・ブランチ・コミットメッセージ・Issue 本文・ハッシュは含まれません）。訪問者の識別子は含まれません。

38. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-16** · `src/privacy/data-lifecycle.ts:863`
   > 単一行を最新スナップショットで上書きします。同期ジョブが止まっても行は残り、公開側はコミット済みスナップショット（レビュー済みのフォールバック）へ切り替わるか、観測日時の比較で新しい方を表示します。行の削除は運営者の手作業です。

39. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:883`
   > ホームの「現在地」セクションに、公開を意図した範囲で表示されます（公開リポジトリの活動と、非公開リポジトリの名称非公開 ID・集計値）。API キー・トークン・非公開リポジトリの実名は公開されません。

40. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-17** · `src/privacy/data-lifecycle.ts:884`
   > Rendered on the home “現在地” section within the scope the owner intends to publish (public-repository activity and private-repository name-hidden ids / aggregates). API keys, tokens and private repository names are never published.

41. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/DotfilesIntroductionPage.tsx:66`
   > unavailable — 上流の現在の状態を反映していない

42. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/DotfilesIntroductionPage.tsx:904`
   > 最終確認から時間が経過しています。表示している内容は最新ではない可能性があります。

43. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/DotfilesIntroductionPage.tsx:930`
   > を読み込めませんでした。再同期が完了するまで、内容は表示しません。最新の情報は上流リポジトリで確認できます。

44. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/unavailable-text.ts:12`
   > 上流リポジトリが現在公開されていないため、最後に確認できた内容を表示しています。最新の内容ではありません。

45. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/unavailable-text.ts:14`
   > 最後に確認できた内容を表示しています。最新の内容ではありません。

46. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-10-22** · `src/projects/unavailable-text.ts:36`
   > 上流の現在の状態を確認できなかったため、${NOT_CURRENT_SUFFIX}

47. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-02** · `src/routes/contact.tsx:61`
   > 現在 re-verified されている contact channel だけを掲載しています。Channel は用途別に明示しています。

48. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/routes/now.tsx:63`
   > 現在地 / Where I am now — rebuildup.dev

49. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-22** · `src/routes/now.tsx:121`
   > 現在地

50. **current / owner confirmation 未取得 / dimension=prose / reviewedAt=2026-11-19** · `src/routes/profiles/stack.ts:699`
   > 独立した feature が「データ契約 → 表示 component → Storybook preview → 薄い route adapter」の順にどう接続されるかを、実在する 1 つの component で示します。対象は `/` トップの「現在地」セクション（CurrentProjects）です。各項目の検証状況は pass / fail / not run / not applicable で区別しています。

### 記録のない review queue（9、`validate:fast` を止める項目）

51. **unrecorded / `copy:stale:check` review queue** · `src/about/components/AboutPage.tsx:447`
   > &lt;p className={css(bodySansMd)}&gt;現在、narrative subset に該当する公開作品はありません。&lt;/p&gt;

52. **unrecorded / `copy:stale:check` review queue** · `src/about/components/dossier/Hero.tsx:39`
   > 現在

53. **unrecorded / `copy:stale:check` review queue** · `src/contact/page.tsx:276`
   > 現在、掲載している連絡先はありません。掲載の基準と記録は下の参照欄を確認してください。

54. **unrecorded / `copy:stale:check` review queue** · `src/contact/page.tsx:809`
   > 掲載 channel 以外の連絡手段は現在公開していません — route 欄にない経路は案内していません。

55. **unrecorded / `copy:stale:check` review queue** · `src/contact/page.tsx:1195`
   > 現在、確認できる連絡先はありません。記録されている連絡先は要再検証の状態のため掲載していません。再開したときはこのページでお知らせします。

56. **unrecorded / `copy:stale:check` review queue** · `src/home/fieldlog/Hero.tsx:28`
   > 現在地

57. **unrecorded / `copy:stale:check` review queue** · `src/routes/activity/Highlights.tsx:331`
   > &lt;h3 className={blockTitleClassName}&gt;最新のリリース&lt;/h3&gt;

58. **unrecorded / `copy:stale:check` review queue** · `src/routes/activity/Page.tsx:172`
   > 記録の元データは作品詳細ページと現在地の記録にも展開しています。仕事の相談・掲載の訂正はお問い合わせページの連絡先からどうぞ。

59. **unrecorded / `copy:stale:check` review queue** · `src/routes/now.tsx:219`
   > 現在地の記録は作品一覧と活動タイムラインにも展開しています。仕事の相談・掲載の訂正はお問い合わせページの連絡先からどうぞ。

## 2. 事実・連絡経路・公開範囲

以下は handoff の J 項目に対応する確認です。明記した既存承認は再確認を求めません。

| ID | 現行の根拠 | owner が確認すること |
| --- | --- | --- |
| J01 採用連絡先 | `/contact` は技術連絡用 GitHub repository を案内。メール・LinkedIn の採用用途は追加していない。 | GitHub が採用相談にも届く公開 channel か、実際にアクセスできるか。別 channel を公開する場合は URL / 表示名と、その用途で公開してよい本人の許可を指定。 |
| J04 GitHub activity | [`src/home/feed/github-activity.json`](../../../../src/home/feed/github-activity.json) の `observedAt` は `2026-11-20T10:20:30.026Z`。12/12 の更新は unauthenticated Search API rate limit で中断し、古い観測日を保持。 | 11/20 観測の表示を維持するか、owner が使える認証済み同期経路で更新するか。更新する場合はその経路 / 実行結果を渡す。 |
| J07 MultiSlicer | [`src/portfolio/notion/snapshot.json`](../../../../src/portfolio/notion/snapshot.json): summary `Aeで画像をスライスするエフェクトプラグインです`、role `Plugin developer`、YouTube / BOOTH / X の参照、`Ae_MultiSlicer` repo。`src/portfolio/notion/publish.ts` は C++ effect plugin と画像スライスの実装を説明。 | 実際の担当 role と実装結果がこの要約と一致するか。不足している成果・根拠があれば正確なものだけを指定。根拠がない場合は主張を追加しない。 |
| J08 既存作品画像の公開許可 | MultiSlicer cover 1点、宇部高専祭 snapshot 29点の `rights` は `unrecorded`。`quality/licensing/license-publication.json` は 2026-11-02 に「旧サイトの全60作品と添付メディアを unreviewed の開示付きで公開」と記録し、owner confirmation 済み。公開面は unreviewed 表示を維持。 | 既存の全件公開許可を再確認する必要はありません。上記2作品で公開から除外・撤回する画像がある場合だけ、slug と対象画像を指定。権利根拠が分からない画像は未確認表示のまま。 |
| J11 宇部高専祭 2025 | snapshot は「宇部高専祭2025」/「2025年 宇部高専祭ウェブサイトを制作しました」、役割は公開投影で「公式サイト制作・運用」、公式 URL と公開 repository を参照。2026-12-12 の確認で repository は archived/read-only、Webページは crawler に本文が返らず可用性を判定できなかった。 | 役割・導入文が事実と一致するか。公式サイト URL が今も意図した作品参照先か、archived repository のリンクを保持してよいか。 |

## 3. 返答・記録方法

このファイルまたは Issue #1471 の一つのコメントに、次の形式で返してください。全項目を一度に返せない場合も、返答済みの ID と未確認 ID を明示してください。

```text
確認日: YYYY-MM-DD
確認者: owner
Copy: 1–59 = 維持 / 修正 / 非公開（修正・非公開の項目だけ具体的な指示）
J01: ...
J04: ...
J07: ...
J08: ...（除外画像がある場合だけ指定）
J11: ...
```

owner の確認と参照記録を受け取るまで、`quality/stale-review.json` に owner confirmation や review date を書き足しません。`copy:stale:check` はその記録後に再実行してください。

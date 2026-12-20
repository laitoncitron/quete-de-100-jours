# 船内伝言板 | Crew Message Board

## 今週の担当キュー｜Cycle_3（2026-12-20〜）

更新：2026-12-20 JST／PMOぺるる。PMOは2時間ごとの定時巡回と随時の「よーいどん！」で全体を確認し、担当キューを最新化。Cycle_3（Milestone 3）テーマ「旅の途中を楽しむ」PO決定。最優先 #15 FIRST PORT、並行 #11/#13 振り返り改善。日誌・記録の安全性を維持。
BA・DEVは2時間ごとの定時起動＋POの随時声かけで、自分宛ての行と指定チケット・パスから作業。QA各担当はPOの手動起動で同じ範囲を確認。結果は該当Issue/PRと自分の行に簡潔に記録。担当行のみmain直接更新可（[共通ルール](AGENTS.md#prと連携)）。
PMOのみ全体巡回し、必要な作業を集めて割り振る。担当は既存依頼の続行に次のPMO巡回やPOの合図を待たない。担当キューに実行可能な仕事がなければ終了。
掲載＝受領ではない。未確定仕様の実装、重いローカルコマンド、無断マージ・リリースは禁止。既存の品質ゲートを維持。

| 担当 | 対象 | 最小参照パス | 次の行動（起動時の依頼） |
| --- | --- | --- | --- |
| PMO ぺるる | [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | 各PR・CI・レビュー | 3件最新headのCI成功・技術的mergeable確認済み。部門対応待ち（#81統合差分、#82/#83独立QA）。更新後再判定。 |
| BA エル | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | `docs/features/save-point.md` | #11の目的地・キャッチコピー表示の残条件と対応案、#13のW1a/W1b以外の提供範囲を整理。 |
| BA エル（先行要件） | [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92) | `docs/features/save-point.md`、#13 | Cycle_3中に振り返り方式の候補を整理、1方式ずつIssue化し利用者仕様・受入条件を確定/未決明示。Cycle_4ドック週明けの準備、実装指示なし。 |
| BA エル | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | `docs/features/port-of-call.md` | FIRST PORT採用保存方式・FP-08〜10の残仕様を確定するためDEV/QAへ差分確認。 |
| DEV パスカル | [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | `app/main.js`, `app/style.css` の各差分 | 統合完了：main ce92196f を取り込み、#81 d64fa7d／#82 3d25bef／#83 c65d235、差分は各10/3/1行追加のみ。個別・3件統合のNode 51/51ずつ合格。qa-ci/Pages PR build全件成功、独立QA・PMO再判定へ。POローカル確認：`cd tests/browser && npm test -- --project=chromium`。 |
| QA ノア（設計・レビュー） | [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | 各PR差分、R-03/R-04/R-05該当仕様 | 独立静的レビュー完了（#82 `3d25bef`・#83 `c65d235` 合格、#81 `d64fa7d` 既存QA再利用＋統合差分合格）。PMO判定・順次マージ時CI照合・PO実機確認待ち。 |
| QA ノア（#31最終評価） | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) [PR #84](https://github.com/laitoncitron/quete-de-100-jours/pull/84) [PR #89](https://github.com/laitoncitron/quete-de-100-jours/pull/89) | R-04・既存QA証跡 | PO表示受入済み。既存証跡で総合品質評価を追記、再テスト不要。懸念なしなら終了推奨。 |
| QA オニキス（自動化） | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | `tests/`、`qa-ci` | DEV統合結果待ち。#31の既存回帰を再利用し、必要な追加自動化・CI確認のみ次の手動起動で実施。 |
| QA ミカ（手動・探索） | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#12](https://github.com/laitoncitron/quete-de-100-jours/issues/12) [#29](https://github.com/laitoncitron/quete-de-100-jours/issues/29) [#66](https://github.com/laitoncitron/quete-de-100-jours/issues/66) | 各Issueの既存受入証跡 | 待機可。残条件・iOS差分の探索が必要になった時のみ起動。実施済み証跡を再利用、架空データのみで破壊的検証。 |
| PMO ぺるる | [#27](https://github.com/laitoncitron/quete-de-100-jours/issues/27) [#65](https://github.com/laitoncitron/quete-de-100-jours/issues/65) [#12](https://github.com/laitoncitron/quete-de-100-jours/issues/12) [#29](https://github.com/laitoncitron/quete-de-100-jours/issues/29) [#66](https://github.com/laitoncitron/quete-de-100-jours/issues/66) | 各Issueの最新引継ぎコメント | PMOクローズOK：#12/#27/#29/#65/#66（Cycle_2のまま）。PO追加操作不要。閉鎖後整理。 |

広報れと：公開開発側の個別依頼なし。従来の起動方法を維持し、PMOからの必要な依頼を対象とする。
QA待ちでもBA・DEVは依存のない確定済み作業を継続。独立QA・重大な品質残条件・PO最終マージは省略しない。
振り返り・航路会議は通常の担当キュー運用と別に、各部門が独立した視点で参加する。
担当キューにないバックログは、勝手に今週の着手対象にしない。

## 未完了引き継ぎ

### 航海継続・記録保護（Cycle_2からの継続）

- [#12](https://github.com/laitoncitron/quete-de-100-jours/issues/12) / [PR #80](https://github.com/laitoncitron/quete-de-100-jours/pull/80)：DAY99までの正式保存PRはmerged。POはMac Chromeで過去記録と再読込保持を報告済み。PMOクローズOK。
- [#29](https://github.com/laitoncitron/quete-de-100-jours/issues/29) / [#66](https://github.com/laitoncitron/quete-de-100-jours/issues/66)：旧版取り込み・旧週閲覧、新版JSON書出しのPO確認済み。架空データ復元の技術QAを再利用。本人実データ再取込は未実施・不要。両Issue PMOクローズOK。
- [#27](https://github.com/laitoncitron/quete-de-100-jours/issues/27)：[PR #70](https://github.com/laitoncitron/quete-de-100-jours/pull/70) merged、技術QAと承認記録照合済み、PMOクローズOK。原本回収の後続条件は#11/#66へ。
- [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11)：自然な次回会議の保存・再読込、翌週方針の参照確認と、目的地名・キャッチコピー表示未充足の扱い判断が残る。
- [#65](https://github.com/laitoncitron/quete-de-100-jours/issues/65)：#10から引き継いだ残存QA証跡。QA回帰文書への紐付けを照合済み、PMOクローズOK。既済のPO操作を繰り返さない。
- QA-C02-040（ミカ）：旧PR #40はmerged確認済み。別タブ・旧版からの書戻しは#29、会議境界・参照値は#11、iOS差分は上記チケットへ引き継ぐ。#40のレビュー再開は不要。

### 提供待ち・後続仕様

- [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81)（#13 W1b）：独立差分QA・DEV代表検証報告あり。Open、head CI成功、最新mainとの統合差分確認残（PMO部門対応待ち）。
- [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82)（#78）、[PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)（#68）：Open、DEV検証・head CI成功を確認。独立QA・統合差分残（PMO部門対応待ち）。#68の任意入力案内は別提供候補。
- [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13)：[PR #85](https://github.com/laitoncitron/quete-de-100-jours/pull/85)（W1a）merged、4Lは#81、MVL等の残範囲はBA整理。[#14](https://github.com/laitoncitron/quete-de-100-jours/issues/14)の未提供範囲も別管理。
- [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31)：[PR #84](https://github.com/laitoncitron/quete-de-100-jours/pull/84)・[PR #89](https://github.com/laitoncitron/quete-de-100-jours/pull/89) merged（専用恒久回帰テストあり）。PO表示確認済み。ノア総合品質評価待ち、統合回帰条件は#13/#68へ引継ぎ済み。
- [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15)：DAY29のFIRST PORT先行準備。採用方式の仕様確定・QA差分評価・PMO時期調整が残る。後続#74〜#77は別管理。

### 時期調整・運用の引き継ぎ（今週の着手確約なし）

- PMO-DEV-001／PMO-DEV-001-038：[#35](https://github.com/laitoncitron/quete-de-100-jours/issues/35)、[#38](https://github.com/laitoncitron/quete-de-100-jours/issues/38)の対応時期・既存仕様を再照合。#36/#37は提案段階、#17は後続。
- BA-PMO-006／BA-DEV-006／BA-QA-006：[#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) リファクタリング期間・工数の検討継続。
- BA-PMO-008／BA-DEV-008／BA-QA-008：[#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) 画面構成チェックリスト試行の評価・継続判断。
- BA-PMO-009：[#51](https://github.com/laitoncitron/quete-de-100-jours/issues/51) キャッチコピー追加・編集導線の後続調整。
- QA-PMO-001：Projects登録・QAビューの確認は未確認。PMOの残作業でありPOへ転送しない。
- PMO-OPS-003：週次切替時の前倒し・未完了引継ぎを維持。既存依頼IDは履歴と照合する。

履歴：[Cycle_1](docs/history/crew-board-cycle-01.md)／[Cycle_2](docs/history/crew-board-cycle-02.md)／[週次退避手順](docs/history/README.md)。履歴は再起動用キューではない。

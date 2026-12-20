# 船内伝言板 | Crew Message Board

## 今週の担当キュー｜Cycle_3（2026-12-20〜）

**テーマ：旅の途中を楽しむ。** 最優先は最初の寄港地（#15）、並行して航路会議・セーブポイントの振り返り改善（#11/#13）。日誌・記録の安全性を維持する。
更新：2026-12-21 JST／PMOぺるる。対象：[Milestone 3](https://github.com/laitoncitron/quete-de-100-jours/milestone/3)（7件）。

- PMOのみ全体巡回（2時間ごと＋「よーいどん！」）。BA・DEVは2時間ごとの定時起動＋POの随時声かけ、QAはPOの手動起動、広報は既存起動方法を維持。
- 各担当は自分宛ての行・指定Issue/PR・必要最小限のパスを読み、結果を該当Issue/PRと自分の行に記録。担当行のみmain直接更新可（[共通ルール](AGENTS.md#prと連携)）。
- 掲載＝受領ではない。既存依頼は次の巡回や合図を待たず継続。QA待ちでも確定済みの独立作業を進め、実行可能な仕事がなければ終了。
- 未確定仕様の実装・無断のソースマージ/リリースは禁止。独立QAとPO最終マージを維持。重いローカルコマンドはPOに委ね、必須分だけ依頼。
- 振り返り・航路会議は日常キューと別運用。掲載外のバックログを勝手に今週の着手対象としない。

| 担当 | 対象 | 最小参照パス | 次の行動（起動時の依頼） |
| --- | --- | --- | --- |
| BA エル（最優先） | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | `docs/features/port-of-call.md` | BA 12/21残仕様確定・R-06更新済。PR #93 head ae78b43の仕様差分（記録済み表示・空確定/期限/異常案内など）を[#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15#issuecomment-7895999099)とPRへ記録。DEV修正・ノア/オニキス独立評価待ち、draft維持。 |
| BA エル（並行） | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | `docs/features/save-point.md` | BA 12/21確定：[#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11#issuecomment-7895999444)目的地参照表示を同Issue内の最小修正で充足、DEV/QA/PO受入残。[#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7895999591) W2 MVL残仕様整理済、容量調整待ち。R-05更新済。 |
| BA エル（先行要件） | [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92) | `docs/features/save-point.md`、#13 | BA 12/21方式別要件起票・R-05共通仕様更新・[#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92#issuecomment-7895999767)に引継ぎ済：#94個別4L、#95 KPT、#96羅針盤（Milestone 3）。DEV/ノア設計相談・PMO採用順残、Cycle_4新機能実装指示なし。 |
| DEV パスカル | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) | 各Issueと指定仕様 | #15の確定済み型・境界・保存候補を [draft PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) ae78b43へ（画面/保存/コピー/正常JSON接続候補）。Node61/61・構文成功、ノア設計/差分・オニキスE2E追加/CI・実IDB/実機未確認、draft維持。#11はBA決定待ち。 |
| DEV パスカル | [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | `app/main.js`、`app/style.css`差分 | #81マージ・Pages公開済み。#82はhead不変・再取得でmergeable=true、#81との差分はJS対CSS。最新mainとの統合CI証跡を確認（既存QAの全面再実施不要）。#83は#82提供後。 |
| QA ノア（設計・レビュー） | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) | R-04、PR #84/#89、既存証跡 | PO表示受入済み。既存QA証跡を照合して最終品質評価・終了推奨をIssueに追記。再テスト不要、懸念があれば明示。 |
| QA ノア（次の仕様） | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | `docs/features/port-of-call.md`、#15 | DEV設計照合依頼あり。draft PR #93 ae78b43 の型・異常境界・画面/保存/コピー/JSON接続を独立レビュー。BA確定と未確定を区別し、公開前必須・事後確認・再利用証跡を分ける。 |
| QA オニキス（自動化） | [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)、[#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | `tests/`、qa-ci | PR #93 ae78b43 のDAY28/29/49/50・保存/コピー・実IDB/JSON回帰を追加、CI確認。#82/#83は順次提供後の統合CI確認。既存テストの反復や不要なローカル操作依頼はしない。→　draft PR #93 ae78b43 の設計・差分レビュー完了（型・境界・コピー・保護良好）。R-06残差（配色/記録済み表示）のBA確定、および公開前必須（オニキスE2E/CI・PO最小実機）と事後確認を切り分け済み。 |
| QA ミカ（手動・探索） | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | 各Issue・指定仕様・既存証跡 | 待機可。変更固有の境界・iOS差分・探索が必要になった場合のみ起動。架空データで検証し実記録を保護。 |
| PMO ぺるる | [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81) [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | PR最新判定・CI | #81はPOマージ・Pages成功確認済み。#82は既存head/QA/CI成功、最新main統合CI未確認のため再判定待ち。#83は#82提供後。 |
| PMO ぺるる・エル・パスカル | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) | #47と既存設計 | Cycle_4をリファクタリングのドック週として準備。範囲・到達条件・回帰・負担を整理。Cycle_3は計画、機能追加をCycle_4に確約しない。 |
| PMO ぺるる・関係部門 | [#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) | #49と今週の対象PR | チェックリストのパイロットを継続、実際の効果と負担を週末に確認。 |
| 広報 れと | 個別依頼なし | 工房新聞・既存広報ルール | 既存の活動を維持。PMOから必要な依頼がある時のみ開発側を参照。 |

## 未完了引き継ぎ

### 今週の利用者価値

- [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15)：DAY29 FIRST PORTを最優先。正式保存Aを優先候補とし、採用方式・残仕様確定後に実装。後続#74〜#77は別管理。
- [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11)：自然な次回会議の保存・再読込、翌週方針参照、および目的地名・キャッチコピーの未充足扱いが残る。既済日誌・JSON操作を繰り返さない。
- [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13)：W1a（PR #85）提供済み、W1b（PR #81）提供済み・PO受入待ち、MVL等はBA整理・容量次第。#14未提供範囲は別管理。
- [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92)：方式ごとの先行要件化を今週進める。実装順序・着手時期はPMO調整。
- [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31)：PR #84/#89提供済み、専用回帰テストあり。PO表示受入・PR #84/#89・CI証跡を照合し最終品質評価（合格・クローズ推奨）を確定。。統合回帰条件は#13/#68へ引継ぎ。
### PR提供待ち（Cycle_2からの残り）

- [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81)（#13 W1b）：head `d64fa7d`、POマージ済み（`e37fd69`）・Pages公開成功。受入残は通常利用で4L開閉と自由記述確認。
- [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82)（#78）head `3d25bef`、[PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)（#68）head `c65d235`：独立QA・CI合格済み、DEV再取得でclean、#81提供済み。#82は最新main統合CI未確認、#83は#82提供後PMO再判定。実機Safariは未実施、軽微な残条件として後で確認。
- #81/#82/#83とも最新headでqa-ci・Pages PR build成功。コードが変わった場合は差分とCIを再照合。実機未実施を合格扱いしない。

### 運用・後続候補（今週の着手確約なし）

- BA-PMO/DEV/QA-006：[#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) ドック週の計画。BA-PMO/DEV/QA-008：[#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) チェックリストの試行評価。
- PMO-DEV-001／PMO-DEV-001-038：[#35](https://github.com/laitoncitron/quete-de-100-jours/issues/35)、[#38](https://github.com/laitoncitron/quete-de-100-jours/issues/38) 対応時期・既存仕様再照合。#36/#37は提案、#17は後続。BA-PMO-009：[#51](https://github.com/laitoncitron/quete-de-100-jours/issues/51) 編集導線の後続調整。
- QA-PMO-001：Projects登録・QAビューの確認はPMOの残作業。POに転送しない。
- PMO-OPS-003：週次切替時の前倒し・未完了引継ぎを維持。

履歴：[Cycle_1](docs/history/crew-board-cycle-01.md)／[Cycle_2](docs/history/crew-board-cycle-02.md)／[週次退避手順](docs/history/README.md)。完了済みの履歴は現行の起動指示ではない。

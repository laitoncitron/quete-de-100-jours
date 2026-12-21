# 船内伝言板 | Crew Message Board

## 今週の担当キュー｜Cycle_3（2026-12-20〜）

**テーマ：旅の途中を楽しむ。** 最優先は最初の寄港地（#15）、並行して航路会議・セーブポイントの振り返り改善（#11/#13）。日誌・記録の安全性を維持する。
更新：2026-12-21 JST／PMOぺるる。対象：[Milestone 3](https://github.com/laitoncitron/quete-de-100-jours/milestone/3)（10件）。

- PMOのみ全体巡回（2時間ごと＋「よーいどん！」）。BA・DEVは2時間ごとの定時起動＋POの随時声かけ、QAはPOの手動起動、広報は既存起動方法を維持。
- 各担当は自分宛ての行・指定Issue/PR・必要最小限のパスを読み、結果を該当Issue/PRと自分の行に記録。担当行のみmain直接更新可（[共通ルール](AGENTS.md#prと連携)）。
- 掲載＝受領ではない。既存依頼は次の巡回や合図を待たず継続。QA待ちでも確定済みの独立作業を進め、実行可能な仕事がなければ終了。
- 未確定仕様の実装・無断のソースマージ/リリースは禁止。独立QAとPO最終マージを維持。重いローカルコマンドはPOに委ね、必須分だけ依頼。
- 振り返り・航路会議は日常キューと別運用。掲載外のバックログを勝手に今週の着手対象としない。

| 担当 | 対象 | 最小参照パス | 次の行動（起動時の依頼） |
| --- | --- | --- | --- |
| BA エル（最優先） | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) | `docs/features/port-of-call.md` | R-06残仕様確定済、#93 84713feにDEV修正・E2E統合済。最新head独立QA待ち、追加仕様判断が必要な場合のみ対応。 |
| BA エル（並行） | [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | `docs/features/save-point.md` | BA 12/21確定：[#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11#issuecomment-7895999444)目的地参照表示を同Issue内の最小修正で充足、DEV/QA/PO受入残。[#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7895999591) W2 MVL残仕様整理済、容量調整待ち。R-05更新済。 |
| BA エル（先行要件） | [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92) | `docs/features/save-point.md`、#13 | BA 12/21方式別要件起票・R-05共通仕様更新・[#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92#issuecomment-7895999767)に引継ぎ済：#94個別4L、#95 KPT、#96羅針盤（Milestone 3）。DEV/ノア設計相談・PMO採用順残、Cycle_4新機能実装指示なし。 PO追記：Cycle_5有力候補は#94のみ。#99〜103は将来アイデア棚（未採用・時期未定）、#95/#96同時提供なし。#92コメント7896403181参照。 |
| DEV パスカル | [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15) [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11) | 各Issueと指定仕様 | #15：[draft #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) head 84713fe、BA残差修正・#97 E2E統合、Node61/61・qa-ci/Pages成功。ノア/オニキス差分・狭幅/実機確認、draft維持。#11：目的地参照 [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) 22e1561、構文/Node51/51・qa-ci/Pages成功、独立QA待ち。 |
| DEV パスカル | [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) | `app/main.js`、`app/style.css`差分 | #82 0171bea PMOマージOK、PO待ち。#82提供後に#83を最新mainと統合・差分/CI確認してPMOへ。 |
| QA ノア（設計・レビュー） | [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31) | R-04、PR #84/#89、既存証跡 | [最終品質評価](https://github.com/laitoncitron/quete-de-100-jours/issues/31#issuecomment-7896067966)合格・クローズ推奨、PO受入済。追加QA不要。 |
| QA ノア（次の仕様） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) | R-06、R-05、PR差分 | #93 84713feのBA残差修正・#97統合後の独立評価、公開前必須/事後確認・PO最小実機手順。#104 22e1561の軽量独立QA（参照表示・保存無影響・既存会議導線維持）。#82再QA不要。 |
| QA オニキス（自動化） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #105](https://github.com/laitoncitron/quete-de-100-jours/pull/105) | `tests/browser/import-preview.spec.mjs` | #93 84713feのテスト照合完了。不足観点（空確定・別タブ切替後の世代競合／下書き保持）E2E 2件追加、#105 feaefc6提出・POローカル19/19（報告）、qa-ci/Pages成功確認。#105のbaseはcodex/cycle-03へ変更済み・差分テスト1ファイルのみ確認。#93へ統合後、最新head CI/ノア最終評価（main単独マージなし）。#97単独マージ不要、#83統合は#82提供後。 |
| QA ミカ（手動・探索） | [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) | R-06、既存E2E証跡 | ノア評価・オニキス不足確認後、狭幅・閉週の入口・空確定等に未確認が残る場合のみPO起動。実機はPO、架空データのみ。 |
| PMO ぺるる | [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82) [PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83) [PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) [PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) | PR最新判定・CI | #82 0171beaマージOK（統合CI・既存QA有効）。#83は後続、#93/#104独立QA待ち。#11方針A推奨をIssueに記録。#97/#98単独マージ不要。 |
| PMO ぺるる・エル・パスカル | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) | #47と既存設計 | Cycle_4をリファクタリングのドック週として準備。範囲・到達条件・回帰・負担を整理。Cycle_3は計画、機能追加をCycle_4に確約しない。 |
| PMO ぺるる・関係部門 | [#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) | #49と今週の対象PR | チェックリストのパイロットを継続、実際の効果と負担を週末に確認。 |
| 広報 れと | 個別依頼なし | 工房新聞・既存広報ルール | 既存の活動を維持。PMOから必要な依頼がある時のみ開発側を参照。 |

## 未完了引き継ぎ

### 今週の利用者価値

- [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15)：正式保存A・残仕様確定、#93 84713fe修正・#97 E2E統合・CI成功。最新独立QAと最小実機確認待ち。後続#74〜#77は別管理。
- [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11)：方針A推奨、目的地参照表示PR #104 22e1561独立QA待ち。公開後に自然な会議保存・再読込、翌週方針参照、目的地表示を受入（既済観点再実施不要）。
- [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13)：W1a #85/W1b #81提供済み。W1bは4Lの補助質問＋既存自由記述1欄（個別入力なし）、PO受入待ち。個別4Lは#94、MVL等は容量次第。
- [#92](https://github.com/laitoncitron/quete-de-100-jours/issues/92)：先行要件化継続、#94個別4LをCycle_5唯一の有力候補として優先。#95/#96・#99〜103は候補、実装確約なし。Cycle_4ドック週。
- [#31](https://github.com/laitoncitron/quete-de-100-jours/issues/31)：PR #84/#89提供済み、PO表示受入済み、ノア最終品質評価合格・クローズ推奨。統合回帰は#13/#68へ引継ぎ（Issueはopen）。

### PR提供待ち（Cycle_2からの残り）

- [PR #81](https://github.com/laitoncitron/quete-de-100-jours/pull/81)（#13 W1b）：head `d64fa7d`、POマージ済み（`e37fd69`）・Pages公開成功。受入残は通常利用で4L開閉と自由記述確認。
- [PR #82](https://github.com/laitoncitron/quete-de-100-jours/pull/82)（#78）head `0171bea`：マージOK、PO最終マージ待ち。Safari長文表示・タップは公開後確認可。[PR #83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)（#68）head `c65d235`：#82提供後統合・PMO再判定。
- #81/#82/#83とも最新headでqa-ci・Pages PR build成功。コードが変わった場合は差分とCIを再照合。実機未実施を合格扱いしない。

### 運用・後続候補（今週の着手確約なし）

- BA-PMO/DEV/QA-006：[#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) ドック週の計画。BA-PMO/DEV/QA-008：[#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49) チェックリストの試行評価。
- PMO-DEV-001／PMO-DEV-001-038：[#35](https://github.com/laitoncitron/quete-de-100-jours/issues/35)、[#38](https://github.com/laitoncitron/quete-de-100-jours/issues/38) 対応時期・既存仕様再照合。#36/#37は提案、#17は後続。BA-PMO-009：[#51](https://github.com/laitoncitron/quete-de-100-jours/issues/51) 編集導線の後続調整。
- QA-PMO-001：Projects登録・QAビューの確認はPMOの残作業。POに転送しない。
- PMO-OPS-003：週次切替時の前倒し・未完了引継ぎを維持。

履歴：[Cycle_1](docs/history/crew-board-cycle-01.md)／[Cycle_2](docs/history/crew-board-cycle-02.md)／[週次退避手順](docs/history/README.md)。完了済みの履歴は現行の起動指示ではない。

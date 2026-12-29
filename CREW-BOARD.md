# 船内伝言板 | Crew Message Board

## 今週の担当キュー｜Cycle_4（2026-12-27〜2027-01-02 JST）

**テーマ：次の旅を軽やかにするドック週。** 現行新版の普段の使い方・記録を守りながら、小さく安全に変更できる設計を整える。
更新：2026-12-29 JST／PMOぺるる。対象：[Milestone 4](https://github.com/laitoncitron/quete-de-100-jours/milestone/4)。

- 必達 [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) の挙動維持抽出1PRは公開・自然受入済、回帰テスト専用PR #110統合・Pages成功。次点 [#107](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8154291445) は容量再判定で今期実装見送り・後続候補。
- #106の試行/新機能/#94以降は今期開発外。#11/#15は自然な利用時のPO受入のみ。#13/#68の残確認も自然利用で拾う。
- [現行要件正本](docs/requirements.md) のBA-20261226-LEGACY-SCOPEを優先。旧版専用救済・移行・旧互換試験は対象外、データ消去指示なし。現行新版記録・JSON往復・競合保護は維持。
- PMOのみ全体巡回。PMO・BA・DEVの4時間試行と随時起動、ピポ朝晩8:20/20:20 JST軽量巡回＋随時手動、他QAは必要時手動、広報既存運用を維持。掲載＝起動・受領ではない。
- 詳細QAは外部AI（オニキス＝自動化、ノア＝設計・補助レビュー、ミカ＝手動・探索）が必要に応じて分担し、ピポが証跡を独立評価して最終品質判断。
- 各担当は自分宛ての行と指定Issue/PR、最小限のファイルを参照。結果はIssue/PRへ、担当行のみ最新mainへ最小差分更新可（[共通ルール](AGENTS.md#prと連携)）。ソース最終マージ・受入はPO。
- 依存のない作業は継続。必要な独立QAを省略しない。未確定仕様の実装、無断公開、重いローカルコマンドは禁止。

| 担当 | 対象 | 最小参照パス | 次の行動（起動時の依頼） |
| --- | --- | --- | --- |
| DEV パスカル（先行） | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-8087237493) | 既存saveToNewStore・関連テスト | [PR #108](https://github.com/laitoncitron/quete-de-100-jours/pull/108) 34678b9 保存要求生成抽出。Node64/64・単体/ブラウザCI・Pages build成功。実機未実施。[隔離Chromium再送証跡](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8120386071) 応答喪失時の入力保持・同ID再送・世代と成功表示各1回を確認。ピポ最終OK・PMOマージOK、12/28 PO統合4bb213a・[Pages配信成功](https://github.com/laitoncitron/quete-de-100-jours/actions/runs/52215603335)、公開3ファイル一致。[PO自然受入OK](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8145410278)。#47 ブラウザ回帰は別PR。 [12/30 PO追加依頼：設計学習docs](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-8203370266) を通常キューで作成（変更前後・設計判断・効果/根拠・非変更・リスク、既存証跡参照）。文書のみ、製品再変更/試験不要。 |
| DEV パスカル（準備） | [#107](https://github.com/laitoncitron/quete-de-100-jours/issues/107)・[#13 W2](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | requirements.md、R-05、Issue本文 | [#107縮小見積・整理範囲・切戻し案](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8116625850) DEV2〜3.5人日、後続整理0.5〜1人日別。ピポ設計評価受領、[PMO容量判断](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8118611377)：#47配信確認済・容量再判定まで着手保留、12/29目安再判定。[実稼働枠・PR提出見込み回答済](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8151977236)。[PMO今期繰越決定](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8154291445)。[#13次期必達](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8154292253)。[DEV照合済](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8186433465)。保存設計変更不要、DEV 1.5〜3人日維持、独立QA・CI・PO別。#107等に依存せずCycle_5早期にMVL単独提供を推奨。今期実装・試験なし。 |
| QA ピポ（主担当） | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-7971924761) | 既存Node/ブラウザ/CI証跡とPR最新差分 | [PR #108](https://github.com/laitoncitron/quete-de-100-jours/pull/108) `34678b9` [独立最終QA OK](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8132999346)：DEV隔離Chromium証跡8120386071を独立再評価、公開前残条件なし。実機Safari・切戻し・公開未実施。PMO判定・PO自然受入済。[PR #110](https://github.com/laitoncitron/quete-de-100-jours/pull/110) `70129f0` テスト専用差分、12/29 [独立QA OK](https://github.com/laitoncitron/quete-de-100-jours/pull/110#issuecomment-8167646490)：設計・assert・対象SHA CI成功を照合、公開前追加条件なし。成功通知回数の厳密計測は非阻害改善余地。再実行・実機未実施。[PMOマージOK](https://github.com/laitoncitron/quete-de-100-jours/pull/110#issuecomment-8172454989)・PO統合済。 |
| QA ピポ（準備） | [#107](https://github.com/laitoncitron/quete-de-100-jours/issues/107) | LEGACY-01〜04現行版、既存独立評価 | [BA-C03-LEGACY-QA 差分設計評価完了](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8116217476)。入口/JSONなし初回出航/既存航海継続/現行JSON・競合保護は必須。#107今期繰越。現時点は設計評価。[#13 W2次期必達](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8154292253)：[#13 ノア設計・DEV回答受領／PMO引継ぎ](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8186631836)：既存QA/DEV設計・MVL-01〜03と照合し、必要差分/公開前必須と事後/独立QA見積変更要否を評価。今期実装・試験なし。 [12/30 独立設計差分評価完了](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8203105318)：MVL-01〜03/既存QA・DEV・ノア原文照合、QA0.75〜1.5人日維持、狭幅通常操作・保存保護は公開前必須、軽微外観のみ事後可。次期実装head/CI評価待ち。 |
| BA エル | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) [#107](https://github.com/laitoncitron/quete-de-100-jours/issues/107) | requirements.md・該当Issue | #47仕様変更なし。#107 [BA-C03-107-REBASE](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8087874253)で本文・要件整合済。追加仕様相談/DEV・ピポ回答のみ対応、先行候補の重複調査なし。 [#108 BA仕様差分確認](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8101655118)（BA-C04-047-SPEC、head `34678b9269a0495454ea3c389af05f491f01a1ba`）：静的差分の仕様範囲に異議なし・新仕様なし／ピポ最終OK・PMOマージOK、BA実動作/実機未確認。[#107 DEV/QA回答受領・仕様補足](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8119489339)（BA-C04-107-DESIGN-ACK、正本b7ccd0d）：日付跨ぎ結果不明時の出港日・同一記録保持、退避時の新版アクセス/明示選択を明確化、DEV2〜3.5人日＋QA等、後続整理別。[PMO今期繰越決定](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8154291445)。BA追加仕様待ちなし、実装/試験/公開なし。 [#109 R-10確定](https://github.com/laitoncitron/quete-de-100-jours/issues/109#issuecomment-8152050402)：BA-C04-109-EXPORT-DATE／文書ac92a30d、出力開始の端末ローカル日・同日複数・現行新版復元無影響、EXPORT-01〜03。BA準備完了。 [#79 R-05最小仕様確定](https://github.com/laitoncitron/quete-de-100-jours/issues/79#issuecomment-8152050798)：BA-C04-079-DIALOGUE-FIRST／文書b110a56e、入力前の任意対話・記録取込初期OFF/本人確認・#94非依存、DIALOGUE-01〜03。BA準備完了。両件PMO次期採否/容量/順序、採用時DEV見積・ピポ独立レビュー待ち。今期実装/テスト/公開なし、PO追加作業なし。 [#13 W2 MVL](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8152296063)：**PO明示Cycle_5必達**（BA-C04-013-MVL-MUST、R-05文書55fb0c50）。任意選択/手入力/解除・正式保存/再表示、MVL-01〜03。既存見積/設計を再利用、BA-PMO-20261228-MVL-MUST：[PMO必達枠受領](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8154292253)。今期実装なし。 |
| QA ノア（設計・補助） | [#13 W2](https://github.com/laitoncitron/quete-de-100-jours/issues/13) | docs/features/save-point.md、app/voyage-council-transaction.js | [設計差分案提出](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8186586950)：M1〜M7/P1〜P2・保護リスク/回帰範囲、既存QA/DEV原文・MVL-01〜03未参照。PMO照合済、ピポ独立差分評価へ。実装・試験なし、ノア再起動不要。 |
| QA オニキス（自動化） | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47)・[PR #110](https://github.com/laitoncitron/quete-de-100-jours/pull/110) | tests/browser・qa-ci | 12/28：PR #110 `70129f0` 回帰1件追加（架空データ・製品変更なし）、[提出報告](https://github.com/laitoncitron/quete-de-100-jours/issues/47#issuecomment-8151953606)、POローカル2/2報告・単体/ブラウザ/Pages build成功。ピポ独立QA OK・PMOマージOK、PO統合・配信確認済。追加依頼なし。 |
| QA ミカ（探索） | 個別依頼待ち | 対象PR・必要差分 | 必要な探索観点が明確な時のみ手動。架空データ、実機はPO。 |
| PMO ぺるる | [#47](https://github.com/laitoncitron/quete-de-100-jours/issues/47) [#107](https://github.com/laitoncitron/quete-de-100-jours/issues/107) | Issue/PR・CI・計画 | [#108 マージOK（34678b9）](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8137386474) ピポ最終OK・CI成功、12/28 PO統合済（4bb213a）。[main Pages成功](https://github.com/laitoncitron/quete-de-100-jours/actions/runs/52215603335)、qa-ciはPR時のみ。[PO自然受入OK](https://github.com/laitoncitron/quete-de-100-jours/pull/108#issuecomment-8145410278)：既存日誌の保持・再表示、新規保存・再表示ともOK。[#110 マージOK](https://github.com/laitoncitron/quete-de-100-jours/pull/110#issuecomment-8172454989) `70129f0`、main向けテスト専用・CI/ピポ独立QA成功、[PO統合・Pages成功](https://github.com/laitoncitron/quete-de-100-jours/pull/110#issuecomment-8174952578)（a21416e）、追加実機不要。[#107今期繰越決定](https://github.com/laitoncitron/quete-de-100-jours/issues/107#issuecomment-8154291445)：安全な提供枠未確保。[#13 Cycle_5必達](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8154292253)：MVL正式保存/再表示、DEV1.5〜3＋QA0.75〜1.5人日・CI/PO優先確保。 [12/30 ピポ独立設計差分評価OK](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8203105318)受領、見積維持・次期最優先枠継続。実装head/CI/実機評価は次期、今期追加起動不要。[#109](https://github.com/laitoncitron/quete-de-100-jours/issues/109#issuecomment-8151862088) 次期早期提供候補、[#79](https://github.com/laitoncitron/quete-de-100-jours/issues/79#issuecomment-8151862406) 次期対話先行候補。今期実装外。 |
| PMO・関係部門 | [#49](https://github.com/laitoncitron/quete-de-100-jours/issues/49#issuecomment-8083984015) | 朝画面に対象差分があるPR | 対象差分時のみチェックリスト限定試行、対象ID/固有発見有無/追加確認時間を既存PRに一行で記録。対象なしなら待機。 |
| 広報 れと | 個別依頼なし | 工房新聞・既存広報ルール | 既存活動を維持。必要時のみ参照。 |

## 未完了引き継ぎ

### 既提供・自然受入（追加開発指示なし）

- [#11](https://github.com/laitoncitron/quete-de-100-jours/issues/11)：[PR #104](https://github.com/laitoncitron/quete-de-100-jours/pull/104) マージ3cfab53・[Pages成功](https://github.com/laitoncitron/quete-de-100-jours/actions/runs/51047958526)。次回自然会議で目的地表示・保存/再読込・翌週方針参照を受入。
- [#15](https://github.com/laitoncitron/quete-de-100-jours/issues/15)：[PR #93](https://github.com/laitoncitron/quete-de-100-jours/pull/93) マージcfd2ce1・[Pages成功](https://github.com/laitoncitron/quete-de-100-jours/actions/runs/51053822964)。独立QA・隔離Mac Safari確認済。自然DAY29で入口/保存/再表示/コピーを受入。後続#74〜77は別。
- [#13](https://github.com/laitoncitron/quete-de-100-jours/issues/13)：W1a #85/W1b [#81](https://github.com/laitoncitron/quete-de-100-jours/pull/81)提供済み、4L補助問い開閉/自由記述受入残。W2 MVL [今期開発外](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-7950883024)、個別4Lは#94。
- [#68](https://github.com/laitoncitron/quete-de-100-jours/issues/68)：[#83](https://github.com/laitoncitron/quete-de-100-jours/pull/83)公開・歓迎文表示受入済、朝夜別・二重表示等は自然利用で拾う。任意入力案内A/Bは別候補、今期実装外。
- #31/#78/#92はクローズ確認済み。#81/#82/#83/#93/#104は公開済み。Open PR 0件（開始時点）。既存CI/QA証跡の適用範囲を確認し、不要な重複試験は行わない。

### 今期の品質・改善評価

- #47：基準SHAと最新head、現行挙動同一、必要回帰と公開/切戻しを記録。保存形式・世代の意味を変える必要が出たら縮小または停止。
- DEVは変更前後・設計判断、必要ならURL・架空ファイル・期待結果・終了方法をまとめて提示。ピポは不足と未実施・残条件を明示。PMOは品質・保守性・PO負担を次のセーブポイントで比較（実測なしは不明）。
- #107：現行新版の保護を一体で満たす最小提供範囲。旧専用整理は別、現行データ削除なし。今期繰越決定。
- #49：追加の測定専用作業や管理表なし。朝画面の対象差分なしなら休止。

### 後続棚（今サイクル着手なし）

- [#13 W2 MVL](https://github.com/laitoncitron/quete-de-100-jours/issues/13#issuecomment-8154292253)：PO明示のCycle_5必達。次期最優先枠を確保し、他候補は容量/順序を比較。
- [#94](https://github.com/laitoncitron/quete-de-100-jours/issues/94)：Cycle_5有力・未採用。旧版ゲート解除、現行新版の保存/JSON/競合保護維持。#95/#96/#99〜103の先行仕様は個別IssueとCycle_3履歴に保持。
- [#106](https://github.com/laitoncitron/quete-de-100-jours/issues/106)：端末間保存の手動JSON/API段階案・設計証跡は同Issue。試行/契約/実装なし。
- #35/#38/#36/#37/#17/#51等、既存改善候補はバックログ維持。PMO-DEV-001/038・BA-PMO-009の経緯はCycle_3履歴。QA-PMO-001 Projects登録/QAビューはPMO残作業、POに転送しない。

履歴：[Cycle_1](docs/history/crew-board-cycle-01.md)／[Cycle_2](docs/history/crew-board-cycle-02.md)／[Cycle_3](docs/history/crew-board-cycle-03.md)／[週次退避手順](docs/history/README.md)。過去の指示は現行依頼ではない。

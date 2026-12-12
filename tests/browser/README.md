# Issue #12 コピー専用日誌の独立QA

DAY 10〜15の候補を、専用PRの固定コミットをチェックアウトして検証します。DAY 9は既存のコピー専用版、DAY 8以前は既存の保存日誌です。

```sh
git rev-parse HEAD
node --test tests/cycle-01.test.mjs
pnpm --dir tests/browser install --frozen-lockfile
pnpm --dir tests/browser exec playwright install chromium webkit
pnpm --dir tests/browser test
```

Playwrightは127.0.0.1:48192だけを使います。各ケースは新規コンテキストと架空v1原本を使い、時計とクリップボード成功・拒否を模擬します。失敗時のトレースは `tests/browser/test-results/` に保存されます。

- 境界と入口。DAY 8通常保存と再読込、DAY 9/10/15の朝・夜・My Ship・海図、未来日無効、DAY 16当日不可・過去日指定、対象日とコピー本文。
- 入力とデータ保護。非保存表示、保存ボタンなし、コピー拒否時の手動案内・入力保持、日付変更とタブ復帰、Storage API呼出0と原文一致、会議入力の非混入。
- 独立評価では仕様P12-01〜07およびIssue #12のP0/P1を照合し、既存テスト外の観点も確認してください。実端末のSafari・OSクリップボードと独立QA判定は別途記録します。

本番サイトを試験の起点にせず、実際の航海記録は使用しません。

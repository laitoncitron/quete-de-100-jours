# Quête de 100 jours

100日間の航海を通じて、自分の望む未来へ向かうためのアプリ。

## コンセプト

> 始まりを祝う。
>
> 途中を楽しむ。
>
> 到着を祝う。
>
> 旅を宝物にする。

目的地となる島を決め、毎日の小さな選択を積み重ねる。途中で立ち止まり、進路を見直しながら、自分の意思で航海を続ける。目標達成だけでなく、旅そのものを大切にする。

## 主な機能

- 出航（1/100）：目的地となる島と理想の状態を決める。
- 日次（2〜99/100）：朝の調子、今日の3つのクエスト、イラスト生成用プロンプト、夜の振り返り。
- 航路会議：週次の振り返りと翌週の方針。
- 寄港地：4週・7週・11週で旅と目的地を見直す。
- 着港（100/100）：100日間の旅を振り返り、記録する。
- 妖精への招待状：外部AIによる伴走を始めるためのプロンプト。

## ドキュメント

[全体要件](docs/requirements.md)・[サイクル1の開発範囲](docs/development/cycle-01.md)・[実装時の判断と検証](docs/development/cycle-01-implementation.md)

## 開発状況

サイクル1では出港準備からDAY 8までの航海日誌を利用できます。静的HTML・CSS・JavaScriptで動作します。

## ローカル起動とテスト

リポジトリの直下で `python3 -m http.server 8000` を実行し、[localhost:8000](http://localhost:8000/) をブラウザで開きます。

日付、保存、プロンプトの自動テストは Node.js 22 以降で `node --test tests/cycle-01.test.mjs` を実行します。

## GitHub Pages

初回のみ **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選びます。公開URLとカスタムドメインの設定はそのまま使用します。

`main` にマージすると、テスト成功後に `index.html` と `app/` が公開されます。手動で公開する場合は **Actions → Deploy GitHub Pages → Run workflow** を開き、`main` を選んで実行します。[GitHub Pages の公開元を設定する](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## データとプライバシー

個人の航海日誌、認証情報、APIキーなどはソースコードに含めない。

- 2026-12-06：週次機能の正式名称を「航路会議」に決定（旧称SavePoint）。

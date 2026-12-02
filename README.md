# 米10年−2年 金利差チャート：設置手順

ブログ（WordPress）に、毎日自動更新される金利差チャートを置くための手順。
所要時間は初回だけ30分くらい。以降は放置でOK。

## 全体の流れ

```
FRED API ──(毎朝 GitHub Actions)──> GitHubリポジトリの data/t10y2y.json
                                              │
WordPress のカスタムHTMLブロック ──(閲覧時に読み込み)──┘
```

## 1. FRED の APIキーを取る（無料）

1. https://fredaccount.stlouisfed.org/ でアカウント作成・ログイン
2. 「API Keys」から「Request API Key」→ 用途を一言書いて発行
3. 32文字のキーをメモ（あとでGitHubに登録する。ブログやコードには直接書かない）

## 2. GitHub リポジトリの設定（リポジトリは作成済み）

リポジトリ：https://github.com/madcocoa-coder/market-data （ファイル一式アップロード済み）

1. **Settings → General → 一番下の Danger Zone → Change visibility → Public**
   - ブログからJSONを読みに行くので公開が必要。中身は金利データとスクリプトだけ（APIキーは入らない）
2. **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `FRED_API_KEY`
   - Secret: 手順1のキー
3. **Settings → Actions → General → Workflow permissions** を「Read and write permissions」にして Save
4. **Actions タブ → Update T10Y2Y data → Run workflow** で手動実行
   - 緑になったら `data/t10y2y.json` ができている

以降は毎朝8:30（日本時間）に自動更新。

## 3. WordPress に貼る

1. 記事 or 固定ページで「カスタムHTML」ブロックを追加して、`wp-embed.html` の中身（1行）を全部貼る
2. プレビューで表示を確認して公開

`wp-embed.html` は見た目（`embed/yield-spread.css`）と動き（`embed/yield-spread.js`）を jsDelivr 経由で読み込むだけの短いコード。
WordPress は貼ったコードの改行を `<br>` や `<p>` に変えたり `&&` を書き換えたりするため、CSSとJSを直接貼ると壊れて
「読み込み中」のまま止まる（2026-12-02 に実際に発生）。そのため本体はリポジトリ側に置き、貼るコードは改行なしの1行にしている。

- DATA_URL や `EVENTS` は `embed/yield-spread.js` にある。直したら main に入れるだけでブログに反映される
  （jsDelivr のキャッシュで最大12時間ほど遅れる。急ぐときは https://purge.jsdelivr.net/gh/madcocoa-coder/market-data@main/embed/yield-spread.js を開く）
- 見た目や動きを変えたときは、ブログに貼ったコードの `?v=日付` も新しい日付に書き換える。スマホのブラウザは古いJS/CSSを数日抱えたままにするため、URLを変えないと新しい版が読まれない（2026-12-02 に拡大ボタンが出ない形で発生）

## Claudeのプロジェクトから参照する

Claude本体の「Dividend Portfolio」プロジェクトなどでは、プロジェクトのファイル追加から GitHub を選んで
`madcocoa-coder/market-data` を追加すれば、このリポジトリの中身を参照できる。

うまく出ないとき：
- 「データを読み込めませんでした」→ DATA_URL をブラウザで直接開いてJSONが見えるか確認
- グラフ自体が出ない → セキュリティ系プラグインやテーマが `<script>` を消していないか確認（管理者ユーザーで貼る）
- キャッシュ系プラグイン使用時は、JSは「遅延読み込み/結合」の対象から外すと安定

## 4. 出典表記（消さないこと）

FRED の規約上、チャートの下にある出典表記と「This product uses the FRED® API…」の一文は必須。

S&P500 の重ね線は、Robert Shiller 氏の公開データ（github.com/datasets/s-and-p-500、月次平均、
パブリックドメイン表示）を使っている。APIキー不要で、GitHub Actions が毎朝いっしょに取ってくる。
ただし指数の権利はS&P社にあるので、公開ブログで厳密に避けたい場合は、`<input ... id="gi-ys-stock" checked>`
の `checked` を外す（初期表示オフ）か、S&P入りの版は経営ダッシュボード側だけに置く。

## カスタマイズ

- 下落局面の追加・修正：`embed/yield-spread.js` の `EVENTS`
- S&P500を最初から表示しない：`id="gi-ys-stock"` の `checked` を外す
- 色：`embed/yield-spread.css` の `.gi-ys{ --ys-... }` のCSS変数
- 更新時刻：`.github/workflows/update-t10y2y.yml` の `cron`

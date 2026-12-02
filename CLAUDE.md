# market-data（yield-spread-prototype）

GitHub：https://github.com/madcocoa-coder/market-data （Duetのフォルダと同じ中身。正本はGitHub）

ブログ（gomi-investor.com、セルフホストWordPress）に置く「米10年−2年 金利差」チャートの試作。

## 仕組み
- データ：FRED T10Y2Y。GitHub Actions（`.github/workflows/update-t10y2y.yml`）が毎朝 `scripts/fetch_t10y2y.py` を実行し、
  週次平均の履歴＋日次の最新値を `data/t10y2y.json` に書いてコミット
- 表示：`wp-embed.html` をWordPressのカスタムHTMLブロックに貼る。Chart.js 4.4.1（jsDelivr）でJSONを描画
- JSON形式：`{series_id, source, updated, latest:{date,value}, data:[[YYYY-MM-DD, value], ...]}`
- 赤塗り＝逆イールド、グレー帯＝S&P500の主な下落局面（`EVENTS` に手書き）
- S&P500重ね線：Shillerデータ（datasets/s-and-p-500 の月次CSV）を同じスクリプトで取得し `sp500:[[YYYY-MM-01, price],...]` に格納。右軸・対数、チェックボックスで表示切替（初期オン）
- 通知（金利差が0に近づいたら）はClaude Duetのメインチャット側で設定（このフォルダの対象外）

## 決めごと
- S&P500はShillerの公開データ（PDDL表示）を使う。FREDのSP500系列は使わない（S&P DJIの事前許可が必要なため）
- FREDの出典表記とAPI非承認の一文は消さない
- APIキーはGitHub Secretsのみ。コード・記事に書かない

## ファイル
- `wp-embed.html`：WordPressに貼る1行のスニペット（HTMLのみ。CSS/JSはjsDelivr経由で `embed/` から読む。WordPressが改行を<br>/<p>に変えてインラインのCSS/JSを壊すため、貼る側は改行なしの1行を保つこと。チャート内に `<p>` を使わない：WP QUADS の「記事の中ほど」広告が `</p>` の位置に差し込まれ、チャートの中に広告が入るため）
- `embed/yield-spread.css` / `embed/yield-spread.js`：チャート本体（DATA_URL・EVENTSはJS側）。変更したら貼るコードの `?v=日付` を上げる（WordPressの金利差ページ page_id=3723 も書き換える）
- `scripts/fetch_t10y2y.py`：取得スクリプト（標準ライブラリのみ）
- `.github/workflows/update-t10y2y.yml`：毎日実行
- `data/t10y2y_preview.json`：プレビュー用サンプル（1976〜2019週次＋2020〜月次）。本番では使わない
- `README.md`：設置手順

# PROGRESS

## 2026-12-01
- 調査：金利差はFRED T10Y2Yで取得・公開可、S&P500指数は公開表示に許可が必要、予想EPSは無料継続ソースなし（実績EPSで代替可）
- 試作：`wp-embed.html`（Chart.js、期間切替、逆イールド赤塗り、下落局面の帯、出典表記）を作成
- 雛形：`scripts/fetch_t10y2y.py`（ダミー応答で動作確認済み）と GitHub Actions ワークフローを作成
- プレビューページを公開（サンプルデータ）

- 要望対応：S&P500の重ね表示（右軸・対数、切替つき）を追加。取得スクリプトにShiller月次CSVを追加（実データで取得確認済み）
- 通知（金利差0付近）はメインチャット側で設定することに

- GitHubに madcocoa-coder/market-data を作成（非公開で作成）してファイル一式をpush。DATA_URLを設定済み

## 次にやること（殿下側）
- リポジトリをPublicに変更 → FRED APIキー取得 → Secrets登録 → Workflow権限をRead and write → 手動実行
- wp-embed.html を WordPress に貼る
- Claude本体のプロジェクトにGitHubからリポジトリを追加

## 未着手・アイデア
- PERバンド（実績EPS版、18/23/28倍）は経営ダッシュボード側に置く案

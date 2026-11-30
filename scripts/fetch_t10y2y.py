#!/usr/bin/env python3
"""FRED から米10年−2年金利差（T10Y2Y）を、Shiller データから S&P500（月次）を取得して
data/t10y2y.json に書き出す。

- 標準ライブラリだけで動く（pip install 不要）
- APIキーは環境変数 FRED_API_KEY から読む（GitHub の Secrets に登録する）
- 履歴は週次平均（金曜終わり）、最新値は日次の直近値
- S&P500 は Robert Shiller 氏のデータを整形した github.com/datasets/s-and-p-500 の月次CSV（APIキー不要）
  取得に失敗したときは前回の値をそのまま残す
"""
import csv
import io
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

API = "https://api.stlouisfed.org/fred/series/observations"
SERIES = "T10Y2Y"
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "t10y2y.json")
SP500_CSV = "https://raw.githubusercontent.com/datasets/s-and-p-500/main/data/data.csv"
MIN_POINTS = 2000  # 取得件数がこれ未満なら壊れたとみなして上書きしない


def fetch(params):
    key = os.environ.get("FRED_API_KEY")
    if not key:
        sys.exit("FRED_API_KEY が設定されていません")
    q = {"series_id": SERIES, "api_key": key, "file_type": "json"}
    q.update(params)
    url = API + "?" + urllib.parse.urlencode(q)
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)["observations"]


def clean(obs):
    out = []
    for o in obs:
        if o["value"] in (".", ""):
            continue  # 休場日などの欠損
        out.append([o["date"], round(float(o["value"]), 2)])
    return out


def fetch_sp500(start="1976-06-01"):
    with urllib.request.urlopen(SP500_CSV, timeout=60) as r:
        text = r.read().decode("utf-8")
    out = []
    for row in csv.DictReader(io.StringIO(text)):
        if row["Date"] >= start and row.get("SP500"):
            out.append([row["Date"], round(float(row["SP500"]), 2)])
    return out


def previous_sp500():
    try:
        with open(OUT, encoding="utf-8") as f:
            return json.load(f).get("sp500", [])
    except (OSError, ValueError):
        return []


def main():
    weekly = clean(fetch({
        "frequency": "w",
        "aggregation_method": "avg",
        "observation_start": "1976-06-01",
    }))
    daily_tail = clean(fetch({"sort_order": "desc", "limit": 10}))

    if len(weekly) < MIN_POINTS or not daily_tail:
        sys.exit(f"データ件数が少なすぎます（週次 {len(weekly)} 件）。前回のファイルを残します。")

    try:
        sp500 = fetch_sp500()
        if len(sp500) < 500:
            raise ValueError(f"S&P500 の件数が少ない（{len(sp500)} 件）")
    except Exception as e:  # S&P500 が取れなくても金利差は更新する
        print(f"警告: S&P500 を取得できませんでした（{e}）。前回の値を使います。")
        sp500 = previous_sp500()

    latest_date, latest_value = daily_tail[0]
    payload = {
        "series_id": SERIES,
        "source": "Federal Reserve Bank of St. Louis, FRED",
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "latest": {"date": latest_date, "value": latest_value},
        "data": weekly,
        "sp500": sp500,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    print(f"OK: 週次 {len(weekly)} 件, 最新 {latest_date} = {latest_value}, S&P500 月次 {len(sp500)} 件")


if __name__ == "__main__":
    main()

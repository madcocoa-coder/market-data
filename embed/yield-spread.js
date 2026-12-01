/* 米10年−2年 金利差チャート（wp-embed.html から読み込む）。Chart.js 4.4.1 が先に読み込まれている前提 */
(function () {
  // ▼ ここを自分の JSON の URL に書き換える
  var DATA_URL = "https://raw.githubusercontent.com/madcocoa-coder/market-data/main/data/t10y2y.json";

  // S&P500 の主な下落局面（高値→安値）。数字はおおよその終値ベース下落率。
  var EVENTS = [
    { from: "1980-11-28", to: "1982-08-12", name: "高金利不況", dd: -27 },
    { from: "1990-07-16", to: "1990-10-11", name: "湾岸危機・景気後退", dd: -20 },
    { from: "2000-03-24", to: "2002-10-09", name: "ITバブル崩壊", dd: -49 },
    { from: "2007-10-09", to: "2009-03-09", name: "世界金融危機", dd: -57 },
    { from: "2020-02-19", to: "2020-03-23", name: "コロナショック", dd: -34 },
    { from: "2022-01-03", to: "2022-10-12", name: "利上げ局面", dd: -25 },
    { from: "2025-02-19", to: "2025-04-08", name: "関税ショック", dd: -19 }
  ];

  var root = document.getElementById("gi-ys");
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };

  function toYear(iso) {
    var d = new Date(iso + "T00:00:00Z");
    var y = d.getUTCFullYear();
    var start = Date.UTC(y, 0, 1), end = Date.UTC(y + 1, 0, 1);
    return y + (d.getTime() - start) / (end - start);
  }
  function ym(iso) { var p = iso.split("-"); return p[0] + "年" + Number(p[1]) + "月"; }
  function fmt(v) { return (v > 0 ? "+" : "") + v.toFixed(2) + "%"; }
  function monthsBetween(a, b) {
    var x = a.split("-"), y = b.split("-");
    return (Number(y[0]) - Number(x[0])) * 12 + (Number(y[1]) - Number(x[1]));
  }
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  // 直近の逆イールド期間（3ヶ月未満の一時的なプラスはつなげる）
  function lastInversion(data) {
    var runs = [], cur = null;
    for (var i = 0; i < data.length; i++) {
      var d = data[i][0], v = data[i][1];
      if (v < 0) {
        if (cur && monthsBetween(cur.end, d) <= 3) cur.end = d;
        else { cur = { start: d, end: d }; runs.push(cur); }
      }
    }
    return runs.length ? runs[runs.length - 1] : null;
  }

  // 下落局面のグレー帯と番号を描くプラグイン
  var bandsPlugin = {
    id: "giBands",
    beforeDatasetsDraw: function (chart) {
      var x = chart.scales.x, area = chart.chartArea, ctx = chart.ctx;
      ctx.save();
      EVENTS.forEach(function (ev, i) {
        var x0 = Math.max(x.getPixelForValue(toYear(ev.from)), area.left);
        var x1 = Math.min(x.getPixelForValue(toYear(ev.to)), area.right);
        if (x1 <= area.left || x0 >= area.right) return;
        var w = Math.max(x1 - x0, 2);
        ctx.fillStyle = css("--ys-band");
        ctx.fillRect(x0, area.top, w, area.bottom - area.top);
        ctx.fillStyle = css("--ys-band-text");
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(i + 1), x0 + w / 2, area.top + 12);
      });
      ctx.restore();
    }
  };

  var chart, all, stock;

  function render(json) {
    all = json.data.map(function (r) { return { x: toYear(r[0]), y: r[1], d: r[0] }; });
    stock = (json.sp500 || []).map(function (r) { return { x: toYear(r[0]), y: r[1], d: r[0].slice(0, 7) }; });
    if (!stock.length) { $("gi-ys-stock").checked = false; $("gi-ys-stock").disabled = true; $("gi-ys-legend-stock").hidden = true; }
    var latest = json.latest || { date: json.data[json.data.length - 1][0], value: json.data[json.data.length - 1][1] };

    // 現在値と状態
    $("gi-ys-value").textContent = fmt(latest.value);
    $("gi-ys-date").textContent = latest.date + " 時点";
    var pill = $("gi-ys-pill");
    var inverted = latest.value < 0;
    pill.textContent = inverted ? "逆イールド中" : "順イールド";
    pill.classList.toggle("is-neg", inverted);

    var inv = lastInversion(json.data);
    var s = "";
    if (inv) {
      var len = monthsBetween(inv.start, inv.end) + 1;
      if (inverted) {
        s = ym(inv.start) + "から逆イールドが続いています（約" + len + "ヶ月）。";
      } else {
        var since = monthsBetween(inv.end, latest.date);
        s = "直近の逆イールドは" + ym(inv.start) + "〜" + ym(inv.end) + "（約" + len + "ヶ月）。解消から約" + since + "ヶ月です。";
      }
    }
    $("gi-ys-summary").textContent = s;
    if (json.updated) $("gi-ys-updated").textContent = "（データ更新：" + json.updated + "）";

    // 下落局面リスト
    var ol = $("gi-ys-events");
    ol.innerHTML = "";
    EVENTS.forEach(function (ev, i) {
      var li = document.createElement("li");
      var b = document.createElement("b"); b.textContent = i + 1;
      var t = document.createElement("span");
      t.textContent = ev.from.slice(0, 7).replace("-", ".") + "–" + ev.to.slice(0, 7).replace("-", ".") + " " + ev.name + "（" + ev.dd + "%）";
      li.appendChild(b); li.appendChild(t); ol.appendChild(li);
    });

    var grid = css("--ys-line"), muted = css("--ys-muted");
    chart = new Chart($("gi-ys-chart"), {
      type: "line",
      data: { datasets: [{
        label: "10年−2年 金利差", data: all, parsing: false,
        borderColor: css("--ys-pos"), borderWidth: 1.2, pointRadius: 0, pointHitRadius: 6, tension: 0,
        segment: { borderColor: function (c) { return (c.p0.parsed.y < 0 || c.p1.parsed.y < 0) ? css("--ys-neg") : undefined; } },
        fill: { target: { value: 0 }, above: css("--ys-pos-fill"), below: css("--ys-neg-fill") }
      }, {
        label: "S&P500", data: stock, parsing: false, yAxisID: "y2",
        borderColor: css("--ys-stock"), borderWidth: 1.6, pointRadius: 0, pointHitRadius: 6, tension: 0, fill: false,
        hidden: !$("gi-ys-stock").checked
      }] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: "x", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            // 各系列でカーソルに一番近い点だけ出す
            filter: function (item, i, items) {
              var cx = item.chart.tooltip.caretX;
              var best = items.filter(function (o) { return o.datasetIndex === item.datasetIndex; })
                .reduce(function (a, b) { return Math.abs(b.element.x - cx) < Math.abs(a.element.x - cx) ? b : a; });
              return best === item;
            },
            callbacks: {
              title: function (items) { return items[0].raw.d; },
              label: function (item) {
                return item.datasetIndex === 0 ? " 金利差 " + fmt(item.raw.y)
                  : " S&P500 " + Math.round(item.raw.y).toLocaleString("en-US") + "（" + item.raw.d + "）";
              }
            }
          }
        },
        scales: {
          x: { type: "linear", grid: { color: grid }, ticks: { color: muted, maxRotation: 0, autoSkip: true,
                 stepSize: 1, callback: function (v) { return Number.isInteger(v) ? String(v) : ""; } } },
          y: { grid: { color: function (c) { return c.tick.value === 0 ? muted : grid; }, lineWidth: function (c) { return c.tick.value === 0 ? 1.5 : 1; } },
               ticks: { color: muted, callback: function (v) { return v + "%"; } } },
          y2: { type: "logarithmic", position: "right", display: $("gi-ys-stock").checked, grid: { drawOnChartArea: false },
                ticks: { color: css("--ys-stock"), callback: function (v) {
                  return /^[125]0*$/.test(String(v)) ? Number(v).toLocaleString("en-US") : "";
                } } }
        }
      },
      plugins: [bandsPlugin]
    });
    setRange(0);
  }

  function setRange(years) {
    if (!chart) return;
    var last = all[all.length - 1].x;
    var min = years ? last - years : all[0].x;
    chart.options.scales.x.min = min;
    chart.options.scales.x.max = last;
    var span = last - min;
    chart.options.scales.x.ticks.stepSize = span > 30 ? 5 : span > 12 ? 2 : 1;
    chart.update();
    root.querySelectorAll(".gi-ys__ranges button[data-years]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Number(b.dataset.years) === years));
    });
  }
  $("gi-ys-stock").addEventListener("change", function () {
    var on = this.checked;
    $("gi-ys-legend-stock").hidden = !on;
    if (!chart) return;
    chart.setDatasetVisibility(1, on);
    chart.options.scales.y2.display = on;
    chart.update();
  });
  root.querySelectorAll(".gi-ys__ranges button[data-years]").forEach(function (b) {
    b.addEventListener("click", function () { setRange(Number(b.dataset.years)); });
  });


  // ── 拡大表示 ─────────────────────────────────────────
  // PC：要素を全画面に。Android：全画面＋横向きロック。
  // iPhone（要素の全画面に非対応）：画面いっぱいの重ね表示。縦持ちのときはチャートを90度回して横長で見せる
  var expandBtn = document.createElement("button");
  expandBtn.type = "button";
  expandBtn.className = "gi-ys__expand";
  expandBtn.setAttribute("aria-label", "チャートを拡大表示");
  expandBtn.textContent = "⤢ 拡大";
  var ranges = root.querySelector(".gi-ys__ranges");
  ranges.insertBefore(expandBtn, ranges.querySelector(".gi-ys__toggle"));

  var mode = null; // "fs"（ネイティブ全画面）| "overlay"（重ね表示）
  var fsEl = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
  var isMobile = function () { return window.matchMedia("(pointer: coarse)").matches; };
  var isPortrait = function () { return window.innerHeight > window.innerWidth; };

  function refresh() {
    var rotated = mode === "overlay" && isPortrait();
    root.classList.toggle("is-rotated", rotated);
    if (chart) {
      // 回転中はタッチ位置がずれるのでツールチップを止める
      chart.options.events = rotated ? [] : ["mousemove", "mouseout", "click", "touchstart", "touchmove"];
      chart.resize();
      chart.update();
    }
  }
  function enter() {
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (req) {
      try {
        var r = req.call(root, { navigationUI: "hide" });
        mode = "fs";
        root.classList.add("is-expanded");
        Promise.resolve(r).then(function () {
          if (isMobile() && screen.orientation && screen.orientation.lock) {
            screen.orientation.lock("landscape").catch(function () {});
          }
          refresh();
        }).catch(overlay);
        return;
      } catch (e) { /* 下の重ね表示へ */ }
    }
    overlay();
  }
  function overlay() {
    mode = "overlay";
    root.classList.add("is-expanded", "is-overlay");
    document.documentElement.classList.add("gi-ys-lock");
    refresh();
  }
  function exit() {
    if (mode === "fs" && fsEl()) {
      if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) {} }
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return; // 後片付けは fullscreenchange で
    }
    cleanup();
  }
  function cleanup() {
    mode = null;
    root.classList.remove("is-expanded", "is-overlay", "is-rotated");
    document.documentElement.classList.remove("gi-ys-lock");
    expandBtn.textContent = "⤢ 拡大";
    refresh();
  }
  expandBtn.addEventListener("click", function () {
    if (mode) { exit(); return; }
    enter();
    expandBtn.textContent = "✕ 閉じる";
  });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) {
    document.addEventListener(ev, function () { if (mode === "fs" && !fsEl()) cleanup(); else refresh(); });
  });
  window.addEventListener("resize", function () { if (mode) refresh(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mode === "overlay") cleanup(); });

  fetch(DATA_URL, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () {
      $("gi-ys-pill").textContent = "データを読み込めませんでした";
      $("gi-ys-summary").textContent = "時間をおいて再読み込みしてください。";
    });
})();

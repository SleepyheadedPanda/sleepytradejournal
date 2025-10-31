/* ────────────────────────────────────────────────
📊 analytics.js — Misty Horizon Edition (v4)
───────────────────────────────────────────────────
Includes:
• expectancy()     → rolling expectancy and stats
• rHistogram()     → R-multiple histogram generator
• dailyPnLHeatmap()→ daily PnL aggregation
• streaks()        → consecutive win/loss tracker
• profitFactor()   → total profit factor
• maxDrawdown()    → equity curve drawdown
• volatilityIndex()→ rolling standard deviation
─────────────────────────────────────────────────── */

//
// 1️⃣ Expectancy — rolling average win/loss expectancy
//
export function expectancy(trades, windowSize = 50) {
  const nets = trades.map((t) => t.Net || 0);
  const results = [];

  for (let i = 0; i < nets.length; i++) {
    const window = nets.slice(Math.max(0, i - windowSize + 1), i + 1);
    const wins = window.filter((v) => v > 0);
    const losses = window.filter((v) => v < 0);

    const avgWin = wins.length ? avg(wins) : 0;
    const avgLoss = losses.length ? Math.abs(avg(losses)) : 0;
    const winRate = window.length ? wins.length / window.length : 0;

    const ev = winRate * avgWin - (1 - winRate) * avgLoss;

    results.push({ index: i, ev, winRate, avgWin, avgLoss });
  }

  return results;
}

//
// 2️⃣ R-Multiple Histogram — distribution of R values
//
export function rHistogram(trades, bins = 12) {
  const values = trades.map((t) => t.R || 0);
  if (!values.length) return { labels: [], counts: [] };

  const min = Math.min(...values, -2);
  const max = Math.max(...values, 5);
  const size = (max - min) / bins;
  const counts = Array(bins).fill(0);

  values.forEach((v) => {
    const idx = Math.min(bins - 1, Math.max(0, Math.floor((v - min) / size)));
    counts[idx]++;
  });

  const labels = Array.from({ length: bins }, (_, i) => {
    const from = (min + i * size).toFixed(2);
    const to = (min + (i + 1) * size).toFixed(2);
    return `${from} → ${to}`;
  });

  return { labels, counts };
}

//
// 3️⃣ Daily PnL Heatmap — PnL grouped by trade date
//
export function dailyPnLHeatmap(trades) {
  const map = {};

  trades.forEach((t) => {
    const day = (
      t.TradeDay || (t.EnteredAt ? t.EnteredAt.split("T")[0] : "unknown")
    ).slice(0, 10);
    map[day] = (map[day] || 0) + (t.Net || 0);
  });

  return map; // { '2025-09-29': 123.45, ... }
}

//
// 4️⃣ Streaks — consecutive win/loss tracking
//
export function streaks(trades) {
  const data = [];
  let current = { type: null, count: 0 };

  for (const t of trades) {
    const isWin = t.Net > 0;
    if (isWin === current.type) current.count++;
    else {
      if (current.type !== null) data.push(current);
      current = { type: isWin, count: 1 };
    }
  }
  if (current.type !== null) data.push(current);

  return data;
}

//
// 5️⃣ Profit Factor — ratio of gross profits to gross losses
//
export function profitFactor(trades) {
  const profits = trades.filter((t) => t.Net > 0).reduce((a, b) => a + b.Net, 0);
  const losses = trades.filter((t) => t.Net < 0).reduce((a, b) => a + Math.abs(b.Net), 0);
  return losses === 0 ? profits : profits / losses;
}

//
// 6️⃣ Max Drawdown — from cumulative equity curve
//
export function maxDrawdown(trades) {
  const equity = [];
  let runningTotal = 0;
  let maxPeak = 0;
  let maxDD = 0;

  for (const t of trades) {
    runningTotal += t.Net || 0;
    maxPeak = Math.max(maxPeak, runningTotal);
    maxDD = Math.max(maxDD, maxPeak - runningTotal);
    equity.push(runningTotal);
  }

  return { maxDrawdown: -maxDD, equity };
}

//
// 7️⃣ Volatility Index — rolling standard deviation (default 20 trades)
//
export function volatilityIndex(trades, windowSize = 20) {
  const nets = trades.map((t) => t.Net || 0);
  const result = [];

  for (let i = 0; i < nets.length; i++) {
    const window = nets.slice(Math.max(0, i - windowSize + 1), i + 1);
    const stdDev = stdev(window);
    result.push({ index: i, volatility: stdDev });
  }

  return result;
}

//
// 🧮 Utility Functions
//
function avg(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function stdev(arr) {
  if (arr.length <= 1) return 0;
  const mean = avg(arr);
  const variance = avg(arr.map((x) => (x - mean) ** 2));
  return Math.sqrt(variance);
}

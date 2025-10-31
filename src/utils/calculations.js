/* ────────────────────────────────────────────────
📐 calculations.js — Misty Horizon Edition (v3)
───────────────────────────────────────────────────
Includes:
• parseNumber() — safely parses numeric values
• toDateKey() — normalizes timestamps
• computeTrades() — full trade computation engine
• getStats() — summarized analytics (PnL, win%, etc.)
─────────────────────────────────────────────────── */

export function parseNumber(v) {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(String(v).replace(/[^0-9.-]/g, ""));
  return isNaN(n) ? 0 : n;
}

export function toDateKey(s) {
  if (!s) return "unknown";
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  try {
    return String(s).split(" ")[0].slice(0, 10);
  } catch {
    return "unknown";
  }
}

/**
 * Computes trade-level metrics and derived stats.
 * Includes Net, Gross, R, Balance, Drawdown, Cumulative, etc.
 */
export function computeTrades(rows = [], settings = { start: 50000, target: 3000, maxDD: 2000, riskPerTrade: 100 }) {
  const trades = rows.map((row) => ({
    Id: row.Id || row.id || Math.random().toString(36).slice(2, 9),
    ContractName: row.ContractName || row.Contract || "",
    EnteredAt: row.EnteredAt || row.Entered || "",
    ExitedAt: row.ExitedAt || row.Exited || "",
    EntryPrice: parseNumber(row.EntryPrice || row.Entry || 0),
    ExitPrice: parseNumber(row.ExitPrice || row.Exit || 0),
    Fees: parseNumber(row.Fees || 0),
    PnL: row.PnL !== undefined && row.PnL !== "" ? parseNumber(row.PnL) : null,
    Size: parseNumber(row.Size || 1),
    Type: row.Type || row.Side || "",
    TradeDay: row.TradeDay || (row.EnteredAt ? toDateKey(row.EnteredAt) : ""),
    TradeDuration: row.TradeDuration || "",
    Strategy: row.Strategy || "Supply & Demand",
    Emotion: row.Emotion ? (Array.isArray(row.Emotion) ? row.Emotion : [row.Emotion]) : [],
    Session: row.Session || "",
    Notes: row.Notes || "",
  }));

  // Sort trades chronologically
  trades.forEach((t) => (t._ts = t.EnteredAt ? new Date(t.EnteredAt) : t.TradeDay ? new Date(t.TradeDay) : new Date(0)));
  trades.sort((a, b) => a._ts - b._ts);

  let running = settings.start;
  let cumulative = 0;
  let accountHigh = running;
  const dailyHighs = {};
  const processed = [];

  for (const t of trades) {
    let gross = t.PnL;
    if ((gross === null || gross === undefined) && t.EntryPrice && t.ExitPrice) {
      if (String(t.Type || "").toLowerCase().includes("short"))
        gross = (t.EntryPrice - t.ExitPrice) * (t.Size || 1);
      else gross = (t.ExitPrice - t.EntryPrice) * (t.Size || 1);
    }
    gross = parseNumber(gross);
    const net = gross - parseNumber(t.Fees || 0);

    cumulative += net;
    running += net;
    if (running > accountHigh) accountHigh = running;

    const dayKey = toDateKey(t.TradeDay || t.EnteredAt || "");
    dailyHighs[dayKey] = Math.max(dailyHighs[dayKey] || -Infinity, running);

    const drawdown = accountHigh - running;
    const R = settings.riskPerTrade ? net / settings.riskPerTrade : 0;

    processed.push({
      ...t,
      Gross: Number(gross.toFixed(2)),
      Net: Number(net.toFixed(2)),
      Cumulative: Number(cumulative.toFixed(2)),
      Balance: Number(running.toFixed(2)),
      Drawdown: Number(drawdown.toFixed(2)),
      R: Number(R.toFixed(2)),
      Result: net > 0 ? "Win" : net < 0 ? "Loss" : "Breakeven",
    });
  }

  // Compute rolling daily equity limits
  const dailyLimits = {};
  Object.keys(dailyHighs).forEach((day) => (dailyLimits[day] = Number((dailyHighs[day] - settings.maxDD).toFixed(2))));

  const sortedDays = Object.keys(dailyHighs).sort();
  let runningLimit = null;
  sortedDays.forEach((day) => {
    const limit = dailyLimits[day];
    if (runningLimit === null || limit > runningLimit) runningLimit = limit;
    dailyLimits[day] = runningLimit;
  });

  const stats = getStats(processed);

  return { trades: processed, dailyHighs, dailyLimits, accountHigh, stats };
}

/**
 * Summarizes computed trade metrics into key performance stats.
 */
export function getStats(trades = []) {
  if (!trades.length) return {};

  const total = trades.length;
  const wins = trades.filter((t) => t.Net > 0);
  const losses = trades.filter((t) => t.Net < 0);
  const breakeven = trades.filter((t) => t.Net === 0);

  const grossProfit = wins.reduce((a, b) => a + b.Net, 0);
  const grossLoss = losses.reduce((a, b) => a + b.Net, 0);
  const net = grossProfit + grossLoss;

  const avgWin = wins.length ? grossProfit / wins.length : 0;
  const avgLoss = losses.length ? Math.abs(grossLoss / losses.length) : 0;

  const winRate = total ? (wins.length / total) * 100 : 0;
  const profitFactor = avgLoss ? grossProfit / Math.abs(grossLoss) : 0;
  const expectancy = avgWin * (winRate / 100) - avgLoss * (1 - winRate / 100);

  const maxDrawdown = Math.max(...trades.map((t) => t.Drawdown || 0), 0);
  const streak = computeStreaks(trades);

  return {
    total,
    wins: wins.length,
    losses: losses.length,
    breakeven: breakeven.length,
    net: Number(net.toFixed(2)),
    avgWin: Number(avgWin.toFixed(2)),
    avgLoss: Number(avgLoss.toFixed(2)),
    winRate: Number(winRate.toFixed(2)),
    profitFactor: Number(profitFactor.toFixed(2)),
    expectancy: Number(expectancy.toFixed(2)),
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    bestWin: Math.max(...trades.map((t) => t.Net), 0),
    worstLoss: Math.min(...trades.map((t) => t.Net), 0),
    streak,
  };
}

/**
 * Computes win/loss streaks.
 */
export function computeStreaks(trades = []) {
  let streaks = [];
  let current = { type: null, count: 0 };
  for (const t of trades) {
    const isWin = t.Net > 0;
    if (isWin === current.type) current.count++;
    else {
      if (current.type !== null) streaks.push(current);
      current = { type: isWin, count: 1 };
    }
  }
  if (current.type !== null) streaks.push(current);

  const longestWin = Math.max(...streaks.filter((s) => s.type).map((s) => s.count), 0);
  const longestLoss = Math.max(...streaks.filter((s) => !s.type).map((s) => s.count), 0);

  return { longestWin, longestLoss };
}

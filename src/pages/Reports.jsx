// src/pages/Reports.jsx
/* ─────────────────────────────────────────────────────
  Reports.jsx — The Sleepy Trade Journal (Misty Horizon Final)
  • Full feature set preserved:
    - Recharts visualizations (expectancy, pnl by instrument, weekday)
    - react-calendar-heatmap daily PnL heatmap (365 days)
    - Mood correlation (journal sync)
    - Streaks, expectancy series, PnL summaries
    - Filters (instrument, date ranges)
    - Export: filtered CSV, visible PNG, full PDF
    - Framer Motion polish, toast notifications, soft sound hooks
  • Polished: subtle animations, consistent palette, export naming w/version
───────────────────────────────────────────────────── */

import React, { useMemo, useRef, useState, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import CalendarHeatmap from "react-calendar-heatmap";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import "react-calendar-heatmap/dist/styles.css";
import Papa from "papaparse";
import toast from "react-hot-toast";

import { expectancy, rHistogram, streaks } from "../utils/analytics";
import { playSound } from "../utils/sound";
import { saveToStorage, loadFromStorage } from "../utils/storage";

/* -----------------------
   Misty palette & helpers
   ----------------------- */
const APP_VERSION = "2.5";
const palette = {
  mistyBlue: "#E6E8EF",
  linen: "#E6E3E3",
  beigeGray: "#D8D7D5",
  steel: "#5E677A",
  indigo: "#7D87A6",
  storm: "#626C8D",
  periwinkle: "#8E9DB8",
  haze: "#D2D6E1",
  twilight: "#6A6B77",
};

const fade = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.45 } } };

function toCSV(rows = []) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const header = keys.join(",");
  const lines = rows.map((r) =>
    keys
      .map((k) => {
        const v = r[k] === undefined || r[k] === null ? "" : String(r[k]);
        if (v.includes(",") || v.includes('"') || v.includes("\n")) return `"${v.replace(/"/g, '""')}"`;
        return v;
      })
      .join(",")
  );
  return [header, ...lines].join("\n");
}

function formatCurrency(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
  const n = Number(v);
  const sign = n >= 0 ? "+" : "";
  return `${sign}$${n.toFixed(2)}`;
}

/* -----------------------
   Component
   ----------------------- */
export default function Reports({ state = { trades: [] }, journal = { notes: [] } }) {
  // Prefer props if provided; fallback to localStorage for recoverability
  const initialTrades = (state && state.trades && state.trades.length) ? state.trades : loadFromStorage("sleepy_trades", []);
  const initialNotes = (journal && journal.notes && journal.notes.length) ? journal.notes : loadFromStorage("sleepy_notes", []);

  const [trades, setTrades] = useState(initialTrades);
  const [notes, setNotes] = useState(initialNotes);

  // Controls
  const [instrumentFilter, setInstrumentFilter] = useState("All");
  const [rangeDays, setRangeDays] = useState("All"); // "All" | 30 | 90 | 180

  // Capture area ref for PNG/PDF
  const captureRef = useRef(null);

  // Date helper
  const parseDate = (t) => {
    const raw = t?.TradeDay || t?.EnteredAt || t?.ExitedAt;
    if (!raw) return null;
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  };

  // Filtered trades memo (instrument + range)
  const filtered = useMemo(() => {
    let list = (trades || []).slice();
    if (instrumentFilter !== "All") {
      list = list.filter((t) => (t.ContractName || "Unknown") === instrumentFilter);
    }
    if (rangeDays !== "All") {
      const days = Number(rangeDays);
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      list = list.filter((t) => {
        const d = parseDate(t);
        return d && d.getTime() >= cutoff;
      });
    }
    list.sort((a, b) => (parseDate(a)?.getTime() || 0) - (parseDate(b)?.getTime() || 0));
    return list;
  }, [trades, instrumentFilter, rangeDays]);

  // ---------- Summary stats (full)
  const summary = useMemo(() => {
    if (!filtered.length) return { total: 0, winRate: 0, net: 0, pf: 0, expectancy: 0, bestDay: 0, worstDay: 0 };
    const total = filtered.length;
    const wins = filtered.filter((t) => (t.Net || 0) > 0).length;
    const winRate = (wins / total) * 100;
    const net = filtered.reduce((s, t) => s + (t.Net || 0), 0);

    const grossWin = filtered.filter((t) => (t.Net || 0) > 0).reduce((s, t) => s + (t.Net || 0), 0);
    const grossLoss = Math.abs(filtered.filter((t) => (t.Net || 0) < 0).reduce((s, t) => s + (t.Net || 0), 0) || 0);
    const pf = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;

    const winsArr = filtered.filter((t) => (t.Net || 0) > 0);
    const lossesArr = filtered.filter((t) => (t.Net || 0) <= 0);
    const avgWin = winsArr.length ? winsArr.reduce((s, t) => s + t.Net, 0) / winsArr.length : 0;
    const avgLoss = lossesArr.length ? lossesArr.reduce((s, t) => s + t.Net, 0) / lossesArr.length : 0;
    const expectancyVal = (winRate / 100) * avgWin + (1 - winRate / 100) * avgLoss;

    const bestDay = Math.max(...filtered.map((t) => t.Net || 0));
    const worstDay = Math.min(...filtered.map((t) => t.Net || 0));

    return {
      total,
      winRate: Number(winRate.toFixed(2)),
      net: Number(net.toFixed(2)),
      pf: Number.isFinite(pf) ? Number(pf.toFixed(2)) : "∞",
      expectancy: Number(expectancyVal.toFixed(2)),
      bestDay: Number(bestDay.toFixed(2)),
      worstDay: Number(worstDay.toFixed(2)),
    };
  }, [filtered]);

  // ---------- Streaks & expectancy series
  const streakSummary = useMemo(() => {
    // streaks() returns series of streak objects; we map to longest values for display
    const s = streaks(filtered || []);
    const longestWin = s.filter((st) => st.type === true).reduce((max, cur) => Math.max(max, cur.count), 0);
    const longestLoss = s.filter((st) => st.type === false).reduce((max, cur) => Math.max(max, cur.count), 0);
    return { streaks: s, longestWin, longestLoss };
  }, [filtered]);

  const expectancySeries = useMemo(() => {
    let running = 0;
    return filtered.map((t, i) => {
      running += t.Net || 0;
      const avg = running / (i + 1);
      const d = parseDate(t);
      return { name: d ? d.toLocaleDateString() : `T${i + 1}`, value: Number(avg.toFixed(2)) };
    });
  }, [filtered]);

  // ---------- PnL by instrument & weekday
  const pnlByInstrument = useMemo(() => {
    const map = {};
    (trades || []).forEach((t) => {
      const k = t.ContractName || "Unknown";
      map[k] = (map[k] || 0) + (t.Net || 0);
    });
    return Object.entries(map)
      .map(([name, pnl]) => ({ name, pnl: Number(pnl.toFixed(2)) }))
      .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
  }, [trades]);

  const pnlByWeekday = useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const map = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
    (trades || []).forEach((t) => {
      const d = parseDate(t);
      if (!d) return;
      map[days[d.getDay()]] += t.Net || 0;
    });
    const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return order.map((k) => ({ day: k, pnl: Number(map[k].toFixed(2)) }));
  }, [trades]);

  // ---------- Heatmap daily PnL
  const heatmapRaw = useMemo(() => {
    const map = {};
    (trades || []).forEach((t) => {
      const d = parseDate(t);
      if (!d) return;
      const iso = d.toISOString().slice(0, 10);
      map[iso] = (map[iso] || 0) + (t.Net || 0);
    });
    return map;
  }, [trades]);

  const heatmapRange = useMemo(() => {
    const vals = Object.values(heatmapRaw);
    if (!vals.length) return { max: 0, min: 0, maxAbs: 0 };
    const max = Math.max(...vals);
    const min = Math.min(...vals);
    const maxAbs = Math.max(Math.abs(max), Math.abs(min));
    return { max, min, maxAbs };
  }, [heatmapRaw]);

  // Prepare calendar values (last 365 days)
  const today = new Date();
  const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
  const calValues = useMemo(() => {
    const arr = [];
    for (let d = new Date(oneYearAgo); d <= today; d.setDate(d.getDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      arr.push({ date: iso, count: heatmapRaw[iso] || 0 });
    }
    return arr;
  }, [heatmapRaw]);

  const heatColorFor = (val, maxAbs) => {
    if (val === 0) return palette.linen;
    const n = Math.max(-1, Math.min(1, val / (maxAbs || 1)));
    if (n > 0) {
      if (n < 0.33) return palette.haze;
      if (n < 0.66) return palette.periwinkle;
      return palette.indigo;
    }
    const nn = Math.abs(n);
    if (nn < 0.33) return palette.beigeGray;
    if (nn < 0.66) return palette.twilight;
    return palette.storm;
  };

  // Instruments for dropdown
  const instruments = useMemo(() => ["All", ...Array.from(new Set((trades || []).map((t) => t.ContractName || "Unknown")))], [trades]);

  // ---------- Mood correlation (journal notes assumed format: { ts, note, mood, pnl })
  const moodCorrelation = useMemo(() => {
    if (!notes || !notes.length) return [];
    const map = {};
    notes.forEach((n) => {
      const m = n.mood || "🪷";
      if (!map[m]) map[m] = { count: 0, pnl: 0 };
      map[m].count++;
      map[m].pnl += typeof n.pnl === "number" ? n.pnl : 0;
    });
    return Object.entries(map).map(([mood, { count, pnl }]) => ({ mood, avgPnl: pnl / (count || 1), count }));
  }, [notes]);

  // ---------- Exports (preserve behavior + add versioning and toasts)
  const exportFilteredCSV = () => {
    try {
      const csv = toCSV(filtered);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `sleepy_trades_filtered_v${APP_VERSION}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      playSound("export");
      toast.success("✅ Filtered CSV exported");
    } catch (err) {
      console.warn("CSV export failed", err);
      toast.error("CSV export failed");
    }
  };

  const saveVisibleChartPNG = async () => {
    if (!captureRef.current) {
      toast.error("No chart area to capture");
      return;
    }
    try {
      const canvas = await html2canvas(captureRef.current, { scale: 2, backgroundColor: null });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `sleepy_report_v${APP_VERSION}_${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
      playSound("export");
      toast.success("✅ PNG saved");
    } catch (err) {
      console.warn("PNG capture failed", err);
      toast.error("PNG capture failed");
    }
  };

  const exportPDF = async () => {
    if (!captureRef.current) {
      toast.error("No report area to export");
      return;
    }
    try {
      const canvas = await html2canvas(captureRef.current, { scale: 2, backgroundColor: "#ffffff" });
      const imgData = canvas.toDataURL("image/png");
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      const pdfW = doc.internal.pageSize.getWidth();
      const imgProps = doc.getImageProperties(imgData);
      const pdfH = (imgProps.height * pdfW) / imgProps.width;
      doc.addImage(imgData, "PNG", 0, 0, pdfW, pdfH);
      const filename = `sleepy_report_v${APP_VERSION}_${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(filename);
      playSound("export");
      toast.success("✅ PDF exported");
    } catch (err) {
      console.warn("PDF export failed", err);
      toast.error("PDF export failed");
    }
  };

  // ---------- Floating corner export buttons (kept from original)
  // UI render
  return (
    <div className="home-container" style={{ paddingBottom: 60 }}>
      {/* Header + Summary (motion) */}
      <motion.div variants={fade} initial="hidden" animate="show">
        <div
          className="card soft-glow"
          style={{
            marginBottom: 18,
            background: palette.mistyBlue,
            border: `1px solid ${palette.haze}`,
          }}
        >
          <h2 style={{ color: palette.storm }}>📊 Reports & Insights</h2>
          <p className="small faint" style={{ color: palette.steel }}>
            Expectancy, streaks, daily heatmap, mood correlation — a calm lens on your edge.
          </p>

          <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
            <Stat label="Total Trades" value={summary.total} />
            <Stat label="Win Rate" value={`${summary.winRate}%`} />
            <Stat label="Net P/L" value={formatCurrency(summary.net)} />
            <Stat label="Profit Factor" value={`${summary.pf}`} />
            <Stat label="Expectancy" value={`${summary.expectancy}`} />
            <Stat label="Best Day" value={formatCurrency(summary.bestDay)} />
            <Stat label="Worst Day" value={formatCurrency(summary.worstDay)} />
            <Stat label="Longest Win Streak" value={streakSummary.longestWin || 0} />
            <Stat label="Longest Loss Streak" value={streakSummary.longestLoss || 0} />
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
            <select
              value={instrumentFilter}
              onChange={(e) => setInstrumentFilter(e.target.value)}
              style={{ padding: 8, borderRadius: 8 }}
            >
              {instruments.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>

            <select value={rangeDays} onChange={(e) => setRangeDays(e.target.value)} style={{ padding: 8, borderRadius: 8 }}>
              <option value="All">All time</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="180">Last 180 days</option>
            </select>

            <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <button className="button" onClick={exportFilteredCSV}>
                ⤓ Export CSV
              </button>
              <button className="button" onClick={saveVisibleChartPNG}>
                🖼️ Save PNG
              </button>
              <button className="button" onClick={exportPDF}>
                📄 Export PDF
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Capture area for PNG/PDF */}
      <div ref={captureRef}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: 14 }}>
          {/* Left — Expectancy + Instrument Bars + Weekday */}
          <motion.div variants={fade} initial="hidden" animate="show" className="card soft-glow" style={{ padding: 12 }}>
            <h3>📈 Expectancy Over Time</h3>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={expectancySeries}>
                  <CartesianGrid stroke={palette.haze} strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fill: palette.steel, fontSize: 11 }} />
                  <YAxis tick={{ fill: palette.steel }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Line type="monotone" dataKey="value" stroke={palette.indigo} strokeWidth={2.2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <div style={{ minHeight: 220 }} className="card soft-glow">
                <h4>📊 PnL by Instrument</h4>
                <div style={{ height: 180 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnlByInstrument} layout="vertical" margin={{ left: 8 }}>
                      <CartesianGrid stroke={palette.haze} strokeDasharray="3 3" />
                      <XAxis type="number" tick={{ fill: palette.steel }} />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fill: palette.steel }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="pnl" barSize={12} radius={[6, 6, 6, 6]}>
                        {pnlByInstrument.map((entry, i) => (
                          <Cell key={`cell-${i}`} fill={entry.pnl >= 0 ? palette.indigo : palette.storm} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card soft-glow">
                <h4>🗓️ PnL by Weekday</h4>
                <div style={{ height: 180 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnlByWeekday}>
                      <CartesianGrid stroke={palette.haze} strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fill: palette.steel }} />
                      <YAxis tick={{ fill: palette.steel }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                        {pnlByWeekday.map((entry, i) => (
                          <Cell key={`w-${i}`} fill={entry.pnl >= 0 ? palette.indigo : palette.storm} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right — Heatmap + Mood correlation */}
          <motion.div variants={fade} initial="hidden" animate="show" className="card soft-glow" style={{ padding: 12 }}>
            <h4>🔥 Daily PnL Heatmap</h4>
            <p className="small faint">Last 365 days — color indicates magnitude (positive blue, negative storm)</p>

            <div style={{ padding: 8 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <LegendSwatch label="Large Negative" color={palette.storm} />
                <LegendSwatch label="Negative" color={palette.twilight} />
                <LegendSwatch label="Neutral" color={palette.linen} />
                <LegendSwatch label="Positive" color={palette.haze} />
                <LegendSwatch label="Large Positive" color={palette.indigo} />
              </div>

              <div style={{ borderRadius: 8, padding: 8, background: "transparent" }}>
                <Suspense fallback={<div style={{ padding: 16 }}>Loading heatmap...</div>}>
                  <CalendarHeatmap
                    startDate={oneYearAgo}
                    endDate={today}
                    values={calValues}
                    gutterSize={4}
                    showWeekdayLabels
                    classForValue={(value) => (value && value.count !== 0 ? "has-value" : "empty")}
                    tooltipDataAttrs={(value) => {
                      if (!value || value.count === undefined) return {};
                      return { "data-tip": `${value.date}: ${Number(value.count).toFixed(2)} PnL` };
                    }}
                    transformDayElement={(rectProps, value, index) => {
                      const date = rectProps.date;
                      const iso = date.toISOString().slice(0, 10);
                      const val = heatmapRaw[iso] || 0;
                      const fill = heatColorFor(val, heatmapRange.maxAbs);
                      return (
                        <rect
                          key={index}
                          x={rectProps.x}
                          y={rectProps.y}
                          width={rectProps.width}
                          height={rectProps.height}
                          rx={3}
                          ry={3}
                          fill={fill}
                          stroke={palette.beigeGray}
                        />
                      );
                    }}
                  />
                </Suspense>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <h4>🧠 Mood Correlation</h4>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
                {moodCorrelation.length === 0 && <div className="small faint">No journal mood data found.</div>}
                {moodCorrelation.map((m) => (
                  <div key={m.mood} className="card" style={{ padding: 8, minWidth: 120, textAlign: "center" }}>
                    <div style={{ fontSize: 20 }}>{m.mood}</div>
                    <div className="small faint">{m.count} entries</div>
                    <div style={{ fontWeight: 700, marginTop: 6 }}>{formatCurrency(m.avgPnl)}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Floating corner controls (duplicate of header exports for convenience) */}
      <div style={{ position: "fixed", right: 18, bottom: 18, display: "flex", flexDirection: "column", gap: 8, zIndex: 1200 }}>
        <button onClick={exportFilteredCSV} className="button">
          ⤓ Export CSV
        </button>
        <button onClick={saveVisibleChartPNG} className="button">
          🖼️ Save PNG
        </button>
        <button onClick={exportPDF} className="button">
          📄 Export PDF
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────
   Small UI helper components
───────────────────────────────── */
function Stat({ label, value, color }) {
  return (
    <div
      style={{
        minWidth: 120,
        padding: 10,
        borderRadius: 10,
        background: "rgba(255,255,255,0.04)",
        border: `1px solid ${palette.beigeGray}`,
        textAlign: "center",
      }}
    >
      <div className="small faint" style={{ marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, color: color || palette.steel }}>{value ?? "—"}</div>
    </div>
  );
}

function LegendSwatch({ label, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 18, height: 12, background: color, borderRadius: 3, border: `1px solid ${palette.beigeGray}` }} />
      <div className="small faint">{label}</div>
    </div>
  );
}

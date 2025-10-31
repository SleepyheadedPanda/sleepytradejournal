// src/pages/Dashboard.jsx
/* ─────────────────────────────────────────────────────
  Dashboard.jsx — The Sleepy Trade Journal (v3.5 Final)
  • Misty Horizon v3.5 — Enhanced
  • Dark-mode auto-adapt • Responsive polish • Shimmer load
  • KPIs, Equity curve, R-histogram, Discipline heatmap
  • Floating summary bar, PDF/PNG export, Backup
──────────────────────────────────────────────────── */

import React, { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import DisciplineHeatmap from "../components/DisciplineHeatmap";
import { loadFromStorage } from "../utils/storage";
import { expectancy, rHistogram, streaks, dailyPnLHeatmap } from "../utils/analytics";
import { playSound } from "../utils/sound";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/*───────────────────────────────────────────────
  Palette + Dark Mode
───────────────────────────────────────────────*/
const paletteLight = {
  mistyLight: "#E6E8EF",
  mid: "#8E9DB8",
  indigo: "#4C5676",
  accent: "#626C8D",
  haze: "#D2D6E1",
  linen: "#E6E3E3",
};
const paletteDark = {
  mistyLight: "#1e1f26",
  mid: "#8E9DB8",
  indigo: "#c9d3ea",
  accent: "#aab8dd",
  haze: "#2a2b35",
  linen: "#25262f",
};

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

/*───────────────────────────────────────────────
  Component
───────────────────────────────────────────────*/
export default function Dashboard() {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState(false);
  const captureRef = useRef(null);

  // detect dark mode
  useEffect(() => {
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDark(darkQuery.matches);
    const handler = (e) => setIsDark(e.matches);
    darkQuery.addEventListener("change", handler);
    return () => darkQuery.removeEventListener("change", handler);
  }, []);

  const palette = isDark ? paletteDark : paletteLight;

  // Load trades
  useEffect(() => {
    const data = loadFromStorage("sleepy_trades", []);
    setTrades(Array.isArray(data) ? data : []);
    setLoading(false);
    try {
      playSound("soft-chime", 0.18);
    } catch (e) {}
  }, []);

  /*───────────────────────────────────────────────
    Derived KPIs
  ───────────────────────────────────────────────*/
  const kpis = useMemo(() => {
    if (!trades.length)
      return {
        total: 0,
        winRate: 0,
        expectancy: 0,
        profitFactor: 0,
        maxDrawdown: 0,
        wins: 0,
        losses: 0,
      };

    const wins = trades.filter((t) => (t.Net || 0) > 0);
    const losses = trades.filter((t) => (t.Net || 0) < 0);
    const total = trades.length;
    const winRate = total ? (wins.length / total) * 100 : 0;
    const totalPnL = trades.reduce((s, t) => s + (t.Net || 0), 0);

    const grossWin = wins.reduce((s, t) => s + (t.Net || 0), 0);
    const grossLoss = Math.abs(losses.reduce((s, t) => s + (t.Net || 0), 0) || 0);
    const profitFactor = grossLoss ? grossWin / grossLoss : grossWin ? Infinity : 0;

    const ev = expectancy(trades);
    const expectancyNow = ev.length ? ev[ev.length - 1].ev : 0;

    let peak = -Infinity;
    let running = 0;
    let maxDD = 0;
    trades.forEach((t) => {
      running += t.Net || 0;
      if (running > peak) peak = running;
      const dd = peak === -Infinity ? 0 : peak - running;
      if (dd > maxDD) maxDD = dd;
    });

    const s = streaks(trades);
    let longestWin = 0,
      longestLoss = 0;
    s.forEach((r) => {
      if (r.type === true) longestWin = Math.max(longestWin, r.count);
      if (r.type === false) longestLoss = Math.max(longestLoss, r.count);
    });

    return {
      total,
      wins: wins.length,
      losses: losses.length,
      winRate: Number(winRate.toFixed(2)),
      expectancy: Number(expectancyNow.toFixed(2)),
      profitFactor: Number(
        profitFactor && Number.isFinite(profitFactor)
          ? profitFactor.toFixed(2)
          : profitFactor
      ),
      maxDrawdown: Number(maxDD.toFixed(2)),
      longestWin,
      longestLoss,
      totalPnL: Number(totalPnL.toFixed(2)),
    };
  }, [trades]);

  /*───────────────────────────────────────────────
    Chart Data + Helpers
  ───────────────────────────────────────────────*/
  const equitySeries = useMemo(() => {
    if (!trades.length) return [];
    const daily = {};
    trades.forEach((t) => {
      const day = (t.TradeDay || t.EnteredAt || "").slice(0, 10) || "unknown";
      daily[day] = (daily[day] || 0) + (t.Net || 0);
    });
    const keys = Object.keys(daily).sort();
    let running = 0;
    return keys.map((k) => {
      running += daily[k];
      return { date: k, balance: Number(running.toFixed(2)) };
    });
  }, [trades]);

  const rHist = useMemo(() => rHistogram(trades, 12), [trades]);
  const recentTrades = trades.slice(-12).reverse();
  const dailyMap = useMemo(() => dailyPnLHeatmap(trades), [trades]);
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayPnL = Number((dailyMap[todayKey] || 0).toFixed(2));

  /*───────────────────────────────────────────────
    Export / Backup
  ───────────────────────────────────────────────*/
  const exportPDF = async () => {
    if (!captureRef.current) return;
    const canvas = await html2canvas(captureRef.current, {
      scale: 2,
      backgroundColor: isDark ? "#1e1f26" : "#ffffff",
    });
    const imgData = canvas.toDataURL("image/png");
    const doc = new jsPDF({ orientation: "landscape" });
    const pdfW = doc.internal.pageSize.getWidth();
    const imgProps = doc.getImageProperties(imgData);
    const pdfH = (imgProps.height * pdfW) / imgProps.width;
    doc.addImage(imgData, "PNG", 0, 0, pdfW, pdfH);
    doc.save(`sleepy_dashboard_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const exportPNG = async () => {
    if (!captureRef.current) return;
    const canvas = await html2canvas(captureRef.current, { scale: 2 });
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `sleepy_dashboard_${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  };

  const saveBackup = () => {
    try {
      const json = JSON.stringify(trades || []);
      const blob = new Blob([json], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `sleepy_trades_backup_${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
    } catch (e) {
      console.warn("backup failed", e);
    }
  };

  /*───────────────────────────────────────────────
    UI
  ───────────────────────────────────────────────*/
  return (
    <motion.section
      className="dashboard page"
      initial="hidden"
      animate="show"
      variants={fadeUp}
      style={{
        padding: 20,
        color: isDark ? "#f4f4f6" : "#1e1f26",
        background: isDark ? "#1b1c22" : palette.linen,
        transition: "background 0.4s ease, color 0.4s ease",
      }}
    >
      <div ref={captureRef}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                color: palette.indigo,
                fontFamily: "Poppins, sans-serif",
              }}
            >
              🌫️ The Sleepy Trade Journal — Dashboard
            </h2>
            <div className="small faint">Calm metrics, clear decisions.</div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="button" onClick={exportPNG}>
              🖼️ Snapshot
            </button>
            <button className="button" onClick={exportPDF}>
              📄 Export PDF
            </button>
            <button className="button" onClick={saveBackup}>
              💾 Backup
            </button>
          </div>
        </header>

        {/* Loading shimmer */}
        <AnimatePresence>
          {loading && (
            <motion.div
              key="shimmer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                marginTop: 40,
                textAlign: "center",
                fontStyle: "italic",
                opacity: 0.6,
              }}
            >
              Loading your trades...
            </motion.div>
          )}
        </AnimatePresence>

        {/* KPI Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))",
            gap: 12,
            marginTop: 16,
          }}
        >
          <Kpi title="Total P/L" value={kpis.totalPnL} accent />
          <Kpi title="Win Rate" value={`${kpis.winRate}%`} />
          <Kpi title="Expectancy" value={kpis.expectancy} />
          <Kpi title="Profit Factor" value={kpis.profitFactor} />
          <Kpi title="Max Drawdown" value={kpis.maxDrawdown} />
          <Kpi title="Longest Win Streak" value={kpis.longestWin} />
        </div>

        {/* Main grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: 14,
            marginTop: 18,
            alignItems: "start",
          }}
        >
          {/* Charts */}
          <div
            className="card"
            style={{
              padding: 14,
              background: isDark
                ? "rgba(36,37,45,0.9)"
                : "rgba(230,232,239,0.85)",
              borderRadius: 12,
            }}
          >
            <h4 style={{ marginTop: 0 }}>📈 Equity Curve</h4>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={equitySeries}>
                  <XAxis dataKey="date" hide />
                  <YAxis tickFormatter={(v) => `$${v}`} />
                  <Tooltip formatter={(v) => `$${v}`} />
                  <Line
                    type="monotone"
                    dataKey="balance"
                    stroke={palette.accent}
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minHeight: 140 }} className="card">
                <h5 style={{ marginTop: 0 }}>R-Multiple Distribution</h5>
                <div style={{ height: 120 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rHist.counts.map((c, i) => ({
                        name: rHist.labels[i],
                        val: c,
                      }))}
                    >
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="val" fill={palette.accent} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recent Trades */}
              <div style={{ width: 200, minWidth: 180 }}>
                <h5 style={{ marginTop: 0 }}>Recent Trades</h5>
                <div
                  style={{
                    maxHeight: 160,
                    overflow: "auto",
                    paddingRight: 6,
                  }}
                >
                  {!loading && recentTrades.length === 0 && (
                    <div className="small faint">No trades yet.</div>
                  )}
                  {recentTrades.map((t, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "8px 10px",
                        borderRadius: 8,
                        marginBottom: 6,
                        background:
                          t.Net > 0
                            ? "rgba(142,157,184,0.08)"
                            : t.Net < 0
                            ? "rgba(230,227,231,0.06)"
                            : "transparent",
                      }}
                    >
                      <div style={{ fontSize: 13, color: palette.indigo }}>
                        {t.ContractName || "—"}
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          color: t.Net >= 0 ? "#2e7d32" : "#c62828",
                        }}
                      >
                        {t.Net >= 0 ? `+${t.Net}` : `${t.Net}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="card" style={{ padding: 12 }}>
              <h5 style={{ marginTop: 0 }}>🔥 Discipline Heatmap</h5>
              <DisciplineHeatmap />
            </div>

            <div className="card" style={{ padding: 12 }}>
              <h5 style={{ marginTop: 0 }}>🧠 Quick Metrics</h5>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <Metric label="Today PnL" value={`$${todayPnL.toFixed(2)}`} />
                <Metric label="Trades (total)" value={kpis.total} />
                <Metric label="Wins" value={kpis.wins} />
                <Metric label="Losses" value={kpis.losses} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating summary */}
      <div
        style={{
          position: "fixed",
          right: 18,
          bottom: 18,
          zIndex: 1200,
          background: isDark
            ? "linear-gradient(90deg, rgba(36,37,45,0.95), rgba(54,56,68,0.75))"
            : "linear-gradient(90deg, rgba(230,232,239,0.9), rgba(230,232,239,0.75))",
          borderRadius: 999,
          padding: "8px 14px",
          boxShadow: "0 8px 30px rgba(76,86,118,0.08)",
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
          backdropFilter: "blur(6px)",
        }}
      >
        <div style={{ fontSize: 13 }}>
          📅 Today:{" "}
          <strong
            style={{ color: todayPnL >= 0 ? "#2e7d32" : "#c62828" }}
          >
            {(todayPnL >= 0 ? "+" : "") + todayPnL.toFixed(2)}
          </strong>
        </div>
        <div style={{ fontSize: 13 }}>
          🎯 Win Rate: <strong>{kpis.winRate}%</strong>
        </div>
        <div style={{ fontSize: 13, opacity: 0.8 }}>
          The Sleepy Trade Journal • v3.5
        </div>
      </div>
    </motion.section>
  );
}

/*───────────────────────────────────────────────
  Small UI Components
───────────────────────────────────────────────*/
function Kpi({ title, value, accent }) {
  return (
    <motion.div
      className="card"
      whileHover={{ scale: 1.03 }}
      transition={{ type: "spring", stiffness: 200, damping: 15 }}
      style={{
        padding: "10px 14px",
        background: "rgba(255,255,255,0.4)",
        borderRadius: 12,
        boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
      }}
    >
      <div style={{ fontSize: 13, opacity: 0.7 }}>{title}</div>
      <div
        style={{
          fontWeight: 700,
          fontSize: 18,
          color: accent ? "#4C5676" : "#333",
        }}
      >
        {value}
      </div>
    </motion.div>
  );
}

function Metric({ label, value }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ opacity: 0.7, fontSize: 12 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{value}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   App.jsx — Misty Horizon Journal (Final v10)
   • Keeps all original logic intact
   • Adds polish, safety, and flexibility
   • Extensible to any prop firm, not just Topstep
────────────────────────────────────────────────────── */

import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import TradeLog from "./pages/TradeLog";
import Reports from "./pages/Reports";
import Rules from "./pages/Rules";
import Journal from "./pages/Journal";
import { computeTrades } from "./utils/calculations";
import { motion, AnimatePresence } from "framer-motion";
import "./style.css";

const PRESET_FIRMS = [
  { id: "topstep_50", name: "Topstep (50K)", start: 50000, target: 3000, maxDD: 2000 },
  { id: "topstep_100", name: "Topstep (100K)", start: 100000, target: 6000, maxDD: 3000 },
  { id: "topstep_150", name: "Topstep (150K)", start: 150000, target: 9000, maxDD: 4500 },
  { id: "earn2trade_50", name: "Earn2Trade (50K)", start: 50000, target: 3000, maxDD: 2000 },
  { id: "apex_100", name: "Apex (100K)", start: 100000, target: 6000, maxDD: 3000 },
  { id: "custom", name: "Custom", start: 50000, target: 3000, maxDD: 2000 },
];

export default function App() {
  const [view, setView] = useState("home");
  const [rows, setRows] = useState([]);
  const [state, setState] = useState({
    trades: [],
    dailyHighs: {},
    dailyLimits: {},
    accountHigh: 0,
  });
  const [settings, setSettings] = useState(PRESET_FIRMS[0]);
  const [soundOn, setSoundOn] = useState(true);

  // ─── Load Initial CSV (if available) ─────────────────────────────
  useEffect(() => {
    fetch("/src/data/user_trades.csv")
      .then((r) => r.text())
      .then((txt) => {
        if (!txt.trim()) return;
        const lines = txt.trim().split(/\r?\n/);
        const headers = lines[0].split(",").map((h) => h.trim());
        const data = lines.slice(1).map((l) => {
          const parts = l.split(",");
          const obj = {};
          headers.forEach((h, i) => (obj[h] = parts[i]));
          return obj;
        });
        if (data.length) {
          setRows(data);
          setState(computeTrades(data, settings));
        }
      })
      .catch(() => console.warn("No default CSV found or failed to load."));
  }, []);

  // ─── Recalculate when trades/settings change ─────────────────────
  useEffect(() => {
    setState(computeTrades(rows, settings));
  }, [rows, settings]);

  // ─── Handle Manual CSV Upload ────────────────────────────────────
  function handleUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.trim().split(/\r?\n/);
        const headers = lines[0].split(",").map((h) => h.trim());
        const data = lines.slice(1).map((l) => {
          const parts = l.split(",");
          const obj = {};
          headers.forEach((h, i) => (obj[h] = parts[i]));
          return obj;
        });
        setRows(data);
        setState(computeTrades(data, settings));
        setView("dashboard");
      } catch {
        alert("CSV read error — please ensure proper formatting.");
      }
    };
    reader.readAsText(file);
  }

  // ─── Layout ─────────────────────────────────────────────────────
  return (
    <div
      className="app-container"
      style={{
        background: "linear-gradient(135deg, var(--misty-1), var(--misty-3))",
        minHeight: "100vh",
        color: "var(--misty-text)",
        transition: "background 0.4s ease",
      }}
    >
      {/* Sidebar */}
      <Sidebar view={view} setView={setView} onUpload={handleUpload} />

      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          className="main"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          {/* Header Banner */}
          <div
            className="header-banner card"
            style={{
              background: "var(--misty-2)",
              border: "1px solid var(--misty-4)",
              boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
              backdropFilter: "blur(6px)",
              color: "var(--misty-text)",
              borderRadius: "16px",
              padding: "16px 24px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h1 style={{ color: "var(--misty-5)", marginBottom: 4 }}>
                  🌫️ The Sleepy Trading Journal
                </h1>
                <div className="small" style={{ color: "var(--misty-4)" }}>
                  Misty Horizon • Calm • Focused Discipline
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "var(--misty-1)",
                  borderRadius: 12,
                  padding: "4px 10px",
                  border: "1px solid var(--misty-3)",
                }}
              >
                <label style={{ fontSize: 14, color: "var(--misty-5)" }}>
                  🔊 Sound:
                  <input
                    type="checkbox"
                    checked={soundOn}
                    onChange={(e) => setSoundOn(e.target.checked)}
                    style={{
                      marginLeft: 8,
                      accentColor: "var(--misty-5)",
                      transform: "scale(1.2)",
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div style={{ marginTop: 24 }}>
            {view === "home" && (
              <Home
                state={state}
                settings={settings}
                setSettings={(s) => {
                  setSettings(s);
                  setState(computeTrades(rows, s));
                }}
                presetFirms={PRESET_FIRMS}
              />
            )}
            {view === "dashboard" && (
              <Dashboard state={state} settings={settings} soundOn={soundOn} />
            )}
            {view === "trades" && (
              <TradeLog rows={rows} setRows={setRows} state={state} />
            )}
            {view === "reports" && <Reports state={state} />}
            {view === "rules" && <Rules />}
            {view === "journal" && <Journal />}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

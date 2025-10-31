// src/pages/Home.jsx
/* ────────────────────────────────────────────────
🌤️ Home.jsx — Misty Horizon v2.6
────────────────────────────────────────────────────
Welcome hub of your trading journal.
Now includes daily rotating quotes.
──────────────────────────────────────────────────── */

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { loadFromStorage, saveToStorage } from "../utils/storage";
import { expectancy } from "../utils/analytics";
import { playSound } from "../utils/sound";

export default function Home() {
  const [todayPnL, setTodayPnL] = useState(0);
  const [latestMood, setLatestMood] = useState("😌");
  const [exp, setExp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quote, setQuote] = useState("");

  const quotes = [
    "Discipline is not control over your trades — it’s control over yourself.",
    "You don’t rise to the level of your goals, you fall to the level of your discipline.",
    "The market rewards patience, not urgency.",
    "Consistency isn’t built in a day — it’s built every day.",
    "Emotions are signals, not strategies.",
    "Trading is 10% strategy, 90% self-awareness.",
    "Stillness sharpens perception. Rest is part of discipline.",
    "Every trade teaches, win or lose.",
    "The calm mind sees clearly — the hurried mind sees chaos.",
    "Master yourself, and the market will follow."
  ];

  // 🔹 Load overview data
  useEffect(() => {
    const trades = loadFromStorage("sleepy_trades", []);
    const notes = loadFromStorage("sleepy_notes", []);

    // Today PnL
    const today = new Date().toISOString().slice(0, 10);
    const todayTrades = trades.filter(
      (t) =>
        (t.TradeDay || t.EnteredAt || "").slice(0, 10) === today
    );
    const pnl = todayTrades.reduce((sum, t) => sum + (t.Net || 0), 0);
    setTodayPnL(pnl);

    // Mood (latest)
    if (notes.length) {
      const last = notes[notes.length - 1];
      setLatestMood(last.mood || "😌");
    }

    // Expectancy & streaks
    const expData = expectancy(trades);
    setExp(expData.length ? expData.at(-1).ev : 0);

    let s = 0;
    for (let i = trades.length - 1; i >= 0; i--) {
      if (trades[i].Net > 0) s++;
      else break;
    }
    setStreak(s);

    // Rotating Quote
    const lastIndex = loadFromStorage("sleepy_quote_index", 0);
    const nextIndex = (lastIndex + 1) % quotes.length;
    saveToStorage("sleepy_quote_index", nextIndex);
    setQuote(quotes[nextIndex]);
  }, []);

  const pnlColor =
    todayPnL > 0 ? "#4CAF50" : todayPnL < 0 ? "#E57373" : "var(--misty-text)";

  return (
    <motion.div
      className="home-container"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="header-banner soft-glow" style={{ marginBottom: 28 }}>
        <h2 style={{ fontWeight: 600 }}>🌫️ The Sleepy Trade Journal</h2>
        <p className="small faint">Trade softly. Reflect deeply.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid-cards">
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="card soft-glow"
          onClick={() => playSound("soft-chime")}
        >
          <h3>💰 Today’s PnL</h3>
          <p style={{ fontSize: 28, fontWeight: 600, color: pnlColor }}>
            {todayPnL >= 0 ? "+" : ""}
            {todayPnL.toFixed(2)}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="card soft-glow"
          onClick={() => playSound("soft-chime")}
        >
          <h3>🧘 Mood</h3>
          <p style={{ fontSize: 26 }}>{latestMood}</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="card soft-glow"
          onClick={() => playSound("soft-chime")}
        >
          <h3>📈 Expectancy</h3>
          <p style={{ fontSize: 24, fontWeight: 600 }}>
            {exp >= 0 ? "+" : ""}
            {exp.toFixed(2)}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="card soft-glow"
          onClick={() => playSound("soft-chime")}
        >
          <h3>🔥 Win Streak</h3>
          <p style={{ fontSize: 24, fontWeight: 600 }}>{streak}</p>
        </motion.div>
      </div>

      {/* Quote Section */}
      <motion.div
        className="card soft-glow"
        style={{
          marginTop: 40,
          textAlign: "center",
          background:
            "linear-gradient(135deg, rgba(224,228,236,0.75), rgba(244,245,249,0.6))",
          backdropFilter: "blur(10px)",
        }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3>🪞 Reflection of the Day</h3>
        <p className="small faint">“{quote}”</p>
      </motion.div>
    </motion.div>
  );
}

// src/pages/Rules.jsx
import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import DisciplineHeatmap from "../components/DisciplineHeatmap";

export default function Rules() {
  // ────────────────────────────────────────────────
  // ✅ Default rules
  const defaultRules = {
    "Spiritual & Mindset": [
      "🙏 Pray before trading — ask God for wisdom and confidence.",
      "🧘‍♂️ Stay focused and calm; don’t let emotions lead.",
      "💭 Remember why you’re trading and who it’s for.",
      "🕊️ Read your oath to yourself before starting the session.",
      "✨ Learn to avoid FOMO — there will always be another trade.",
    ],
    "Trade Execution Rules": [
      "✅ Only enter trades you fully understand.",
      "🚫 No forcing trades or rushing into setups.",
      "📏 Always set stop loss and take profit before entering.",
      "⏳ Have patience — wait for your setup to form.",
      "🗞️ Check the news before trading; be aware of volatility events.",
    ],
    "Discipline & Behavior": [
      "💎 Respect daily loss limit (−$450).",
      "😤 Don’t go on tilt — step away when overwhelmed.",
      "⚖️ Avoid overtrading; review if 10+ trades per day.",
      "🏃‍♂️ Don’t chase price or revenge trade.",
      "🌊 Recognize choppy markets and stay out.",
    ],
    "Accountability & Growth": [
      "🧾 Record every trade and recognize mistakes.",
      "👥 Have accountability — review trades regularly.",
      "📚 Keep learning and improving your edge.",
      "🧠 Have confidence — trust your plan and preparation.",
      "☕ Take breaks when you feel mentally tired.",
    ],
  };

  // ────────────────────────────────────────────────
  // ✅ State setup
  const [rules, setRules] = useState(() => {
    const saved = localStorage.getItem("sleepy_rules");
    return saved ? JSON.parse(saved) : defaultRules;
  });

  const [checked, setChecked] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    const saved = localStorage.getItem("sleepy_rules_checked");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.date === today) return parsed.checked;
    }
    return {};
  });

  const [newRule, setNewRule] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Spiritual & Mindset");
  const [streak, setStreak] = useState({ current: 0, longest: 0 });
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem("sleepy_rules_history");
    return saved ? JSON.parse(saved) : {};
  });

  // ────────────────────────────────────────────────
  // ✅ Persistence
  useEffect(() => {
    localStorage.setItem("sleepy_rules", JSON.stringify(rules));
  }, [rules]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem(
      "sleepy_rules_checked",
      JSON.stringify({ date: today, checked })
    );
  }, [checked]);

  // ────────────────────────────────────────────────
  // ✅ Derived values
  const totalRules = useMemo(() => Object.values(rules).flat().length, [rules]);
  const checkedCount = useMemo(
    () => Object.keys(checked).filter((k) => checked[k]).length,
    [checked]
  );
  const progress = Math.round((checkedCount / totalRules) * 100);

  // ────────────────────────────────────────────────
  // ✅ History + streak tracking
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const newHistory = { ...history, [today]: progress };
    localStorage.setItem("sleepy_rules_history", JSON.stringify(newHistory));
    setHistory(newHistory);

    const sortedDays = Object.keys(newHistory).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let lastDate = null;

    sortedDays.forEach((date) => {
      if (newHistory[date] === 100) {
        if (!lastDate || isYesterday(lastDate, date)) currentStreak++;
        else currentStreak = 1;
        longestStreak = Math.max(longestStreak, currentStreak);
        lastDate = date;
      }
    });

    setStreak({ current: currentStreak, longest: longestStreak });
  }, [progress]);

  function isYesterday(prev, next) {
    const diff = (new Date(next) - new Date(prev)) / (1000 * 60 * 60 * 24);
    return diff === 1;
  }

  // ────────────────────────────────────────────────
  // ✅ Rule interactions
  function toggleRule(cat, rule) {
    setChecked((prev) => ({
      ...prev,
      [cat + "_" + rule]: !prev[cat + "_" + rule],
    }));
  }

  function addRule() {
    if (!newRule.trim()) return;
    setRules((prev) => ({
      ...prev,
      [selectedCategory]: [...(prev[selectedCategory] || []), newRule.trim()],
    }));
    setNewRule("");
  }

  // ────────────────────────────────────────────────
  // ✅ UI
  return (
    <div className="rules-page">
      {/* ───────────── Header Card ───────────── */}
      <motion.div
        className="card"
        style={{ background: "var(--misty-2)" }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h2 style={{ color: "var(--misty-5)" }}>🕊️ Rules & Discipline Tracker</h2>
        <p className="small">Stay consistent. Progress resets each day.</p>

        <div className="progressbar" style={{ margin: "10px 0" }}>
          <motion.div
            className="fill mint"
            style={{
              width: `${progress}%`,
              textAlign: "center",
              color: "#333",
              fontSize: 12,
              borderRadius: 999,
              boxShadow: "0 0 10px rgba(0,0,0,0.2)",
            }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {progress}%
          </motion.div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 20,
            marginTop: 8,
            color: "var(--misty-5)",
            justifyContent: "center",
          }}
        >
          <div>🔥 Current Streak: <b>{streak.current}</b> days</div>
          <div>🏆 Longest Streak: <b>{streak.longest}</b> days</div>
        </div>

        <div style={{ marginTop: 16 }}>
          <h4 style={{ color: "var(--misty-4)" }}>📅 Discipline Heatmap (last 30 days)</h4>
          <DisciplineHeatmap history={history} days={30} />
        </div>
      </motion.div>

      {/* ───────────── Rule Cards ───────────── */}
      {Object.entries(rules).map(([category, list]) => (
        <motion.div
          key={category}
          className="card"
          style={{
            background: "var(--misty-2)",
            boxShadow: "0 0 12px rgba(0,0,0,0.15)",
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 style={{ color: "var(--misty-5)", marginBottom: 10 }}>{category}</h3>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {list.map((rule, i) => (
              <motion.li
                key={i}
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.1 }}
                style={{ marginBottom: 8 }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: checked[category + "_" + rule]
                      ? "var(--mint-light)"
                      : "var(--misty-3)",
                    padding: "6px 10px",
                    borderRadius: "8px",
                    color: "#fff",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--misty-4)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = checked[category + "_" + rule]
                      ? "var(--mint-light)"
                      : "var(--misty-3)")
                  }
                >
                  <input
                    type="checkbox"
                    checked={!!checked[category + "_" + rule]}
                    onChange={() => toggleRule(category, rule)}
                  />
                  <span>{rule}</span>
                </label>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      ))}

      {/* ───────────── Add Rule Card ───────────── */}
      <motion.div
        className="card"
        style={{
          background: "var(--misty-2)",
          boxShadow: "0 0 12px rgba(0,0,0,0.15)",
        }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h3 style={{ color: "var(--misty-5)" }}>➕ Add New Rule</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: "6px",
              borderRadius: "8px",
              border: "1px solid var(--misty-3)",
              background: "var(--misty-1)",
              color: "#fff",
              flex: "1 1 160px",
            }}
          >
            {Object.keys(rules).map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Enter new rule"
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            style={{
              flex: "3 1 250px",
              padding: "6px 8px",
              borderRadius: "8px",
              border: "1px solid var(--misty-3)",
              background: "#fff",
            }}
          />

          <button
            className="button"
            onClick={addRule}
            style={{
              cursor: "pointer",
              transition: "all 0.2s",
              background: "var(--mint)",
              color: "#333",
              borderRadius: "8px",
              padding: "6px 12px",
            }}
          >
            Add
          </button>
        </div>
      </motion.div>
    </div>
  );
}

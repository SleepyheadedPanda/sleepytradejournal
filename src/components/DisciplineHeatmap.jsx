/* ─────────────────────────────────────────────────────
🧘 DisciplineHeatmap.jsx — Misty Horizon Edition (v3.2)
───────────────────────────────────────────────────────
Visual map of consistency and emotional discipline.
Color intensity = PnL consistency
Hue = emotional tone (mood)
─────────────────────────────────────────────────────── */

import React, { useEffect, useState } from "react";
import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import { motion } from "framer-motion";
import { loadFromStorage } from "../utils/storage";
import { format, parseISO, subDays } from "date-fns";

export default function DisciplineHeatmap() {
  const [heatData, setHeatData] = useState([]);

  useEffect(() => {
    const trades = loadFromStorage("sleepy_trades", []);
    const notes = loadFromStorage("sleepy_notes", []);

    // Map moods to emotional weight
    const moodWeights = {
      "😌": 0.8,
      "😔": -0.4,
      "😤": -0.6,
      "😎": 0.6,
      "😐": 0.0,
      "🔥": 1.0,
      "💀": -1.0,
    };

    const daily = {};

    // Aggregate PnL + mood per day
    trades.forEach((t) => {
      const day = (t.TradeDay || t.EnteredAt || "").slice(0, 10);
      if (!day) return;

      if (!daily[day]) daily[day] = { pnl: 0, count: 0, mood: "😐" };
      daily[day].pnl += t.Net || 0;
      daily[day].count++;
    });

    notes.forEach((n) => {
      const d = n.date || n.day || "";
      if (daily[d]) daily[d].mood = n.mood || "😐";
    });

    const values = Object.entries(daily).map(([date, { pnl, mood }]) => ({
      date,
      mood,
      count: pnl,
      weight: Math.min(Math.max(pnl / 1000, -1), 1), // normalize for color range
      tone: moodWeights[mood] ?? 0,
    }));

    setHeatData(values);
  }, []);

  const today = new Date();
  const start = subDays(today, 180); // last 6 months

  const getClassForValue = (value) => {
    if (!value) return "color-empty";
    const net = value.weight;
    const tone = value.tone;
    const intensity = Math.round(Math.abs(net) * 4);

    if (net >= 0) {
      return tone >= 0 ? `color-profit-${intensity}` : `color-profit-mixed`;
    } else {
      return tone <= 0 ? `color-loss-${intensity}` : `color-loss-mixed`;
    }
  };

  const getTooltipDataAttrs = (value) => {
    if (!value?.date) return null;
    return {
      "data-tip": `${format(parseISO(value.date), "MMM d, yyyy")} • ${
        value.mood
      } • PnL: ${value.count.toFixed(2)}`,
    };
  };

  return (
    <motion.div
      className="discipline-heatmap soft-glow"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
    >
      <h3>🧭 Discipline Heatmap</h3>
      <p className="small faint">
        Color shows discipline: green = profit days, red = losses, hue = mood
      </p>

      <CalendarHeatmap
        startDate={start}
        endDate={today}
        values={heatData}
        showWeekdayLabels
        gutterSize={4}
        tooltipDataAttrs={getTooltipDataAttrs}
        classForValue={getClassForValue}
      />

      <div className="legend">
        <div>
          <span className="dot color-profit-4" /> Calm Profit
        </div>
        <div>
          <span className="dot color-loss-4" /> Emotional Loss
        </div>
        <div>
          <span className="dot color-profit-mixed" /> Conflicted Win
        </div>
        <div>
          <span className="dot color-loss-mixed" /> Calm Loss
        </div>
      </div>
    </motion.div>
  );
}

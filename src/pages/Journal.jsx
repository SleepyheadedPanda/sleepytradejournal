/* ────────────────────────────────────────────────
🧠 Journal.jsx — The Sleepy Trade Journal
──────────────────────────────────────────────────
Features:
• Mood tagging (🧘 😤 😴 😎 🤔 😕)
• Autosave drafts every 15s (localStorage)
• Emotionally aware entry coloring
• Smooth fade animations (Framer Motion)
• Toast notifications + sound cue on save
────────────────────────────────────────────────── */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { saveToStorage, loadFromStorage } from "../utils/storage";
import { playSound } from "../utils/sound"; // chime effect
import toast from "react-hot-toast";

export default function Journal() {
  const [entries, setEntries] = useState(() => loadFromStorage("journalEntries", []));
  const [text, setText] = useState("");
  const [mood, setMood] = useState("🧘");
  const [lastSaved, setLastSaved] = useState(null);

  // 🕒 Autosave every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (text.trim()) {
        handleSave(true);
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [text, mood]);

  const moods = [
    { emoji: "🧘", label: "Composed", color: "var(--misty-mid)" },
    { emoji: "😤", label: "Frustrated", color: "rgba(255, 120, 120, 0.4)" },
    { emoji: "😴", label: "Fatigued", color: "rgba(230, 230, 180, 0.4)" },
    { emoji: "😎", label: "Confident", color: "rgba(140, 180, 255, 0.4)" },
    { emoji: "🤔", label: "Reflective", color: "rgba(180, 190, 200, 0.4)" },
    { emoji: "😕", label: "Anxious", color: "rgba(255, 200, 140, 0.4)" },
  ];

  // 📝 Save entry
  const handleSave = (silent = false) => {
    if (!text.trim()) return;

    const newEntry = {
      id: Date.now(),
      text,
      mood,
      date: new Date().toISOString(),
    };

    const updated = [newEntry, ...entries];
    setEntries(updated);
    saveToStorage("journalEntries", updated);
    setText("");
    setLastSaved(new Date().toLocaleTimeString());

    if (!silent) {
      playSound("save");
      toast.success("💾 Journal entry saved");
    }
  };

  // 🧹 Clear all entries
  const handleClear = () => {
    if (confirm("Clear all journal entries?")) {
      setEntries([]);
      saveToStorage("journalEntries", []);
      toast("🫧 Journal cleared");
    }
  };

  return (
    <motion.div
      className="journal-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <h2 className="title">🪶 Trade Journal</h2>
      <p className="subtitle">“Trade softly. Reflect deeply.”</p>

      {/* Mood selector */}
      <div className="mood-selector">
        {moods.map((m) => (
          <motion.button
            key={m.emoji}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setMood(m.emoji)}
            style={{
              fontSize: "1.8rem",
              filter: mood === m.emoji ? "drop-shadow(0 0 6px var(--misty-accent))" : "none",
            }}
            title={m.label}
          >
            {m.emoji}
          </motion.button>
        ))}
      </div>

      {/* Entry input */}
      <motion.textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Reflect on today’s trades, emotions, or patterns..."
        style={{
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.15)",
          color: "var(--misty-light)",
          borderRadius: "12px",
          padding: "1rem",
          width: "100%",
          minHeight: "120px",
          marginTop: "1rem",
          backdropFilter: "blur(10px)",
          fontFamily: "Inter, sans-serif",
          fontSize: "1rem",
        }}
      />

      {/* Save buttons */}
      <div className="journal-actions">
        <motion.button
          className="misty-button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleSave(false)}
        >
          💾 Save Entry
        </motion.button>

        <motion.button
          className="misty-button faint"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleClear}
        >
          🧹 Clear All
        </motion.button>
      </div>

      {/* Last saved timestamp */}
      {lastSaved && <p className="timestamp faint">Last saved: {lastSaved}</p>}

      {/* Entry list */}
      <div className="entry-list">
        <AnimatePresence>
          {entries.map((e) => {
            const m = moods.find((x) => x.emoji === e.mood);
            return (
              <motion.div
                key={e.id}
                className="entry-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  background: `linear-gradient(145deg, ${m?.color || "rgba(255,255,255,0.05)"} 0%, transparent 100%)`,
                  borderLeft: `4px solid ${m?.color || "var(--misty-mid)"}`,
                  borderRadius: "12px",
                  padding: "1rem",
                  marginBottom: "0.8rem",
                }}
              >
                <div className="entry-header">
                  <span className="entry-mood">{e.mood}</span>
                  <span className="entry-date">
                    {new Date(e.date).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <p style={{ whiteSpace: "pre-wrap" }}>{e.text}</p>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}


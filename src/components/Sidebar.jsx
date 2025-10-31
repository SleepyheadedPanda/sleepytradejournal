/* ────────────────────────────────────────────────
🌫️ Sidebar.jsx — Misty Horizon v2.5
───────────────────────────────────────────────────
Enhancements:
🪞 Framer Motion hover/tap for soft movement
💫 Active glow bar (animated gradient)
🌗 Theme toggle — Misty / Deep Mist
🎵 Sound cue on navigation
🌙 Subtle brand pulse + emojis
─────────────────────────────────────────────────── */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Moon,
  Home,
  FileText,
  BookOpen,
  BarChart3,
  Settings,
} from "lucide-react";

export default function Sidebar({ view, setView }) {
  const [theme, setTheme] = useState("misty"); // "misty" or "deep"
  const [audio] = useState(() => new Audio("/sounds/click.mp3"));

  const items = [
    { key: "dashboard", label: "🏠 Dashboard", icon: <Home size={18} /> },
    { key: "trades", label: "📜 Trade Log", icon: <FileText size={18} /> },
    { key: "journal", label: "💎 Journal", icon: <BookOpen size={18} /> },
    { key: "reports", label: "📊 Reports", icon: <BarChart3 size={18} /> },
    { key: "rules", label: "📘 Rules", icon: <Settings size={18} /> },
  ];

  // Apply theme to document root
  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  // Soft click sound cue
  const playClick = () => {
    audio.currentTime = 0;
    audio.volume = 0.15;
    audio.play().catch(() => {}); // prevent autoplay errors
  };

  return (
    <motion.aside
      className="sidebar"
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className="sidebar-inner">
        {/* Logo */}
        <motion.div
          className="sidebar-logo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <div className="logo-box misty-gradient">
            <span className="logo-text">SP</span>
          </div>
          <div className="logo-subtitle">Trade softly. Reflect deeply. 🌫️</div>
        </motion.div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {items.map((item) => (
            <motion.button
              key={item.key}
              onClick={() => {
                setView(item.key);
                playClick();
              }}
              whileHover={{ scale: 1.04, x: 4 }}
              whileTap={{ scale: 0.97 }}
              className={`nav-item ${view === item.key ? "active" : ""}`}
            >
              <div className="nav-icon">{item.icon}</div>
              <span>{item.label}</span>

              <AnimatePresence>
                {view === item.key && (
                  <motion.div
                    layoutId="active-glow"
                    className="active-bar"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  />
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </nav>

        {/* Theme Toggle */}
        <motion.div
          className="theme-toggle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              playClick();
              setTheme(theme === "misty" ? "deep" : "misty");
            }}
            className="theme-btn"
          >
            {theme === "misty" ? (
              <>
                <Moon size={16} /> Deep Mist 🌙
              </>
            ) : (
              <>
                <Sun size={16} /> Misty Light ☀️
              </>
            )}
          </motion.button>
        </motion.div>

        {/* Footer */}
        <motion.div
          className="sidebar-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <div className="small faint">🌫️ Misty Horizon v2.5</div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>by SleepyPanda 🐼</div>
        </motion.div>
      </div>
    </motion.aside>
  );
}

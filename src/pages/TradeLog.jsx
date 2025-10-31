// src/components/TradeLog.jsx
/* ─────────────────────────────────────────────────────
📘 TradeLog.jsx — The Sleepy Trade Journal
──────────────────────────────────────
Features:
• Upload CSV (auto-parse via Papa)
• Search + Sort columns
• Positive/negative row glow
• Hover expansion via Framer Motion
• Auto backup to localStorage
• Toasts + sound cue on upload
• Misty Horizon styling support
──────────────────────────────────── */

import React, { useRef, useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { parseCSV } from "../utils/parseCSV";
import { saveToStorage, loadFromStorage } from "../utils/storage";
import { Toaster, toast } from "react-hot-toast";
import uploadSound from "../assets/sound_upload.mp3"; // 🎵 optional asset

export default function TradeLog({ rows, setRows }) {
  const fileRef = useRef();
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("EnteredAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // 🔁 Load from localStorage on mount
  useEffect(() => {
    const saved = loadFromStorage("tradeLogData", []);
    if (saved.length) setRows(saved);
  }, [setRows]);

  // 💾 Auto backup every 30s
  useEffect(() => {
    const id = setInterval(() => saveToStorage("tradeLogData", rows), 30000);
    return () => clearInterval(id);
  }, [rows]);

  // 🔍 Filter and sort logic
  const filtered = useMemo(() => {
    const f = rows.filter((r) =>
      Object.values(r).some((v) =>
        String(v).toLowerCase().includes(search.toLowerCase())
      )
    );
    return [...f].sort((a, b) => {
      const A = a[sortKey];
      const B = b[sortKey];
      if (typeof A === "number" && typeof B === "number")
        return sortOrder === "asc" ? A - B : B - A;
      return sortOrder === "asc"
        ? String(A).localeCompare(String(B))
        : String(B).localeCompare(String(A));
    });
  }, [rows, search, sortKey, sortOrder]);

  // 📤 Handle CSV upload
  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    parseCSV(file, (parsedRows) => {
      const newRows = [...rows, ...parsedRows];
      setRows(newRows);
      saveToStorage("tradeLogData", newRows);

      // ✅ Play sound + toast
      const audio = new Audio(uploadSound);
      audio.volume = 0.35;
      audio.play();

      toast.success(`📁 ${parsedRows.length} trades uploaded`, {
        style: {
          borderRadius: "12px",
          background: "rgba(240, 244, 249, 0.8)",
          color: "#222",
          boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
          backdropFilter: "blur(6px)",
        },
        iconTheme: {
          primary: "#7AA7C7",
          secondary: "#fff",
        },
      });
    });
  };

  const handleSort = (key) => {
    setSortKey(key);
    setSortOrder(sortKey === key && sortOrder === "asc" ? "desc" : "asc");
  };

  return (
    <motion.div
      className="page trade-log"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {/* 🌫️ Toast Portal */}
      <Toaster position="bottom-right" />

      <div className="header-row">
        <h2 className="title">📘 Trade Log</h2>
        <div className="actions">
          <input
            type="file"
            accept=".csv"
            ref={fileRef}
            style={{ display: "none" }}
            onChange={handleUpload}
          />
          <button className="button misty-btn" onClick={() => fileRef.current.click()}>
            Upload CSV
          </button>
          <input
            type="text"
            placeholder="🔍 Search..."
            className="input misty-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container glassy">
        <table>
          <thead>
            <tr>
              {[
                "ContractName",
                "EnteredAt",
                "ExitedAt",
                "PnL",
                "Fees",
                "Net",
                "Size",
                "Type",
                "TradeDay",
              ].map((key) => (
                <th key={key} onClick={() => handleSort(key)}>
                  {key}
                  {sortKey === key ? (sortOrder === "asc" ? " ↑" : " ↓") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {filtered.map((t, i) => (
                <motion.tr
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  whileHover={{ scale: 1.01 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    background:
                      t.Net > 0
                        ? "rgba(125, 255, 179, 0.08)"
                        : t.Net < 0
                        ? "rgba(255, 120, 120, 0.06)"
                        : "transparent",
                    transition: "0.25s ease",
                  }}
                >
                  <td>{t.ContractName}</td>
                  <td>{t.EnteredAt}</td>
                  <td>{t.ExitedAt}</td>
                  <td>{t.PnL?.toFixed(2)}</td>
                  <td>{t.Fees?.toFixed(2)}</td>
                  <td>{(t.PnL - t.Fees).toFixed(2)}</td>
                  <td>{t.Size}</td>
                  <td>{t.Type}</td>
                  <td>{t.TradeDay}</td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

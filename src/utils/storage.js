/* ────────────────────────────────
📦 storage.js — Misty Horizon v2.5
────────────────────────────────
Centralized data handling for:
• Trades
• Journal notes
• Settings
──────────────────────────────── */

const APP_KEY = "sleepy_journal_data";
const APP_VERSION = "2.5";

// Default empty structure
const defaultData = {
  version: APP_VERSION,
  trades: [],
  notes: [],
  settings: {
    theme: "misty", // can add 'deep' later for dark mode
    lastBackup: null,
  },
};

// 🔹 Load data safely
export function loadData() {
  try {
    const raw = localStorage.getItem(APP_KEY);
    if (!raw) return { ...defaultData };

    const parsed = JSON.parse(raw);
    return {
      ...defaultData,
      ...parsed,
      version: APP_VERSION,
    };
  } catch (err) {
    console.error("Failed to load journal data:", err);
    return { ...defaultData };
  }
}

// 🔹 Save data (merging updates)
export function saveData(partial) {
  try {
    const existing = loadData();
    const updated = { ...existing, ...partial, version: APP_VERSION };
    localStorage.setItem(APP_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error("Failed to save journal data:", err);
  }
}

// 🔹 Clear data completely
export function clearData() {
  localStorage.removeItem(APP_KEY);
}

// 🔹 Backup system
export function backupData() {
  const data = loadData();
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `MistyHorizon_Backup_${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  a.click();

  data.settings.lastBackup = new Date().toISOString();
  saveData(data);
}

// 🔹 Restore from uploaded backup
export function restoreBackup(file, callback) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      saveData(data);
      if (callback) callback(true);
    } catch (err) {
      console.error("Restore failed:", err);
      if (callback) callback(false);
    }
  };
  reader.readAsText(file);
}

// 🔹 Auto-backup (every 30s)
export function startAutoBackup() {
  setInterval(() => {
    const data = loadData();
    saveData(data);
  }, 30000);
}

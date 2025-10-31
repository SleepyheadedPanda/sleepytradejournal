/* ────────────────────────────────────────────────
📂 parseCSV.js — Misty Horizon Edition (v3)
───────────────────────────────────────────────────
Enhancements:
• Auto-detects headers & normalizes key names
• Gracefully handles malformed rows
• Parses numerics safely (via parseNumber)
• Supports both File input + raw CSV string
─────────────────────────────────────────────────── */

import Papa from "papaparse";
import { parseNumber, toDateKey } from "./calculations";

/**
 * Parses a CSV file or string into normalized trade rows.
 * @param {File|String} input - File object (from input) or raw CSV string.
 * @param {Function} callback - Receives parsed trade rows.
 */
export function parseCSV(input, callback) {
  const isString = typeof input === "string";

  Papa.parse(input, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    complete: (results) => {
      const data = Array.isArray(results.data) ? results.data : [];
      const trades = data
        .map((row) => normalizeRow(row))
        .filter((r) => r.ContractName && (r.EnteredAt || r.TradeDay));

      callback(trades);
    },
    error: (err) => {
      console.error("❌ CSV parsing error:", err);
      callback([]);
    },
  });
}

/**
 * Normalizes a single trade row, ensuring consistent keys & types.
 */
function normalizeRow(row) {
  const mapKey = (k) => (k ? String(k).trim().toLowerCase() : "");

  const get = (keys) => {
    for (const key of keys) {
      const val = row[key] ?? row[Object.keys(row).find((r) => mapKey(r) === mapKey(key))];
      if (val !== undefined && val !== "") return val;
    }
    return "";
  };

  return {
    Id: Math.random().toString(36).slice(2, 9),
    ContractName: get(["ContractName", "Contract", "Symbol"]),
    EnteredAt: get(["EnteredAt", "EntryTime", "OpenTime"]),
    ExitedAt: get(["ExitedAt", "ExitTime", "CloseTime"]),
    EntryPrice: parseNumber(get(["EntryPrice", "Entry", "OpenPrice"])),
    ExitPrice: parseNumber(get(["ExitPrice", "Exit", "ClosePrice"])),
    Fees: parseNumber(get(["Fees", "Commission", "Cost"])),
    PnL: parseNumber(get(["PnL", "Profit", "NetProfit"])),
    Size: parseNumber(get(["Size", "Qty", "Quantity"])) || 1,
    Type: get(["Type", "Side", "Position"]),
    TradeDay: toDateKey(get(["TradeDay", "Date", "SessionDate"])),
    TradeDuration: get(["TradeDuration", "Duration", "Length"]),
    Strategy: get(["Strategy", "Setup", "Tag"]),
    Session: get(["Session", "Timeframe"]),
    Emotion: get(["Emotion", "Mood"]) || "",
    Notes: get(["Notes", "Comment", "Remarks"]) || "",
  };
}

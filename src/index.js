/* ─────────────────────────────────────────────────────
   index.jsx — Misty Horizon Journal (Final v4)
   • Keeps original structure intact
   • Adds safety, loading fade, and environment readiness
────────────────────────────────────────────────────── */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./style.css";

// Optional: Smooth fade-in effect on app load
const rootEl = document.getElementById("root");
if (rootEl) {
  rootEl.style.opacity = 0;
  rootEl.style.transition = "opacity 0.8s ease";
}

// Create root (React 18+ API)
try {
  const root = ReactDOM.createRoot(rootEl);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

  // Fade in once mounted
  requestAnimationFrame(() => {
    rootEl.style.opacity = 1;
  });
} catch (err) {
  console.error("App failed to mount:", err);
  const fallback = document.createElement("div");
  fallback.style.cssText = `
    font-family: sans-serif;
    color: #ccc;
    background: #1a1a1a;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
  `;
  fallback.innerHTML = `
    <div>
      <h2>⚠️ Misty Horizon Journal — Error Loading App</h2>
      <p>Try refreshing the page or checking your build configuration.</p>
    </div>
  `;
  document.body.appendChild(fallback);
}

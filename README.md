# AquaGuard AI 🌱💧
**Autonomous Agricultural Irrigation & Leakage Detection Agent**

### 🔗 Live Demo
👉 **[Open Live Dashboard (Vercel)](https://aquaguard-ai-ecru.vercel.app)**  
*(Note: Backend is hosted on Render free tier — allow ~30s on first load if waking from sleep.)*

### 👥 Team Architecture
- **`agent/`** — Autonomous decision engine, safety guardrails, and water-savings logic (`AquaGuardAgent`)
- **`backend/`** — Flask API server (`:5001`), SQLite logging/alerts, sensor & weather simulation
- **`frontend/`** — React + Vite + Tailwind + Recharts AgriTech dashboard with India coverage map & 3 themes

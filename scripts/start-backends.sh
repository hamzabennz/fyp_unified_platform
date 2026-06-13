#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Start all FYP backend services for the unified platform demo.
# Each runs in its own background process; logs go to ./.run-logs/.
# Stop everything with: kill $(cat .run-logs/*.pid)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

# Adjust these paths if your repos live elsewhere.
PLANNER_DIR="${PLANNER_DIR:-$HOME/Documents/GitHub/Planner_Component}"
RAG_DIR="${RAG_DIR:-$HOME/Documents/GitHub/fyp_rag}"
ODR_DIR="${ODR_DIR:-$HOME/Documents/GitHub/open_deep_research}"
EVENTS_DIR="${EVENTS_DIR:-$HOME/Documents/ensia/FYP/fyp_event_extraction}"

LOG_DIR="$(pwd)/.run-logs"
mkdir -p "$LOG_DIR"

start() {
  local name="$1"; local dir="$2"; shift 2
  echo "▶ Starting $name ..."
  ( cd "$dir" && "$@" >"$LOG_DIR/$name.log" 2>&1 & echo $! >"$LOG_DIR/$name.pid" )
  sleep 0.3
  echo "  pid $(cat "$LOG_DIR/$name.pid")  ·  logs: $LOG_DIR/$name.log"
}

# ── 1. Planner — FastAPI on :8000 ────────────────────────────────────────────
start planner "$PLANNER_DIR" \
  uv run uvicorn api:app --host 0.0.0.0 --port 8000 --reload

# ── 2. RAG — Flask on :5000 ──────────────────────────────────────────────────
start rag "$RAG_DIR" \
  uv run python app.py

# ── 3. Open Deep Research — LangGraph dev server on :2024 ────────────────────
start odr "$ODR_DIR" \
  uvx --refresh --from "langgraph-cli[inmem]" \
  --with-editable . --python 3.11 \
  langgraph dev --allow-blocking --port 2024

# ── 4. Event Extraction — FastAPI on :8001 ───────────────────────────────────
start events "$EVENTS_DIR" \
  uv run uvicorn backend_service.app.main:app \
  --host 0.0.0.0 --port 8001 --reload

echo ""
echo "✅ All services launching. Give them ~10–30s to warm up."
echo "   Then run the frontend:  npm run dev   →  http://localhost:3000"
echo "   Health check:           http://localhost:3000/api/health"
echo ""
echo "   Tail a log:  tail -f $LOG_DIR/odr.log"
echo "   Stop all:    kill \$(cat $LOG_DIR/*.pid)"

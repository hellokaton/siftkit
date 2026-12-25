#!/usr/bin/env bash
set -euo pipefail

# Ensure Node 24+ (mise) is on PATH when invoked from bare systemd --user or cron

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LLAMA_BIN="${LLAMA_BIN:-$ROOT/llama-cpp/llama-b13710/llama-server}"
MODELS_DIR="${MODELS_DIR:-$ROOT/../../models}"
RUN_DIR="$ROOT/.run"
mkdir -p "$RUN_DIR"

# Primary generalist model (e.g. Qwen3.5-4B / Qwen3.5-9B / SiftJev-4B / Kev-4B)
MODEL_PATH="${MODEL_PATH:-$MODELS_DIR/SiftJev-4B-Q4_K_M.gguf}"
LORA_PATH="${LORA_PATH:-}"
# Optional companion safety guard (e.g. GUARD_MODEL_PATH=$MODELS_DIR/Qwen3Guard-Gen-0.6B.Q8_0.gguf)
GUARD_MODEL_PATH="${GUARD_MODEL_PATH:-}"
GUARD_PORT="${GUARD_PORT:-8789}"
SAFETY_GATE_DEFAULT="${SAFETY_GATE_DEFAULT:-off}" # off | attach

DEVICE_MODE="${DEVICE_MODE:-vulkan}" # vulkan | cpu
THREADS="${THREADS:-12}"
CTX_SIZE="${CTX_SIZE:-4096}"
UBATCH_SIZE="${UBATCH_SIZE:-2048}"
LLAMA_PORT="${LLAMA_PORT:-8788}"
GATEWAY_PORT="${GATEWAY_PORT:-8787}"
GATEWAY_HOST="${GATEWAY_HOST:-127.0.0.1}"
SYSTEMONE_BACKEND="${SYSTEMONE_BACKEND:-auto}"
PROMPT_FORMAT="${PROMPT_FORMAT:-jevany-letter}"
LLAMA_BACKENDS_JSON="${LLAMA_BACKENDS_JSON:-}"

if [[ ! -x "$LLAMA_BIN" ]]; then
  echo "ERROR: llama-server not found at $LLAMA_BIN" >&2
  exit 1
fi
if [[ ! -f "$MODEL_PATH" ]]; then
  echo "ERROR: model file not found at $MODEL_PATH" >&2
  exit 1
fi

# Stop any prior lab instance cleanly
"$ROOT/scripts/stop.sh" >/dev/null 2>&1 || true

DEV_ARGS=()
if [[ "$DEVICE_MODE" == "vulkan" ]]; then
  DEV_ARGS=(-ngl 99 --device Vulkan0)
else
  DEV_ARGS=(-ngl 0 --device none)
fi

LLAMA_ARGS=(
  -m "$MODEL_PATH"
  --host 127.0.0.1
  --port "$LLAMA_PORT"
  -c "$CTX_SIZE"
  -ub "$UBATCH_SIZE"
  -b "$UBATCH_SIZE"
  -t "$THREADS"
  --parallel 1
  --cache-ram 512
  "${DEV_ARGS[@]}"
)

if [[ -n "$LORA_PATH" ]]; then
  LLAMA_ARGS+=(--lora "$LORA_PATH")
fi

echo "[start] Launching primary llama-server ($DEVICE_MODE, threads=$THREADS, model=$(basename "$MODEL_PATH")) on 127.0.0.1:$LLAMA_PORT ..."
nohup "$LLAMA_BIN" "${LLAMA_ARGS[@]}" > "$RUN_DIR/llama-server.log" 2>&1 &
LLAMA_PID=$!
echo "$LLAMA_PID" > "$RUN_DIR/llama-server.pid"

GUARD_UPSTREAM_URL=""
if [[ -n "$GUARD_MODEL_PATH" ]]; then
  if [[ ! -f "$GUARD_MODEL_PATH" ]]; then
    echo "ERROR: GUARD_MODEL_PATH not found at $GUARD_MODEL_PATH" >&2
    "$ROOT/scripts/stop.sh" >/dev/null 2>&1 || true
    exit 1
  fi
  echo "[start] Launching companion safety guard ($(basename "$GUARD_MODEL_PATH")) on 127.0.0.1:$GUARD_PORT ..."
  nohup "$LLAMA_BIN" \
    -m "$GUARD_MODEL_PATH" \
    --host 127.0.0.1 \
    --port "$GUARD_PORT" \
    -c 2048 -ub 1024 -b 1024 -t 4 \
    --parallel 1 --cache-ram 128 \
    "${DEV_ARGS[@]}" > "$RUN_DIR/guard-server.log" 2>&1 &
  GUARD_PID=$!
  echo "$GUARD_PID" > "$RUN_DIR/guard-server.pid"
  GUARD_UPSTREAM_URL="http://127.0.0.1:$GUARD_PORT"
fi

wait_llama() {
  local name="$1"
  local pid="$2"
  local port="$3"
  local logf="$4"
  for _ in $(seq 1 90); do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "ERROR: $name exited prematurely. Last log lines:" >&2
      tail -n 30 "$logf" >&2
      "$ROOT/scripts/stop.sh" >/dev/null 2>&1 || true
      exit 1
    fi
    if curl -fsS "http://127.0.0.1:$port/health" >/dev/null 2>&1; then
      return 0
    fi
    sleep 0.5
  done
  echo "ERROR: $name did not become healthy in time" >&2
  tail -n 30 "$logf" >&2
  "$ROOT/scripts/stop.sh" >/dev/null 2>&1 || true
  exit 1
}

wait_llama "llama-server" "$LLAMA_PID" "$LLAMA_PORT" "$RUN_DIR/llama-server.log"
if [[ -n "$GUARD_UPSTREAM_URL" ]]; then
  wait_llama "guard-server" "$GUARD_PID" "$GUARD_PORT" "$RUN_DIR/guard-server.log"
fi

echo "[start] Launching sift-serve on $GATEWAY_HOST:$GATEWAY_PORT ..."
nohup env \
  GATEWAY_HOST="$GATEWAY_HOST" \
  GATEWAY_PORT="$GATEWAY_PORT" \
  LLAMA_UPSTREAM_URL="http://127.0.0.1:$LLAMA_PORT" \
  GUARD_UPSTREAM_URL="$GUARD_UPSTREAM_URL" \
  SAFETY_GATE_DEFAULT="$SAFETY_GATE_DEFAULT" \
  LLAMA_BACKENDS_JSON="$LLAMA_BACKENDS_JSON" \
  MODELS_DIR="$MODELS_DIR" \
  SYSTEMONE_BACKEND="$SYSTEMONE_BACKEND" \
  PROMPT_FORMAT="$PROMPT_FORMAT" \
  node "$ROOT/gateway/server.ts" > "$RUN_DIR/gateway.log" 2>&1 &
GW_PID=$!
echo "$GW_PID" > "$RUN_DIR/gateway.pid"

for _ in $(seq 1 20); do
  if curl -fsS "http://$GATEWAY_HOST:$GATEWAY_PORT/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

echo "[ready] Gateway health:"
curl -fsS "http://$GATEWAY_HOST:$GATEWAY_PORT/health"
echo ""

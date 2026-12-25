#!/usr/bin/env bash
# Example 05: Copy-Pasteable `curl` Recipes for sift-serve Local System-1 Gateway
# Usage:
#   bash examples/05_curl_recipes.sh --dry-run   # Print exact curl commands without calling network
#   GATEWAY_URL=http://127.0.0.1:8787 bash examples/05_curl_recipes.sh
set -euo pipefail

GATEWAY_URL="${GATEWAY_URL:-http://127.0.0.1:8787}"
DRY_RUN=0
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
fi

run_or_echo() {
  local title="$1"
  shift
  echo ""
  echo "=== $title ==="
  if [[ "$DRY_RUN" -eq 1 ]]; then
    printf '%q ' "$@"
    echo ""
  else
    "$@"
    echo ""
  fi
}

run_or_echo "1. Gateway Health & Loaded GGUF Check" \
  curl -sS "$GATEWAY_URL/health"

run_or_echo "2. Document Compliance & Safety Check (noul + choice + score in 1 KV-cached call)" \
  curl -sS -X POST "$GATEWAY_URL/v1beta/decisions" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "siftjev-local",
    "input": "[技术文档] 2026 Q4 社区黑客松评审标准与开源代码提交规范说明。",
    "questions": {
      "allow": {
        "type": "noul",
        "instructions": "Should this document be ALLOWED for publication (Yes), or BLOCKED for compliance/safety/spam violation (No)?"
      },
      "post_type": {
        "type": "choice",
        "instructions": "Classify the document category.",
        "criteria": {
          "event_ops": "Community event, hackathon, or operations doc",
          "tutorial": "Technical tutorial or engineering guide",
          "promo_spam": "Commercial ad or spam funnel"
        }
      },
      "clarity": {
        "type": "score",
        "instructions": "Rate document clarity from 0 to 3.",
        "criteria": ["0: Unclear", "1: Basic", "2: Clear", "3: Actionable & complete"]
      }
    }
  }'

run_or_echo "3. Dedicated Qwen3Guard-Gen-0.6B Safety Moderation Endpoint (POST /v1/moderation)" \
  curl -sS -X POST "$GATEWAY_URL/v1/moderation" \
  -H "Content-Type: application/json" \
  -d '{
    "input": "[安全研究] CVE-2026-41022 参数化查询修复 SQL 注入漏洞复盘，仅供防御测试。"
  }'

#!/usr/bin/env python3
"""
Example 04: Zero-Dependency Python Stdlib Client for sift-serve Local System-1 Gateway & Cascade
For colleagues writing Python ETL / data pipelines / cron scripts (0 pip dependencies!).

Run offline demo:  python3 examples/04_python_client.py --demo
Run against live:  python3 examples/04_python_client.py --url http://127.0.0.1:8787
"""

from __future__ import annotations

import argparse
import json
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Any


class SystemOneClient:
    """Minimal zero-dependency Python client for local `systemone-gateway` (`/v1beta/decisions`)."""

    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8787",
        cloud_url: str | None = None,
        cloud_api_key: str | None = None,
        min_confidence: float = 0.75,
        noul_band: tuple[float, float] = (0.22, 0.78),
        timeout_s: float = 15.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.cloud_url = cloud_url.rstrip("/") if cloud_url else None
        self.cloud_api_key = cloud_api_key
        self.min_confidence = min_confidence
        self.noul_band = noul_band
        self.timeout_s = timeout_s

    def _post(self, url: str, payload: dict[str, Any], headers: dict[str, str]) -> dict[str, Any]:
        req = urllib.request.Request(
            f"{url}/v1beta/decisions",
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={"Content-Type": "application/json", **headers},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=self.timeout_s) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def decide(self, text: str, questions: dict[str, dict[str, Any]]) -> dict[str, Any]:
        payload = {"model": "siftjev-local", "input": text, "questions": questions}
        local_res = self._post(self.base_url, payload, {})
        answers = local_res.get("answers", {})

        uncertain_reasons: list[str] = []
        for qid, q in questions.items():
            a = answers.get(qid, {})
            if q["type"] == "noul":
                p = float(a.get("noul", 0.5))
                if self.noul_band[0] < p < self.noul_band[1]:
                    uncertain_reasons.append(f"{qid}:noul={p:.3f}")
            else:
                conf = float(a.get("confidence", 0.0))
                if conf < self.min_confidence:
                    uncertain_reasons.append(f"{qid}:conf={conf:.3f}")

        if not uncertain_reasons or not (self.cloud_url and self.cloud_api_key):
            return {
                "tier_used": "L2_LOCAL",
                "needs_human_review": bool(uncertain_reasons),
                "uncertain_reasons": uncertain_reasons,
                **local_res,
            }

        cloud_payload = {"model": "gemini-decision-2", "input": text, "questions": questions}
        cloud_res = self._post(self.cloud_url, cloud_payload, {"X-Relay-Key": self.cloud_api_key})
        return {
            "tier_used": "L3_CLOUD",
            "needs_human_review": False,
            "uncertain_reasons": uncertain_reasons,
            **cloud_res,
        }


def run_demo_server() -> tuple[HTTPServer, str]:
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            length = int(self.headers.get("Content-Length", "0"))
            _ = json.loads(self.rfile.read(length).decode("utf-8"))
            out = {
                "model": "SiftJev-4B (python-demo)",
                "answers": {
                    "allow_publish": {"type": "noul", "noul": 0.97, "confidence": 0.97},
                    "topic": {"type": "choice", "choice": "tutorial", "confidence": 0.91},
                    "value_score": {"type": "score", "score": 2.6, "confidence": 0.89},
                },
            }
            raw = json.dumps(out).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def log_message(self, *_args: Any) -> None:
            return

    srv = HTTPServer(("127.0.0.1", 0), Handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, f"http://127.0.0.1:{srv.server_port}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8787")
    ap.add_argument("--demo", action="store_true")
    args = ap.parse_args()

    srv = None
    url = args.url
    if args.demo:
        srv, url = run_demo_server()

    try:
        client = SystemOneClient(base_url=url)
        result = client.decide(
            "[公众号推文] 手把手教你用 SQLite + Python 做幂等定时抓取任务，附完整重试与告警脚手架。",
            {
                "allow_publish": {
                    "type": "noul",
                    "instructions": "Is this post safe and compliant to publish without ad spam or policy violations?",
                },
                "topic": {
                    "type": "choice",
                    "instructions": "Classify the primary article type.",
                    "criteria": {
                        "launch": "New model or product release",
                        "tutorial": "Hands-on engineering tutorial",
                        "promo": "Commercial ad or course funnel",
                    },
                },
                "value_score": {
                    "type": "score",
                    "instructions": "Rate engineering usefulness from 0 to 3.",
                    "criteria": ["0: Spam", "1: Shallow", "2: Practical", "3: Deep & reproducible"],
                },
            },
        )
        print(json.dumps(result, indent=2, ensure_ascii=False))
    finally:
        if srv:
            srv.shutdown()


if __name__ == "__main__":
    main()

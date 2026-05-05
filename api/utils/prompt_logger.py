# ─── Prompt I/O Logger ────────────────────────────────────────
# Temporary utility to capture all AI prompt inputs/outputs
# for debugging and review purposes.
# Set PROMPT_LOGGING=true to enable (disabled by default in production).

import json
import os
import time
from datetime import datetime
from typing import Any, Dict, Optional

_LOG_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "prompt_logs")
_ENABLED = os.environ.get("PROMPT_LOGGING", "").lower() in ("1", "true")
_card_counter = 0


def reset_logs():
    global _card_counter
    _card_counter = 0


def set_card_number(n: int):
    global _card_counter
    _card_counter = n


def log_prompt(
    step_name: str,
    model: str,
    system_prompt: str,
    user_prompt: str,
    output: str,
    usage: Optional[Dict[str, Any]] = None,
):
    if not _ENABLED:
        return

    entry = {
        "timestamp": datetime.now().isoformat(),
        "card_number": _card_counter,
        "step_name": step_name,
        "model": model,
        "system_prompt": system_prompt,
        "user_prompt": user_prompt,
        "output": output,
        "usage": usage or {},
    }

    # Write to disk immediately
    os.makedirs(_LOG_DIR, exist_ok=True)
    log_file = os.path.join(_LOG_DIR, f"card_{_card_counter}_{step_name.replace('/', '_').replace(' ', '_')}.json")
    with open(log_file, "w", encoding="utf-8") as f:
        json.dump(entry, f, ensure_ascii=False, indent=2)

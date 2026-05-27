# ─── Shared Pricing & Cost Calculation ──────────────────────
# All AI modules must import from here. Do NOT duplicate this function.
# Ported from: web/lib/ai/pricing.ts

from typing import Dict

# Per 1M tokens
PRICING: Dict[str, Dict[str, float]] = {
    # Google Gemini models — keys must match the model IDs in gemini_service.py
    "gemini-3.1-pro-preview": {"input": 2.0, "output": 12.0},
    "gemini-3-flash-preview": {"input": 0.15, "output": 0.60},
}

# Default fallback model for pricing if model is not found
DEFAULT_PRICING_MODEL = "gemini-3.1-pro-preview"


def calculate_cost(model: str, input_tokens: int, output_tokens: int) -> float:
    """Calculate API cost in USD based on model and token counts."""
    pricing = PRICING.get(model, PRICING[DEFAULT_PRICING_MODEL])
    return (input_tokens * pricing["input"] + output_tokens * pricing["output"]) / 1_000_000

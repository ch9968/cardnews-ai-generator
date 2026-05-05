# ─── Gemini AI Service ───────────────────────────────────────
# Google Gemini API calls for pipeline steps and topic research.
# Ported from: web/lib/ai/gemini.ts
#
# NOTE: The TypeScript code uses `new GoogleGenAI({ vertexai: true, apiKey })`.
# In Python (google-genai SDK), we mirror this with vertexai=True + api_key.
# API keys starting with "AQ." are Vertex AI Express Mode keys that route to
# aiplatform.googleapis.com — NOT the Gemini Developer API (AIza... keys).
# Use: genai.Client(vertexai=True, api_key=api_key)

import logging
from typing import Any, Callable, Dict, Optional

from google import genai
from google.genai import types as genai_types

from utils.pricing import calculate_cost
from utils.prompt_logger import log_prompt
from utils.retry import RetryConfig, with_retry

logger = logging.getLogger(__name__)

# ─── Models ──────────────────────────────────────────────────

GEMINI_PRO_MODEL = "gemini-3.1-pro-preview"
GEMINI_FLASH_MODEL = "gemini-3-flash-preview"

# Retry config — generous retries with jitter to survive rate limits
GEMINI_RETRY_CONFIG = RetryConfig(max_retries=5, base_delay_ms=15000, use_jitter=True)


# ─── Generic Gemini Step Runner ───────────────────────────────

async def run_gemini_pipeline_step(
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    step_name: str,
    parser: Callable[[str], Any],
    options: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Execute a single Gemini pipeline step with retry.
    Returns { "result": parsed_output, "usage": step_usage_dict }

    options keys:
      model (str): override model, defaults to GEMINI_PRO_MODEL
      thinking_level (str): "LOW" | "MEDIUM" | "HIGH" | "NONE"
      use_google_search (bool): enable Google Search grounding tool
    """
    options = options or {}
    model_id = options.get("model", GEMINI_PRO_MODEL)
    client = genai.Client(vertexai=True, api_key=api_key)

    async def _call():
        config_kwargs: Dict[str, Any] = {
            "system_instruction": system_prompt,
        }

        if options.get("thinking_level"):
            config_kwargs["thinking_config"] = genai_types.ThinkingConfig(
                thinking_budget=-1  # dynamic thinking; Python SDK uses budget not level
            )

        if options.get("use_google_search"):
            config_kwargs["tools"] = [genai_types.Tool(google_search=genai_types.GoogleSearch())]

        response = await client.aio.models.generate_content(
            model=model_id,
            contents=user_prompt,
            config=genai_types.GenerateContentConfig(**config_kwargs),
        )

        text = response.text or ""
        if not text.strip():
            raise ValueError(f"[{step_name}] Gemini 응답에서 텍스트를 찾을 수 없습니다")

        result = parser(text)

        input_tokens = (response.usage_metadata.prompt_token_count or 0) if response.usage_metadata else 0
        output_tokens = (response.usage_metadata.candidates_token_count or 0) if response.usage_metadata else 0

        log_prompt(
            step_name=step_name,
            model=model_id,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            output=text,
            usage={"input_tokens": input_tokens, "output_tokens": output_tokens},
        )

        return {
            "result": result,
            "usage": {
                "model": model_id,
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "cost_usd": calculate_cost(model_id, input_tokens, output_tokens),
            },
        }

    return await with_retry(_call, step_name, GEMINI_RETRY_CONFIG)


# ─── Topic Research: Google Search + Deep Think ───────────────

async def run_gemini_topic_research(
    api_key: str,
    topic: str,
    system_prompt: str,
) -> Dict[str, Any]:
    """
    Run topic research using Gemini Pro with Google Search grounding.
    Returns { "summary": str, "usage": step_usage_dict }
    """
    client = genai.Client(vertexai=True, api_key=api_key)

    async def _call():
        response = await client.aio.models.generate_content(
            model=GEMINI_PRO_MODEL,
            contents=f'다음 주제에 대해 철저히 조사해주세요: "{topic}"',
            config=genai_types.GenerateContentConfig(
                system_instruction=system_prompt,
                tools=[genai_types.Tool(google_search=genai_types.GoogleSearch())],
                thinking_config=genai_types.ThinkingConfig(thinking_budget=-1),
            ),
        )

        text = response.text or ""
        if not text.strip():
            raise ValueError("[주제 리서치] Gemini 검색 결과를 가져올 수 없습니다")

        input_tokens = (response.usage_metadata.prompt_token_count or 0) if response.usage_metadata else 0
        output_tokens = (response.usage_metadata.candidates_token_count or 0) if response.usage_metadata else 0

        log_prompt(
            step_name="Step0_TopicResearch_Gemini",
            model=f"{GEMINI_PRO_MODEL}+search+deepthink",
            system_prompt=system_prompt,
            user_prompt=f'다음 주제에 대해 철저히 조사해주세요: "{topic}"',
            output=text,
            usage={"input_tokens": input_tokens, "output_tokens": output_tokens},
        )

        return {
            "summary": text,
            "usage": {
                "model": f"{GEMINI_PRO_MODEL}+search+deepthink",
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "cost_usd": calculate_cost(GEMINI_PRO_MODEL, input_tokens, output_tokens),
            },
        }

    return await with_retry(_call, "주제 리서치(Gemini)", GEMINI_RETRY_CONFIG)

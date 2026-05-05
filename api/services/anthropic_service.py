# ─── Anthropic API Service ───────────────────────────────────
# Low-level Anthropic SDK calls only.
# Ported from: web/lib/ai/anthropic.ts

import logging
from typing import Any, Callable, Dict, Optional, TypeVar

import anthropic

from utils.pricing import calculate_cost
from utils.prompt_logger import log_prompt
from utils.retry import RetryConfig, with_retry

logger = logging.getLogger(__name__)

# ─── Models & Constants ─────────────────────────────────────

SONNET_MODEL = "claude-sonnet-4-6"
OPUS_MODEL = "claude-opus-4-6"

# Delay between pipeline steps (ms) — prevents consecutive rate limits
PIPELINE_STEP_DELAY_MS = 500

# 429 retry config — generous retries with jitter to survive rate limits
ANTHROPIC_RETRY_CONFIG = RetryConfig(max_retries=5, base_delay_ms=15000, use_jitter=True)

PIPELINE_MAX_TOKENS = {
    "topicResearch": 4096,
    "editor": 2048,
    "researcher": 4096,
    "writer": 4096,
}

# Web search cost: $10 per 1,000 searches (Anthropic fallback)
WEB_SEARCH_COST_PER_REQUEST = 0.01

T = TypeVar("T")


# ─── Pipeline Step Runner (Anthropic) ───────────────────────

async def run_anthropic_pipeline_step(
    client: anthropic.AsyncAnthropic,
    model: str,
    max_tokens: int,
    system_prompt: str,
    user_prompt: str,
    step_name: str,
    parser: Callable[[str], Any],
) -> Dict[str, Any]:
    """
    Execute a single Anthropic pipeline step with retry.
    Returns { "result": parsed_output, "usage": step_usage_dict }
    """
    async def _call():
        response = await client.messages.create(
            model=model,
            max_tokens=max_tokens,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )

        text_block = next(
            (block for block in response.content if block.type == "text"), None
        )
        if not text_block:
            raise ValueError(f"[{step_name}] AI 응답에서 텍스트를 찾을 수 없습니다")

        result = parser(text_block.text)

        input_tokens = response.usage.input_tokens
        output_tokens = response.usage.output_tokens
        cost_usd = calculate_cost(model, input_tokens, output_tokens)

        log_prompt(
            step_name=step_name,
            model=model,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            output=text_block.text,
            usage={"input_tokens": input_tokens, "output_tokens": output_tokens},
        )

        return {
            "result": result,
            "usage": {
                "model": model,
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "cost_usd": cost_usd,
            },
        }

    return await with_retry(_call, step_name, ANTHROPIC_RETRY_CONFIG)


# ─── Topic Research (Anthropic web_search fallback) ─────────

async def run_anthropic_topic_research(
    client: anthropic.AsyncAnthropic,
    topic: str,
    system_prompt: str,
) -> Dict[str, Any]:
    """
    Run topic research using Anthropic's web_search tool.
    Returns { "summary": str, "usage": step_usage_dict, "search_count": int }
    """
    messages = [
        {
            "role": "user",
            "content": f'다음 주제에 대해 웹 검색을 여러 번 수행하여 철저히 조사해주세요: "{topic}"',
        }
    ]

    tool_config = {
        "type": "web_search_20250305",
        "name": "web_search",
        "max_uses": 5,
        "user_location": {
            "type": "approximate",
            "country": "KR",
            "timezone": "Asia/Seoul",
        },
    }

    total_input_tokens = 0
    total_output_tokens = 0
    total_search_requests = 0

    async def _initial_call():
        return await client.messages.create(
            model=SONNET_MODEL,
            max_tokens=PIPELINE_MAX_TOKENS["topicResearch"],
            system=system_prompt,
            tools=[tool_config],
            messages=messages,
        )

    response = await with_retry(_initial_call, "주제 리서치(Anthropic)", ANTHROPIC_RETRY_CONFIG)

    total_input_tokens += response.usage.input_tokens
    total_output_tokens += response.usage.output_tokens
    # server_tool_use is an undocumented attribute on the usage object
    server_tool_use = getattr(response.usage, "server_tool_use", None)
    if server_tool_use:
        total_search_requests += getattr(server_tool_use, "web_search_requests", 0) or 0

    # Handle pause_turn: up to 2 continuations
    pause_count = 0
    while getattr(response, "stop_reason", None) == "pause_turn" and pause_count < 2:
        pause_count += 1
        continuation_messages = [
            *messages,
            {"role": "assistant", "content": response.content},
            {"role": "user", "content": "계속 조사를 이어서 완료해주세요."},
        ]

        async def _continue_call():
            return await client.messages.create(
                model=SONNET_MODEL,
                max_tokens=PIPELINE_MAX_TOKENS["topicResearch"],
                system=system_prompt,
                tools=[tool_config],
                messages=continuation_messages,
            )

        continuation = await with_retry(_continue_call, "주제 리서치 계속", ANTHROPIC_RETRY_CONFIG)
        total_input_tokens += continuation.usage.input_tokens
        total_output_tokens += continuation.usage.output_tokens
        cont_server_tool_use = getattr(continuation.usage, "server_tool_use", None)
        if cont_server_tool_use:
            total_search_requests += getattr(cont_server_tool_use, "web_search_requests", 0) or 0
        response = continuation

    text_blocks = "\n".join(
        block.text
        for block in response.content
        if block.type == "text"
    )

    if not text_blocks.strip():
        raise ValueError("[주제 리서치] 웹 검색 결과를 가져올 수 없습니다")

    log_prompt(
        step_name="Step0_TopicResearch_Anthropic",
        model=SONNET_MODEL,
        system_prompt=system_prompt,
        user_prompt=f'다음 주제에 대해 웹 검색을 여러 번 수행하여 철저히 조사해주세요: "{topic}"',
        output=text_blocks,
        usage={"input_tokens": total_input_tokens, "output_tokens": total_output_tokens},
    )

    token_cost = calculate_cost(SONNET_MODEL, total_input_tokens, total_output_tokens)
    search_cost = total_search_requests * WEB_SEARCH_COST_PER_REQUEST

    return {
        "summary": text_blocks,
        "search_count": total_search_requests,
        "usage": {
            "model": SONNET_MODEL,
            "input_tokens": total_input_tokens,
            "output_tokens": total_output_tokens,
            "cost_usd": token_cost + search_cost,
        },
    }

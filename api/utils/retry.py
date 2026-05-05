# ─── Shared Retry / Delay / Error Classification ───────────
# All AI modules must import from here. Do NOT duplicate these functions.
# Ported from: web/lib/ai/retry.ts

import asyncio
import logging
import random
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, List, Optional, Type, TypeVar

logger = logging.getLogger(__name__)

T = TypeVar("T")


@dataclass
class RetryConfig:
    max_retries: int = 3          # default 3
    base_delay_ms: int = 10000    # default 10000ms
    max_delay_ms: int = 120000    # cap at 2 minutes
    use_jitter: bool = True       # default True — prevents thundering herd
    non_retryable_errors: List[Type[Exception]] = field(default_factory=list)


DEFAULT_RETRY_CONFIG = RetryConfig()


async def delay(ms: int) -> None:
    """Async sleep for the given number of milliseconds."""
    await asyncio.sleep(ms / 1000.0)


def _extract_retry_after_ms(err: Any) -> Optional[int]:
    """
    Extract Retry-After header from Anthropic SDK errors (in ms).
    Returns None if not available.
    """
    try:
        headers = getattr(err, "response", None)
        if headers is not None:
            headers = getattr(headers, "headers", None)
        if headers:
            retry_after = headers.get("retry-after")
            if retry_after:
                return int(float(retry_after) * 1000)
    except (ValueError, TypeError, AttributeError):
        pass
    return None


def is_retryable_error(err: Any) -> bool:
    """
    Determine if an error should be retried.
    Covers Anthropic SDK errors, Google GenAI errors, and message-based patterns.
    """
    # Anthropic SDK-specific types
    try:
        import anthropic
        if isinstance(err, anthropic.RateLimitError):
            return True
        if isinstance(err, anthropic.APIStatusError) and getattr(err, "status_code", None) == 529:
            return True
    except ImportError:
        pass

    if isinstance(err, Exception):
        msg = str(err).lower()
        retryable_patterns = [
            "429",
            "rate",
            "rate_limit",
            "quota",
            "resource_exhausted",
            "503",
            "unavailable",
            "529",
            "overloaded",
            "high demand",
            "too many requests",
        ]
        return any(pattern in msg for pattern in retryable_patterns)

    return False


async def with_retry(
    fn: Callable[[], Awaitable[T]],
    step_name: str,
    config: Optional[RetryConfig] = None,
) -> T:
    """
    Execute an async function with exponential backoff retry on rate limit errors.
    Non-retryable errors (e.g., SafetyBlockError) are re-raised immediately.
    """
    cfg = config or DEFAULT_RETRY_CONFIG

    for attempt in range(cfg.max_retries + 1):
        try:
            return await fn()
        except Exception as err:
            # Non-retryable errors → raise immediately
            for err_class in cfg.non_retryable_errors:
                if isinstance(err, err_class):
                    raise

            if is_retryable_error(err) and attempt < cfg.max_retries:
                # Prefer server-provided Retry-After over exponential backoff
                retry_after_ms = _extract_retry_after_ms(err)
                if retry_after_ms and retry_after_ms > 0:
                    wait_ms = retry_after_ms + (random.random() * 2000 if cfg.use_jitter else 0)
                else:
                    jitter = random.random() * 5000 if cfg.use_jitter else 0
                    wait_ms = cfg.base_delay_ms * (2 ** attempt) + jitter
                # Cap wait time
                wait_ms = min(wait_ms, cfg.max_delay_ms)
                logger.warning(
                    f"[{step_name}] Rate limit 감지, {round(wait_ms / 1000)}초 후 재시도 "
                    f"({attempt + 1}/{cfg.max_retries})"
                )
                await delay(int(wait_ms))
                continue
            raise

    raise RuntimeError(f"[{step_name}] 최대 재시도 횟수 초과")

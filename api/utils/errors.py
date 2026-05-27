# ─── AI Error Classification ────────────────────────────────
# Maps AI provider errors (Gemini) and message-based errors to
# user-friendly messages.
# Ported from: web/lib/ai/errors.ts

from dataclasses import dataclass
from typing import Any


@dataclass
class ClassifiedError:
    user_message: str
    raw_error: str


def classify_ai_error(err: Any) -> ClassifiedError:
    """
    Classify an error from AI API calls into a user-friendly message
    and a raw error string for logging/storage.
    """
    raw_error = f"{type(err).__name__}: {err}" if isinstance(err, Exception) else str(err)

    # Message-based classification (Gemini + generic)
    if isinstance(err, Exception):
        msg = str(err).lower()
        if "401" in msg or "authentication" in msg:
            return ClassifiedError(user_message="API 키가 유효하지 않습니다", raw_error=raw_error)
        if "429" in msg or "rate_limit" in msg or "resource_exhausted" in msg or "quota" in msg or "too many requests" in msg:
            return ClassifiedError(user_message="API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.", raw_error=raw_error)
        if "overloaded" in msg or "529" in msg:
            return ClassifiedError(
                user_message="AI 서비스가 일시적으로 과부하 상태입니다",
                raw_error=raw_error,
            )
        return ClassifiedError(user_message=str(err), raw_error=raw_error)

    return ClassifiedError(user_message="AI 생성 중 오류가 발생했습니다", raw_error=raw_error)

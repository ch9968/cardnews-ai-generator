# ─── Image Generation Service ────────────────────────────────
# Generates images via Gemini and uploads to Supabase Storage.
# Ported from: web/lib/ai/image-gen.ts + web/lib/ai/image-loop.ts

import asyncio
import logging
import os
import time
import random
from typing import Any, Callable, Dict, List, Optional

from google import genai
from google.genai import types as genai_types
from supabase import create_client, Client

from utils.prompt_logger import log_prompt
from utils.retry import RetryConfig, with_retry

logger = logging.getLogger(__name__)

# ─── Model & Config ──────────────────────────────────────────

IMAGE_MODEL = "gemini-3.1-flash-image-preview"
MAX_CONCURRENT_IMAGES = 2  # Limit parallel requests to avoid Gemini rate limits
IMAGE_REQUEST_TIMEOUT_SEC = 90  # Bound per-image wait to avoid stalled background jobs


# ─── Safety Block Detection ──────────────────────────────────

class SafetyBlockError(Exception):
    """Raised when Gemini blocks image generation due to content policy."""
    pass


# Image generation retry: SDK internal retry is disabled (attempts=1),
# so we handle retries here. Keep retries minimal to avoid compounding
# wait times on persistent rate limits (free tier has low RPM).
IMAGE_RETRY_CONFIG = RetryConfig(
    max_retries=2,
    base_delay_ms=5000,
    use_jitter=True,
    non_retryable_errors=[SafetyBlockError],
)


def _is_safety_block(response: Any) -> bool:
    """Return True if the response was blocked by Gemini's safety filters."""
    candidates = getattr(response, "candidates", None)
    if not candidates:
        return True  # Empty response is treated as a block
    candidate = candidates[0]
    reason = getattr(candidate, "finish_reason", None)
    # finishReason values that indicate a safety block
    blocked_reasons = {"SAFETY", "BLOCKED_REASON_UNSPECIFIED", "OTHER", "BLOCKLIST"}
    return str(reason) in blocked_reasons


# ─── Upload to Supabase Storage ──────────────────────────────

async def _upload_to_storage(image_bytes: bytes, file_path: str) -> str:
    """
    Upload image bytes to the 'card-images' Supabase Storage bucket
    using the service role key (bypasses RLS).
    Returns the public URL.
    """
    supabase_url = os.environ["SUPABASE_URL"]
    service_role_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]

    service_client: Client = create_client(supabase_url, service_role_key)

    service_client.storage.from_("card-images").upload(
        path=file_path,
        file=image_bytes,
        file_options={"content-type": "image/png", "upsert": "true"},
    )

    url_response = service_client.storage.from_("card-images").get_public_url(file_path)
    return url_response


# ─── Core: Single Image Generation Attempt ───────────────────

async def _attempt_image_generation(
    client: genai.Client,
    prompt: str,
    aspect_ratio: str,
    storage_path: str,
) -> str:
    """
    Call Gemini to generate one image and upload it to Supabase Storage.
    Returns the public URL of the uploaded image.
    """
    response = await asyncio.wait_for(
        client.aio.models.generate_content(
            model=IMAGE_MODEL,
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                response_modalities=["IMAGE"],
                image_config=genai_types.ImageConfig(
                    aspect_ratio=aspect_ratio,
                ),
            ),
        ),
        timeout=IMAGE_REQUEST_TIMEOUT_SEC,
    )

    # Safety block detection
    if _is_safety_block(response):
        raise SafetyBlockError("이미지 생성이 콘텐츠 정책에 의해 차단되었습니다")

    # Extract image bytes from response
    candidates = getattr(response, "candidates", None)
    if not candidates or not candidates[0].content or not candidates[0].content.parts:
        raise ValueError("이미지 생성 응답에서 parts를 찾을 수 없습니다")

    parts = candidates[0].content.parts
    image_part = next(
        (p for p in parts if getattr(p, "inline_data", None)),
        None,
    )
    if not image_part or not image_part.inline_data or not image_part.inline_data.data:
        raise ValueError("이미지 생성 응답에서 이미지 데이터를 찾을 수 없습니다")

    # inline_data.data is already raw bytes (google-genai SDK Blob.data: bytes)
    image_bytes = image_part.inline_data.data
    return await _upload_to_storage(image_bytes, storage_path)


# ─── Main: Generate Image (with fallback) ────────────────────

async def generate_image(
    api_key: str,
    prompt: str,
    aspect_ratio: str = "4:5",
    storage_path: Optional[str] = None,
    fallback_prompt: Optional[str] = None,
) -> str:
    """
    Generate a single image using Gemini and upload to Supabase Storage.
    Retries on rate limit errors. Falls back to fallback_prompt on Safety Block.
    Returns the public URL of the uploaded image.
    """
    # Disable SDK's internal tenacity retry — we use our own with_retry.
    # Without this, 429 errors trigger both SDK retry (5 attempts) and our
    # retry (4 attempts), causing 20+ API calls and 200s+ total wait time.
    client = genai.Client(
        vertexai=True,
        api_key=api_key,
        http_options=genai_types.HttpOptions(
            retry_options=genai_types.HttpRetryOptions(attempts=1),
        ),
    )
    file_name = storage_path or (
        f"images/{int(time.time())}_{random.randint(100000, 999999)}.png"
    )

    # First attempt: original prompt (with rate limit retries)
    try:
        return await with_retry(
            lambda: _attempt_image_generation(client, prompt, aspect_ratio, file_name),
            "이미지 생성",
            IMAGE_RETRY_CONFIG,
        )
    except Exception as err:
        # For non-rate-limit errors (Safety Block, empty response), try fallback
        if fallback_prompt:
            err_msg = str(err)
            logger.warning(f"[이미지 생성] 원본 프롬프트 실패 ({err_msg}), 폴백 프롬프트로 재시도")
            return await with_retry(
                lambda: _attempt_image_generation(client, fallback_prompt, aspect_ratio, file_name),
                "이미지 생성(폴백)",
                IMAGE_RETRY_CONFIG,
            )
        raise


# ─── Image Generation Loop ───────────────────────────────────
# Ported from: web/lib/ai/image-loop.ts

def build_cover_icon_prompt(image_prompt: str, accent_color: str = "#7056F6") -> str:
    """Build a 3D icon image generation prompt for cover slides."""
    return (
        f"A single 3D rendered glossy icon: {image_prompt}. "
        f"The icon uses the color {accent_color} as its primary color with "
        f"subtle gradients from {accent_color} to a lighter tint. "
        "Smooth glossy material with soft specular highlights and gentle shadows. "
        "Rendered in isometric or slight top-down perspective. "
        "Clean solid white background (#FFFFFF), no other objects, no text. "
        "The icon floats with a subtle soft shadow beneath it. "
        "Modern, minimal, professional 3D render style similar to Apple or Google's 3D emoji. "
        "High resolution, sharp details, studio lighting."
        "\n\nAvoid: photographic, realistic scene, people, text, watermark, "
        "logo, flat 2D, cartoon, low poly, wireframe, dark background, "
        "complex scene, multiple objects, busy composition"
    )


def build_cover_icon_fallback_prompt(accent_color: str = "#7056F6") -> str:
    """Safe fallback prompt for cover icon when original triggers Safety Block."""
    return (
        f"A single 3D rendered glossy star shape icon in {accent_color} color. "
        "Smooth glossy material with soft specular highlights. "
        "Clean solid white background, minimal composition, modern 3D render. "
        "Studio lighting, high resolution."
        "\n\nAvoid: text, watermark, dark background, complex scene"
    )


async def generate_images_for_slides(
    card_news_id: str,
    user_id: str,
    google_api_key: str,
    supabase: Any,  # supabase.Client
    on_progress: Optional[Callable] = None,
    template_slug: Optional[str] = None,
    accent_color: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate images for all slides of a card that have image_prompt but no image_url.
    All images are generated in parallel for speed.

    Returns { "succeeded": int, "failed": int, "errors": List[str] }
    """
    from services.prompts import build_nano_banana_prompt, build_safe_fallback_prompt

    # Query slides that need images
    result = (
        supabase.table("card_slides")
        .select("id, slide_index, slide_type, image_prompt")
        .eq("card_news_id", card_news_id)
        .eq("user_id", user_id)
        .is_("image_url", "null")
        .not_.is_("image_prompt", "null")
        .order("slide_index", desc=False)
        .execute()
    )

    slides_needing_images: List[Dict[str, Any]] = result.data or []

    if not slides_needing_images:
        return {"succeeded": 0, "failed": 0, "errors": []}

    total = len(slides_needing_images)
    completed_count = 0
    completed_lock = asyncio.Lock()
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_IMAGES)

    async def _generate_single(slide: Dict[str, Any]) -> Optional[str]:
        """Generate image for a single slide. Returns error message or None on success."""
        nonlocal completed_count
        async with semaphore:
            slide_type = slide.get("slide_type") or ("cover" if slide["slide_index"] == 0 else "content")
            is_cover_icon = slide_type == "cover" and template_slug == "thegrant"

            try:
                if is_cover_icon:
                    prompt = build_cover_icon_prompt(slide["image_prompt"], accent_color or "#7056F6")
                    fallback = build_cover_icon_fallback_prompt(accent_color or "#7056F6")
                    aspect_ratio = "1:1"
                else:
                    prompt = build_nano_banana_prompt(slide["image_prompt"], slide_type)
                    fallback = build_safe_fallback_prompt(slide_type)
                    aspect_ratio = "4:5"

                storage_path = (
                    f"{user_id}/{card_news_id}/slide_{str(slide['slide_index']).zfill(2)}.png"
                )

                log_prompt(
                    step_name=f"Step4_ImageGen_slide_{slide['slide_index']}",
                    model=IMAGE_MODEL,
                    system_prompt="(image generation - no system prompt)",
                    user_prompt=prompt,
                    output=f"(image generated for slide {slide['slide_index']})",
                    usage={},
                )

                image_url = await generate_image(
                    api_key=google_api_key,
                    prompt=prompt,
                    aspect_ratio=aspect_ratio,
                    storage_path=storage_path,
                    fallback_prompt=fallback,
                )

                supabase.table("card_slides").update({"image_url": image_url}).eq(
                    "id", slide["id"]
                ).eq("user_id", user_id).execute()

                return None  # success

            except Exception as err:
                msg = str(err)
                logger.error(f"[image-loop] 이미지 생성 실패 (slide {slide['slide_index']}): {msg}")
                return msg

            finally:
                async with completed_lock:
                    completed_count += 1
                    if on_progress:
                        await on_progress(completed_count, total)

    tasks = [_generate_single(slide) for slide in slides_needing_images]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    succeeded = 0
    errors: List[str] = []

    for i, result in enumerate(results):
        if isinstance(result, BaseException):
            msg = str(result)
            errors.append(msg)
            logger.error(f"[image-loop] 이미지 생성 예외 (slide {slides_needing_images[i]['slide_index']}): {msg}")
        elif result is None:
            succeeded += 1
        else:
            errors.append(result)

    return {"succeeded": succeeded, "failed": len(errors), "errors": errors}

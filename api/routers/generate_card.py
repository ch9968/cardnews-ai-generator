# ─── Router: POST /generate-card ─────────────────────────────
# Orchestrates the full card-news generation flow:
#   1. Validate card ownership and status
#   2. Fetch API keys
#   3. Run AI pipeline (Steps 0-3)
#   4. Save slides + record API usage
#   5. Generate images (if Google API key available)
# Ported from: web/app/api/generate-card/route.ts

import asyncio
import logging
import os
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client

from dependencies import AuthResult, verify_auth
from utils.prompt_logger import set_card_number
from services.pipeline_service import generate_slides
from services.image_service import generate_images_for_slides
from services.gemini_service import GEMINI_FLASH_MODEL, run_gemini_pipeline_step
from services.news_service import crawl_news_sources, fetch_news_sources_for_user
from services.prompts import (
    build_topic_selector_system_prompt,
    build_topic_selector_user_prompt,
    parse_selected_topics,
)
from utils.errors import classify_anthropic_error
from utils.supabase_helpers import (
    fetch_api_key,
    fetch_template_config,
    save_slides_from_result,
    record_api_usage,
)

logger = logging.getLogger(__name__)

router = APIRouter()


# ─── Request / Response Models ───────────────────────────────

class GenerateCardRequest(BaseModel):
    card_id: str
    user_id: Optional[str] = None  # used by API key auth; ignored when JWT auth
    auto_topic: bool = False  # when True, auto-select topic via news crawling before generation


# ─── Supabase Client Helper ──────────────────────────────────

def _get_supabase() -> Client:
    url = os.environ["SUPABASE_URL"]
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return create_client(url, key)


# ─── Queue Helper ────────────────────────────────────────────

async def _start_next_queued_card(supabase: Client, user_id: str) -> None:
    """Check for queued cards and start the next one automatically."""
    try:
        queued_result = (
            supabase.table("card_news")
            .select("id")
            .eq("user_id", user_id)
            .eq("status", "queued")
            .order("created_at", desc=False)
            .limit(1)
            .execute()
        )
        queued_cards = queued_result.data or []
        if not queued_cards:
            return

        next_card_id = queued_cards[0]["id"]
        # Update status to generating so the pipeline picks it up
        supabase.table("card_news").update({"status": "generating"}).eq(
            "id", next_card_id
        ).execute()

        async def _run_next() -> None:
            try:
                body = GenerateCardRequest(card_id=next_card_id, user_id=user_id)
                auth = AuthResult(user_id=user_id, auth_method="api_key")
                await generate_card(body, auth)
            except Exception as e:
                logger.error(f"[generate-card] 다음 대기 카드 생성 실패: {e}")

        asyncio.create_task(_run_next())
    except Exception as e:
        logger.error(f"[generate-card] 대기 카드 확인 실패: {e}")


# ─── Endpoint ────────────────────────────────────────────────

@router.post("/generate-card")
async def generate_card(
    body: GenerateCardRequest,
    auth: AuthResult = Depends(verify_auth),
):
    """
    Trigger the full card-news AI generation pipeline for a given card.

    Auth: Accepts either Supabase JWT (Authorization: Bearer ...) or
    API key (X-API-Key header). JWT auth extracts user_id from the token;
    API key auth uses body.user_id.
    """
    supabase = _get_supabase()
    user_id = auth.user_id if auth.auth_method == "jwt" else body.user_id
    card_id = body.card_id

    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized: user_id required")

    # ── Verify card ownership and status ──
    card_result = (
        supabase.table("card_news")
        .select("id, topic, slide_count, status, content_category")
        .eq("id", card_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    cards = card_result.data or []
    card = cards[0] if cards else None

    if not card or card.get("status") != "generating":
        raise HTTPException(
            status_code=404, detail="Card not found or not in generating state"
        )

    topic: str = card.get("topic") or ""
    slide_count: int = card.get("slide_count") or 5

    # ── Progress update helper ──
    async def set_progress(progress: int) -> None:
        supabase.table("card_news").update({"generation_progress": progress}).eq(
            "id", card_id
        ).eq("user_id", user_id).execute()

    try:
        # ── Fetch API keys ──
        google_api_key = await fetch_api_key(supabase, user_id, "google")

        # ── Auto-topic selection (when topic is empty and auto_topic=True) ──
        if body.auto_topic and not topic:
            await set_progress(2)
            template_config_for_topics = await fetch_template_config(supabase, user_id)
            try:
                if google_api_key:
                    target_audience = template_config_for_topics.get("target_audience")
                    target_mindset = template_config_for_topics.get("target_mindset")
                    template_id = template_config_for_topics.get("template_id")
                    content_domain = template_config_for_topics.get("content_domain")

                    user_sources = await fetch_news_sources_for_user(
                        user_id, supabase, template_id=template_id, content_domain=content_domain
                    )
                    crawl_result = await crawl_news_sources(user_sources)
                    logger.info(
                        f"[generate-card:auto-topic] 크롤링 완료: "
                        f"{crawl_result.sources_succeeded}/{crawl_result.sources_attempted}개 소스, "
                        f"헤드라인 {len(crawl_result.headlines)}개"
                    )

                    if crawl_result.headlines:
                        user_prompt = build_topic_selector_user_prompt(
                            crawl_result.headlines, 1, content_domain=content_domain
                        )
                        system_prompt_kwargs = {}
                        if target_audience:
                            system_prompt_kwargs["target_audience"] = target_audience
                        if target_mindset:
                            system_prompt_kwargs["target_mindset"] = target_mindset
                        if content_domain:
                            system_prompt_kwargs["content_domain"] = content_domain
                        step_result = await run_gemini_pipeline_step(
                            api_key=google_api_key,
                            system_prompt=build_topic_selector_system_prompt(**system_prompt_kwargs),
                            user_prompt=user_prompt,
                            step_name="주제큐레이터(Flash)",
                            parser=parse_selected_topics,
                            options={"model": GEMINI_FLASH_MODEL},
                        )
                        selected = step_result["result"][:1]
                        if selected:
                            topic = selected[0]["topic"]
                            source_urls = selected[0].get("source_urls", [])
                            content_category = selected[0].get("content_category", "")
                            update_data = {
                                "topic": topic,
                                "title": topic[:60],
                                "source_urls": source_urls,
                            }
                            if content_category:
                                update_data["content_category"] = content_category
                            supabase.table("card_news").update(update_data).eq("id", card_id).execute()
                            logger.info(f"[generate-card:auto-topic] 주제 선정 완료: {topic} (category={content_category})")
            except Exception as topic_err:
                logger.warning(f"[generate-card:auto-topic] 주제 선정 실패, 폴백 사용: {topic_err}")

            if not topic:
                # Fallback topic
                brand_name = template_config_for_topics.get("brand_name", "")
                brand_keywords = template_config_for_topics.get("brand_keywords", [])
                if brand_keywords:
                    topic = f"{brand_name + ' 관점에서 본 ' if brand_name else ''}{brand_keywords[0]} 최신 트렌드와 인사이트"
                else:
                    topic = "오늘의 주요 비즈니스 트렌드와 인사이트"
                supabase.table("card_news").update({
                    "topic": topic,
                    "title": topic[:60],
                }).eq("id", card_id).execute()
                logger.info(f"[generate-card:auto-topic] 폴백 주제 사용: {topic}")

        if not google_api_key:
            supabase.table("card_news").update(
                {"status": "failed", "generation_progress": 0}
            ).eq("id", card_id).execute()
            raise HTTPException(status_code=400, detail="Google API 키가 없습니다")

        # Track card number for prompt logging
        import utils.prompt_logger as _pl
        _pl._card_counter = getattr(_pl, '_card_counter', 0) + 1
        set_card_number(_pl._card_counter)

        await set_progress(5)  # Research starting

        # ── Fetch template config (brand info, target audience, design) ──
        template_config = await fetch_template_config(supabase, user_id)
        target_audience = template_config.get("target_audience")
        target_mindset = template_config.get("target_mindset")
        content_domain = template_config.get("content_domain")
        template_slug = template_config.get("slug")

        # ── Fetch content_category from card (may have been set during auto-topic) ──
        card_refresh = (
            supabase.table("card_news")
            .select("content_category")
            .eq("id", card_id)
            .limit(1)
            .execute()
        )
        card_content_category = (card_refresh.data[0].get("content_category") or "") if card_refresh.data else ""

        # ── AI generation (Steps 0-3, All-Gemini) ──
        result = await generate_slides(
            google_api_key=google_api_key,
            topic=topic,
            slide_count=slide_count,
            on_progress=set_progress,
            target_audience=target_audience,
            target_mindset=target_mindset,
            content_domain=content_domain,
            template_slug=template_slug,
            content_category=card_content_category,
        )

        # ── Save slides ──
        await set_progress(80)

        try:
            await save_slides_from_result(supabase, card_id, user_id, result["slides"], template_config=template_config)
        except Exception as save_err:
            raw_msg = str(save_err)
            supabase.table("card_news").update(
                {
                    "status": "failed",
                    "generation_progress": 0,
                    "error_message": f"슬라이드 저장 실패 | raw: {raw_msg}"[:1000],
                }
            ).eq("id", card_id).execute()
            raise HTTPException(status_code=500, detail="슬라이드 저장 실패")

        # ── Update slide_count and title from cover slide heading ──
        slides = result["slides"]
        cover_slide = next(
            (s for s in slides if s.get("slide_type") == "cover"),
            slides[0] if slides else None,
        )
        cover_title = cover_slide.get("heading", "").strip() if cover_slide else ""
        update_payload: dict = {"slide_count": len(slides)}
        if cover_title:
            update_payload["title"] = cover_title[:200]
        supabase.table("card_news").update(update_payload).eq("id", card_id).execute()

        # ── Record API usage ──
        await record_api_usage(supabase, user_id, card_id, result["usage"])

        # ── Image generation as background task ──
        # Image generation takes ~30s per slide. Running it in the foreground
        # causes the HTTP request to exceed timeout limits.
        # Instead, return success immediately and run image gen in background.
        if google_api_key:
            async def _run_image_gen_background() -> None:
                try:
                    await set_progress(85)

                    async def on_image_progress(done: int, total: int) -> None:
                        img_progress = 85 + int((done / total) * 13)
                        await set_progress(img_progress)

                    _design = template_config.get("design_config") or {}
                    await generate_images_for_slides(
                        card_news_id=card_id,
                        user_id=user_id,
                        google_api_key=google_api_key,
                        supabase=supabase,
                        on_progress=on_image_progress,
                        template_slug=template_slug,
                        accent_color=_design.get("accent_color"),
                    )

                    supabase.table("card_news").update(
                        {"status": "pending", "generation_progress": 100}
                    ).eq("id", card_id).eq("user_id", user_id).execute()
                except Exception as bg_err:
                    logger.error(f"[generate-card] 백그라운드 이미지 생성 오류: {bg_err}", exc_info=True)
                    # Still mark as pending — slides exist, images just failed
                    supabase.table("card_news").update(
                        {"status": "pending", "generation_progress": 100}
                    ).eq("id", card_id).eq("user_id", user_id).execute()
                finally:
                    # Start next queued card after this one finishes (including images)
                    await _start_next_queued_card(supabase, user_id)

            asyncio.create_task(_run_image_gen_background())
        else:
            # No image generation — mark as complete immediately
            supabase.table("card_news").update(
                {"status": "pending", "generation_progress": 100}
            ).eq("id", card_id).eq("user_id", user_id).execute()
            # Start next queued card
            await _start_next_queued_card(supabase, user_id)

        return {"success": True, "cardId": card_id}

    except HTTPException:
        # Start next queued card even if this one failed
        await _start_next_queued_card(supabase, user_id)
        raise
    except Exception as err:
        logger.error(f"[generate-card] 생성 중 오류: {err}", exc_info=True)

        classified = classify_anthropic_error(err)
        supabase.table("card_news").update(
            {
                "status": "failed",
                "generation_progress": 0,
                "error_message": f"{classified.user_message} | raw: {classified.raw_error}"[:1000],
            }
        ).eq("id", card_id).eq("user_id", user_id).execute()

        # Start next queued card even if this one failed
        await _start_next_queued_card(supabase, user_id)

        raise HTTPException(status_code=500, detail=classified.user_message)

# ─── Router: POST /auto-topics ────────────────────────────────
# Crawls recent AI news headlines and uses Gemini Flash to select
# card-news topics. Falls back to brand-keyword seeds if crawling fails.

import logging
import os
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client

from dependencies import verify_api_key
from services.gemini_service import GEMINI_FLASH_MODEL, run_gemini_pipeline_step
from services.news_service import crawl_news_sources, fetch_news_sources_for_user
from services.prompts import (
    build_topic_selector_system_prompt,
    build_topic_selector_user_prompt,
    parse_selected_topics,
)
from utils.prompt_logger import set_card_number
from utils.supabase_helpers import fetch_api_key, fetch_template_config

logger = logging.getLogger(__name__)

router = APIRouter(dependencies=[Depends(verify_api_key)])


# ─── Request Model ────────────────────────────────────────────

class AutoTopicsRequest(BaseModel):
    user_id: str
    count: int = 2


# ─── Supabase Client Helper ──────────────────────────────────

def _get_supabase() -> Client:
    url = os.environ["SUPABASE_URL"]
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return create_client(url, key)


# ─── Seed Topic Fallback ─────────────────────────────────────

def _generate_seed_topics(brand_info: Optional[dict], count: int) -> List[str]:
    keywords = (brand_info or {}).get("keywords") or []
    brand_name = (brand_info or {}).get("name") or ""

    if not keywords and not brand_name:
        fallbacks = [
            "오늘의 주요 비즈니스 트렌드와 인사이트",
            "최신 산업 동향과 핵심 분석",
        ]
        return fallbacks[:count]

    topics: List[str] = []
    angles = [
        lambda kw, bn: f"{bn + ' 관점에서 본 ' if bn else ''}{kw} 최신 트렌드와 인사이트",
        lambda kw, bn: f"{kw}에 대해 알아야 할 핵심 포인트{' - ' + bn if bn else ''}",
    ]
    for i in range(count):
        kw = keywords[i % len(keywords)] if keywords else brand_name
        topics.append(angles[i % len(angles)](kw, brand_name))
    return topics


# ─── Endpoint ─────────────────────────────────────────────────

@router.post("/auto-topics")
async def auto_topics(body: AutoTopicsRequest):
    """
    Crawl AI news headlines and select card-news topics using Gemini Flash.
    Falls back to brand-keyword seed topics if crawling or AI selection fails.
    """
    supabase = _get_supabase()
    count = max(1, body.count)

    google_api_key = await fetch_api_key(supabase, body.user_id, "google")

    topics: List[str] = []
    topic_source_urls: dict = {}
    topic_categories: dict = {}

    # ── Fetch template config (brand info, target audience) ──
    template_config = await fetch_template_config(supabase, body.user_id)
    target_audience = template_config.get("target_audience")
    target_mindset = template_config.get("target_mindset")
    template_id = template_config.get("template_id")
    content_domain = template_config.get("content_domain")

    # Track for prompt logging
    set_card_number(0)  # auto-topics is pre-card step

    if google_api_key:
        try:
            # Use DB-backed news sources for this user (3-level fallback with template)
            user_sources = await fetch_news_sources_for_user(body.user_id, supabase, template_id=template_id, content_domain=content_domain)
            crawl_result = await crawl_news_sources(user_sources)
            logger.info(
                f"[auto-topics] 크롤링 완료: "
                f"{crawl_result.sources_succeeded}/{crawl_result.sources_attempted}개 소스, "
                f"헤드라인 {len(crawl_result.headlines)}개"
            )

            if crawl_result.headlines:
                user_prompt = build_topic_selector_user_prompt(crawl_result.headlines, count, content_domain=content_domain)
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
                selected = step_result["result"][:count]
                topics = [t["topic"] for t in selected]
                topic_source_urls = {
                    t["topic"]: t.get("source_urls", []) for t in selected
                }
                topic_categories = {
                    t["topic"]: t.get("content_category", "") for t in selected
                }
                logger.info(f"[auto-topics] AI 주제 선정 완료: {topics}")

        except Exception as err:
            logger.warning(f"[auto-topics] 뉴스 크롤링/주제 선정 실패, 폴백 사용: {err}")

    if len(topics) < count:
        brand_info = {
            "name": template_config.get("brand_name", ""),
            "keywords": template_config.get("brand_keywords", []),
        }
        seed_topics = _generate_seed_topics(brand_info, count - len(topics))
        topics.extend(seed_topics)
        if not topic_source_urls:
            topic_source_urls = {}
        logger.info(f"[auto-topics] {'폴백' if len(seed_topics) == count else '보충'} 주제 사용: {seed_topics}")

    return {
        "topics": topics,
        "topic_source_urls": topic_source_urls,
        "topic_categories": topic_categories,
    }

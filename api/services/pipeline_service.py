# ─── Pipeline Orchestrator ───────────────────────────────────
# Main entry point for card-news slide generation.
# Model routing (fixed — All-Gemini):
#   Step 0 (Research):   Gemini 3.1 Pro + Google Search
#   Step 1 (Editor):     Gemini Flash
#   Step 2 (Researcher): Gemini 3.1 Pro + Google Search
#   Step 3 (Writer):     Gemini 3.1 Pro
# Ported from: web/lib/ai/pipeline.ts

import logging
from typing import Any, Callable, Dict, List, Optional

from services.gemini_service import (
    GEMINI_FLASH_MODEL,
    GEMINI_PRO_MODEL,
    run_gemini_pipeline_step,
    run_gemini_topic_research,
)
from services.prompts import (
    build_topic_research_system_prompt,
    build_editor_system_prompt,
    build_editor_user_prompt,
    build_researcher_system_prompt,
    build_researcher_user_prompt,
    build_writer_system_prompt,
    build_writer_user_prompt,
    parse_editor_outline,
    parse_research_result,
    parse_writer_output,
    to_slides,
)
from utils.retry import delay

logger = logging.getLogger(__name__)

# ─── Constants ───────────────────────────────────────────────
PIPELINE_STEP_DELAY_MS = 500


# ─── Pipeline: 4-Step Orchestrator (All-Gemini) ──────────────

async def _generate_slides_pipeline(
    google_api_key: str,
    topic: str,
    slide_count: int,
    on_progress: Optional[Callable] = None,
    target_audience: Optional[str] = None,
    target_mindset: Optional[str] = None,
    content_domain: Optional[str] = None,
    template_slug: Optional[str] = None,
    content_category: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Full 4-step pipeline (All-Gemini):
      Step 0: Topic research (Gemini Pro + Google Search)
      Step 1: Editor/planner (Gemini Flash)
      Step 2: Researcher (Gemini Pro + Google Search)
      Step 3: Writer (Gemini Pro)
    """
    from services.prompts import _DEFAULT_TARGET_AUDIENCE, _DEFAULT_TARGET_MINDSET
    eff_audience = target_audience if target_audience else _DEFAULT_TARGET_AUDIENCE
    eff_mindset = target_mindset if target_mindset else _DEFAULT_TARGET_MINDSET
    eff_domain = content_domain

    usage_steps: List[Dict[str, Any]] = []

    # ── Step 0: Topic Web Research (Gemini Pro + Google Search) ──
    topic_research_summary: Optional[str] = None

    try:
        topic_research = await run_gemini_topic_research(
            google_api_key, topic, build_topic_research_system_prompt(eff_audience, eff_mindset)
        )
        topic_research_summary = topic_research["summary"]
        usage_steps.append(topic_research["usage"])
        logger.info("[파이프라인] Step 0 완료: 주제 리서치 (Gemini Pro + Google Search)")
    except Exception as err:
        logger.warning(
            f"[파이프라인] 주제 리서치 실패, 학습 데이터 기반으로 진행: {str(err)}"
        )

    if on_progress:
        await on_progress(20)

    # ── Step 1: Editor — Gemini Flash ───────────────────────
    editor_result = await run_gemini_pipeline_step(
        api_key=google_api_key,
        system_prompt=build_editor_system_prompt(eff_audience, eff_mindset, content_domain=eff_domain, template_slug=template_slug),
        user_prompt=build_editor_user_prompt(topic, slide_count, topic_research_summary, template_slug=template_slug),
        step_name="편집장(Flash)",
        parser=parse_editor_outline,
        options={"model": GEMINI_FLASH_MODEL},
    )
    outline = editor_result["result"]
    usage_steps.append(editor_result["usage"])
    logger.info("[파이프라인] Step 1 완료: 편집장 (Gemini Flash)")

    if on_progress:
        await on_progress(40)

    # ── Step 2: Researcher — Gemini Pro + Google Search ─────
    await delay(PIPELINE_STEP_DELAY_MS)

    researcher_result = await run_gemini_pipeline_step(
        api_key=google_api_key,
        system_prompt=build_researcher_system_prompt(),
        user_prompt=build_researcher_user_prompt(topic, outline, topic_research_summary),
        step_name="리서처(Gemini+Search)",
        parser=parse_research_result,
        options={"use_google_search": True},
    )
    research = researcher_result["result"]
    usage_steps.append(researcher_result["usage"])
    logger.info("[파이프라인] Step 2 완료: 리서처 (Gemini Pro + Google Search)")

    if on_progress:
        await on_progress(60)

    # ── Step 3: Writer — Gemini Pro ─────────────────────────
    await delay(PIPELINE_STEP_DELAY_MS)

    writer_result = await run_gemini_pipeline_step(
        api_key=google_api_key,
        system_prompt=build_writer_system_prompt(eff_audience, eff_mindset, content_domain=eff_domain, template_slug=template_slug, content_category=content_category),
        user_prompt=build_writer_user_prompt(topic, outline, research, eff_audience),
        step_name="작가(Pro)",
        parser=parse_writer_output,
        options={"model": GEMINI_PRO_MODEL},
    )
    writer_output = writer_result["result"]
    usage_steps.append(writer_result["usage"])
    logger.info("[파이프라인] Step 3 완료: 작가 (Gemini Pro)")

    if on_progress:
        await on_progress(75)

    # Assemble final result
    slides = to_slides(writer_output["slides"], template_slug=template_slug)

    total_input_tokens = sum(u["input_tokens"] for u in usage_steps)
    total_output_tokens = sum(u["output_tokens"] for u in usage_steps)
    total_cost_usd = sum(u["cost_usd"] for u in usage_steps)

    model_label = "pipeline:gemini-pro-research+gemini-flash-editor+gemini-pro-researcher+gemini-pro-writer"

    return {
        "slides": slides,
        "usage": {
            "input_tokens": total_input_tokens,
            "output_tokens": total_output_tokens,
            "cost_usd": total_cost_usd,
            "model": model_label,
        },
    }


# ─── Public API ──────────────────────────────────────────────

async def generate_slides(
    google_api_key: str,
    topic: str,
    slide_count: int,
    on_progress: Optional[Callable] = None,
    target_audience: Optional[str] = None,
    target_mindset: Optional[str] = None,
    content_domain: Optional[str] = None,
    template_slug: Optional[str] = None,
    content_category: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate card-news slides for a given topic.
    Uses the All-Gemini 4-step pipeline.
    """
    return await _generate_slides_pipeline(
        google_api_key,
        topic,
        slide_count,
        on_progress,
        target_audience=target_audience,
        target_mindset=target_mindset,
        content_domain=content_domain,
        template_slug=template_slug,
        content_category=content_category,
    )

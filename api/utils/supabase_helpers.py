# ─── Supabase DB Helpers ────────────────────────────────────
# Reusable database operations extracted from route handlers.
# AI logic must NOT live here — only DB queries and inserts.
# Ported from: web/lib/supabase/helpers.ts

import os
import random
from typing import Any, Dict, List, Optional

from supabase import Client

from services.news_service import DEFAULT_CONTENT_DOMAIN

# ─── Default Design Config ─────────────────────────────────
# Fallback when no template is configured for the user.

DEFAULT_DESIGN_CONFIG = {
    "accent_color": "#3182F6",
    "category_tag_color": "#FF2D78",
    "gradient_presets": [
        {"name": "블루", "from": "#3182F6", "to": "#6366F1", "angle": 135},
        {"name": "그린", "from": "#00C471", "to": "#06B6D4", "angle": 135},
        {"name": "퍼플", "from": "#6366F1", "to": "#EC4899", "angle": 135},
        {"name": "웜", "from": "#FF9F00", "to": "#F04452", "angle": 135},
        {"name": "다크블루", "from": "#3182F6", "to": "#06B6D4", "angle": 135},
        {"name": "핑크", "from": "#EC4899", "to": "#FF9F00", "angle": 135},
    ],
    "cover": {"text_color": "#FFFFFF", "font_size_heading": 32},
    "content": {"text_color": "#1A1A1A", "font_size_heading": 24, "font_size_body": 16},
    "font_family": "Pretendard",
    "logo_url": None,
}


# ─── Company Brand (single-client, startup-focused) ─────────
# No brand-settings UI — this deployment serves one client.
# To change the brand identity (target audience, keywords, tone),
# edit these values here. Used as the config for every generation.

COMPANY_BRAND = {
    "slug": "default",
    "brand_name": "",
    "brand_description": "",
    "brand_keywords": ["정부지원사업", "창업", "투자유치", "해외 스타트업"],
    "target_audience": "예비창업자 및 3년 차 이하 초기 스타트업 대표",
    "target_mindset": "시간이 없어 핵심만 빠르게 알고 싶고, 당장 신청·실행 가능한 실질적 정보를 원함",
    "content_domain": DEFAULT_CONTENT_DOMAIN,
    "design_config": DEFAULT_DESIGN_CONFIG,
}


# ─── fetchApiKey ────────────────────────────────────────────
# Query api_keys table by user_id + provider, fallback to env vars.

async def fetch_api_key(
    supabase: Client,
    user_id: str,
    provider: str,  # "google"
) -> Optional[str]:
    """Fetch API key from DB for user. Falls back to env var if not in DB."""
    result = (
        supabase.table("api_keys")
        .select("encrypted_key")
        .eq("user_id", user_id)
        .eq("provider", provider)
        .limit(1)
        .execute()
    )

    rows = result.data or []
    if rows and rows[0].get("encrypted_key"):
        return rows[0]["encrypted_key"]

    # Fallback to server env var
    env_var_map = {"google": "GOOGLE_API_KEY"}
    env_key = env_var_map.get(provider)
    if env_key:
        return os.environ.get(env_key)

    return None


# ─── saveSlidesFromResult ───────────────────────────────────
# Insert generated slides into card_slides table with gradient presets.

async def save_slides_from_result(
    supabase: Client,
    card_id: str,
    user_id: str,
    slides: List[Dict[str, Any]],
    template_config: Optional[Dict[str, Any]] = None,
) -> None:
    """
    Insert generated slides into the card_slides table.
    Picks a random gradient preset for all slides in this card.
    Uses template design_config if provided, otherwise falls back to defaults.
    """
    design = (template_config or {}).get("design_config", DEFAULT_DESIGN_CONFIG)
    gradient_presets = design.get("gradient_presets", DEFAULT_DESIGN_CONFIG["gradient_presets"])

    preset_index = random.randint(0, len(gradient_presets) - 1)
    preset = gradient_presets[preset_index]

    cover_config = design.get("cover", DEFAULT_DESIGN_CONFIG["cover"])
    content_config = design.get("content", DEFAULT_DESIGN_CONFIG["content"])

    rows = [
        {
            "card_news_id": card_id,
            "user_id": user_id,
            "slide_index": i,
            "heading": s.get("heading", ""),
            "body": s.get("body") or None,
            "slide_type": s.get("slide_type", "content"),
            "category_tag": s.get("category_tag") or None,
            "image_url": None,
            "image_prompt": s.get("image_prompt") or None,
            "gradient_from": preset["from"],
            "gradient_to": preset["to"],
            "gradient_angle": preset["angle"],
            "text_color": cover_config["text_color"] if s.get("slide_type") in ("cover", "last") else content_config["text_color"],
            "font_size_heading": cover_config["font_size_heading"] if s.get("slide_type") in ("cover", "last") else content_config["font_size_heading"],
            "font_size_body": content_config.get("font_size_body", 16),
        }
        for i, s in enumerate(slides)
    ]

    try:
        result = supabase.table("card_slides").insert(rows).execute()
        # supabase-py raises an exception automatically on error,
        # but check for explicit error in result as well.
        if hasattr(result, "error") and result.error:
            raise RuntimeError(f"슬라이드 저장 실패: {result.error.message}")
    except Exception as first_err:
        err_text = str(first_err)
        # Backward compatibility: older DB constraint only allows cover/content.
        # Retry once by coercing `last` -> `content` so generation can proceed.
        if "card_slides_slide_type_check" in err_text and any(
            r.get("slide_type") == "last" for r in rows
        ):
            fallback_rows = [
                {
                    **r,
                    "slide_type": "content" if r.get("slide_type") == "last" else r.get("slide_type"),
                }
                for r in rows
            ]
            fallback_result = supabase.table("card_slides").insert(fallback_rows).execute()
            if hasattr(fallback_result, "error") and fallback_result.error:
                raise RuntimeError(f"슬라이드 저장 실패: {fallback_result.error.message}")
            return
        raise


# ─── fetchTemplateConfig ────────────────────────────────────
# Fetch template config for user via settings.template_id.

async def fetch_template_config(
    supabase: Client,
    user_id: str,
) -> Dict[str, Any]:
    """Fetch template config for user. Returns template row + parsed design_config."""
    # 1. Get template_id from settings
    settings_result = (
        supabase.table("settings")
        .select("template_id")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    settings_rows = settings_result.data or []
    template_id = (settings_rows[0].get("template_id") if settings_rows else None)

    if not template_id:
        return {**COMPANY_BRAND}

    # 2. Fetch template row
    template_result = (
        supabase.table("templates")
        .select("*")
        .eq("id", template_id)
        .limit(1)
        .execute()
    )
    template_rows = template_result.data or []
    if not template_rows:
        return {**COMPANY_BRAND}

    row = template_rows[0]
    design_config = row.get("design_config") or DEFAULT_DESIGN_CONFIG

    return {
        "slug": row.get("slug", "default"),
        "template_id": template_id,
        "brand_name": row.get("brand_name") or "",
        "brand_description": row.get("brand_description") or "",
        "brand_keywords": row.get("brand_keywords") or [],
        "target_audience": row.get("target_audience") or "일반 독자",
        "target_mindset": row.get("target_mindset") or "",
        "content_domain": row.get("content_domain") or DEFAULT_CONTENT_DOMAIN,
        "design_config": design_config,
    }


# ─── fetchBrandInfo ─────────────────────────────────────────
# Query brand info from templates via settings.template_id.

async def fetch_brand_info(
    supabase: Client,
    user_id: str,
) -> Optional[Dict[str, Any]]:
    """Fetch brand info from template for the given user."""
    template = await fetch_template_config(supabase, user_id)
    return {
        "name": template["brand_name"],
        "description": template["brand_description"],
        "keywords": template["brand_keywords"],
    }


# ─── fetchSettings ──────────────────────────────────────────
# Query settings table for template_id by user_id.

async def fetch_settings(
    supabase: Client,
    user_id: str,
) -> Optional[Dict[str, Any]]:
    """Fetch settings row from settings table for the given user."""
    result = (
        supabase.table("settings")
        .select("template_id")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    rows = result.data or []
    if not rows:
        return None

    return rows[0]


# ─── recordApiUsage ─────────────────────────────────────────
# Insert a row into api_usage table.

async def record_api_usage(
    supabase: Client,
    user_id: str,
    card_news_id: str,
    usage: Dict[str, Any],
) -> None:
    """Record API token usage and cost in the api_usage table."""
    supabase.table("api_usage").insert(
        {
            "user_id": user_id,
            "provider": "google",
            "model": usage.get("model", ""),
            "input_tokens": usage.get("input_tokens", 0),
            "output_tokens": usage.get("output_tokens", 0),
            "cost_usd": usage.get("cost_usd", 0.0),
            "card_news_id": card_news_id,
        }
    ).execute()

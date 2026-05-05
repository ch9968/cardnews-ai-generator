# ─── Router: POST /generate-images ───────────────────────────
# Regenerates missing images for all slides of a given card.
# Runs image generation as a background task to avoid HTTP timeouts.
# Ported from: web/app/api/generate-images/route.ts

import asyncio
import logging
import os
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client

from dependencies import AuthResult, verify_auth
from services.image_service import generate_images_for_slides
from utils.supabase_helpers import fetch_api_key, fetch_template_config

logger = logging.getLogger(__name__)

router = APIRouter()


# ─── Request Model ───────────────────────────────────────────

class GenerateImagesRequest(BaseModel):
    card_news_id: str
    user_id: Optional[str] = None  # used by API key auth; ignored when JWT auth


# ─── Supabase Client Helper ──────────────────────────────────

def _get_supabase() -> Client:
    url = os.environ["SUPABASE_URL"]
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return create_client(url, key)


# ─── Endpoint ────────────────────────────────────────────────

@router.post("/generate-images")
async def generate_images(
    body: GenerateImagesRequest,
    auth: AuthResult = Depends(verify_auth),
):
    """
    Regenerate missing images for all slides of a given card.
    Returns immediately and processes images in the background.
    """
    supabase = _get_supabase()
    user_id = auth.user_id if auth.auth_method == "jwt" else body.user_id
    card_news_id = body.card_news_id

    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized: user_id required")

    # ── Fetch Google API key ──
    google_api_key = await fetch_api_key(supabase, user_id, "google")

    if not google_api_key:
        raise HTTPException(
            status_code=500, detail="Google API 키가 설정되지 않았습니다"
        )

    # ── Verify card ownership (check slides exist) ──
    slides_result = (
        supabase.table("card_slides")
        .select("id")
        .eq("card_news_id", card_news_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not slides_result.data:
        raise HTTPException(status_code=404, detail="Slides not found")

    # ── Fetch template config for icon-style cover images ──
    tmpl_cfg = await fetch_template_config(supabase, user_id)
    tmpl_slug = tmpl_cfg.get("slug")
    tmpl_accent = (tmpl_cfg.get("design_config") or {}).get("accent_color")

    # ── Launch background task ──
    async def _run_image_gen() -> None:
        try:
            result = await generate_images_for_slides(
                card_news_id=card_news_id,
                user_id=user_id,
                google_api_key=google_api_key,
                supabase=supabase,
                template_slug=tmpl_slug,
                accent_color=tmpl_accent,
            )
            if result["failed"] > 0:
                unique_errors = list(dict.fromkeys(result["errors"]))
                logger.error(
                    f"[generate-images] {result['succeeded']}장 성공, "
                    f"{result['failed']}장 실패: {unique_errors}"
                )
            else:
                logger.info(
                    f"[generate-images] {result['succeeded']}장 이미지 생성 완료"
                )

            # 이미지 재생성 요청은 최종 상태를 정리해 주지 않으면
            # 카드가 generating 상태에 머물 수 있어 pending(검토 대기)로 마감한다.
            supabase.table("card_news").update(
                {"status": "pending", "generation_progress": 100}
            ).eq("id", card_news_id).eq("user_id", user_id).execute()
        except Exception as err:
            logger.error(f"[generate-images] 백그라운드 이미지 생성 오류: {err}", exc_info=True)
            # 치명적 오류가 있어도 카드 자체는 조회 가능해야 하므로 상태는 pending으로 전환.
            supabase.table("card_news").update(
                {"status": "pending", "generation_progress": 100}
            ).eq("id", card_news_id).eq("user_id", user_id).execute()

    asyncio.create_task(_run_image_gen())

    return {"message": "Image generation started", "status": "processing"}

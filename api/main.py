# ─── FastAPI Application Entry Point ─────────────────────────
# cardnews Python backend — ported from Next.js API Routes.
#
# Routes:
#   GET  /health            — health check
#   POST /generate-card     — full AI pipeline (Steps 0-3) + image generation
#   POST /generate-images   — image-only regeneration for existing slides
#   POST /auto-topics       — crawl news + AI topic selection

import os

from dotenv import load_dotenv

# Load .env before importing anything that reads env vars
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers.auto_topics import router as auto_topics_router
from routers.generate_card import router as generate_card_router
from routers.generate_images import router as generate_images_router

# ─── App Setup ───────────────────────────────────────────────

app = FastAPI(
    title="cardnews API",
    description="Python FastAPI backend for cardnews AI generation",
    version="1.0.0",
)

# ─── CORS Middleware ─────────────────────────────────────────
# Allow Vercel domain + localhost in development.
# Set ALLOWED_ORIGINS env var for production (comma-separated).

_raw_origins = os.environ.get("ALLOWED_ORIGINS", "*")
if _raw_origins == "*":
    allowed_origins = ["*"]
else:
    allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=(_raw_origins != "*"),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────

app.include_router(auto_topics_router)
app.include_router(generate_card_router)
app.include_router(generate_images_router)


# ─── Health Check ────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "service": "cardnews-api"}

# ─── News Crawler Service ────────────────────────────────────
# RSS/Atom feed crawler for AI and tech news.
# Ported from: web/lib/ai/news-crawler.ts + web/lib/ai/news-sources.ts
#
# Key difference: Python uses asyncio + httpx instead of fetch() + AbortController.

import asyncio
import html
import logging
import re
import time
from dataclasses import dataclass, field
from typing import Dict, List, Optional
from email.utils import parsedate_to_datetime

import httpx

logger = logging.getLogger(__name__)

# ─── News Sources ────────────────────────────────────────────
# Ported from: web/lib/ai/news-sources.ts

@dataclass
class NewsSource:
    name: str
    url: str
    category: str  # "general" | "ai-native" | "korean" | "community" | "research" | "gov_support" | "global_startup"
    language: str  # "en" | "ko"
    source_type: str = "rss"  # "rss" | "html_listing"


# Default content domain for this single-client deployment (startup-focused).
# IMPORTANT: this string is used both as the DOMAIN_NEWS_SOURCES key below and
# as the content_domain fallback in supabase_helpers.fetch_template_config —
# the two must stay identical or the Level-3 source fallback won't match.
DEFAULT_CONTENT_DOMAIN = "스타트업"

DOMAIN_NEWS_SOURCES: Dict[str, List[NewsSource]] = {
    "스타트업": [
        # ── 정부지원사업 공고 (gov_support) ──
        NewsSource(
            "정부지원사업(bizinfo)",
            "https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/list.do",
            "gov_support",
            "ko",
            "html_listing",
        ),
        # ── 해외 스타트업 (global_startup) ──
        NewsSource("TechCrunch Startups", "https://techcrunch.com/category/startups/feed/", "global_startup", "en"),
        NewsSource("EU-Startups", "https://www.eu-startups.com/feed/", "global_startup", "en"),
        # ── 국내 스타트업 미디어 (korean) ──
        NewsSource("Platum", "https://platum.kr/feed", "korean", "ko"),
        NewsSource("VentureSquare", "https://www.venturesquare.net/feed", "korean", "ko"),
    ],
    "AI/테크": [
        # ── 국제: 실시간 트렌드 & 툴 (카드뉴스 특화) ──
        NewsSource("The Rundown AI", "https://rss.beehiiv.com/feeds/2R3C6Bt5wj.xml", "ai-native", "en"),
        NewsSource("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", "general", "en"),
        NewsSource("The Decoder", "https://the-decoder.com/feed/", "ai-native", "en"),
        NewsSource("AI News", "https://www.artificialintelligence-news.com/feed/", "general", "en"),
        NewsSource("VentureBeat AI", "https://venturebeat.com/category/ai/feed/", "general", "en"),
        NewsSource("Product Hunt", "https://www.producthunt.com/feed", "general", "en"),

        # ── 국제: 기술적 깊이 & 인사이트 ──
        NewsSource(
            "Hacker News (AI)",
            "https://hnrss.org/newest?q=AI+OR+LLM+OR+GPT+OR+Claude+OR+Gemini&points=50",
            "community",
            "en",
        ),
        NewsSource("Simon Willison", "https://simonwillison.net/atom/everything/", "ai-native", "en"),
        NewsSource("MIT Technology Review", "https://www.technologyreview.com/feed/", "research", "en"),
        NewsSource("Google Research Blog", "https://research.google/blog/rss/", "research", "en"),

        # ── 한국: 큐레이션 & 전문 미디어 ──
        NewsSource("GeekNews", "https://news.hada.io/rss/news", "korean", "ko"),
        NewsSource("AI타임스", "https://www.aitimes.com/rss/allArticle.xml", "korean", "ko"),
        NewsSource("요즘IT", "https://yozm.wishket.com/magazine/feed/", "korean", "ko"),
    ],
    "요리/레시피": [
        NewsSource("만개의레시피", "https://www.10000recipe.com/rss/recipe.xml", "korean", "ko"),
        NewsSource("쿠킹트리", "https://www.cookingtree.com/feed", "general", "ko"),
        NewsSource("Serious Eats", "https://www.seriouseats.com/feed", "general", "en"),
        NewsSource("Food52", "https://food52.com/feed", "general", "en"),
        NewsSource("NYT Cooking", "https://cooking.nytimes.com/68861692-nyt-cooking/rss.xml", "general", "en"),
    ],
}

AI_NEWS_SOURCES = DOMAIN_NEWS_SOURCES["AI/테크"]


# ─── DB-backed News Sources ──────────────────────────────────

async def fetch_news_sources_for_user(
    user_id: str,
    supabase,
    template_id: Optional[str] = None,
    content_domain: Optional[str] = None,
) -> List[NewsSource]:
    """
    Fetch active news sources with 3-level fallback:
    1. User's custom sources (news_sources WHERE user_id AND template_id IS NULL)
    2. Template default sources (news_sources WHERE template_id)
    3. Hardcoded AI_NEWS_SOURCES
    """
    # Level 1: User custom sources (no template_id — pure user overrides)
    try:
        result = (
            supabase.table("news_sources")
            .select("name, url, category, language, source_type")
            .eq("user_id", user_id)
            .is_("template_id", "null")
            .eq("is_active", True)
            .execute()
        )
        rows = result.data or []
        if rows:
            return [
                NewsSource(
                    name=r["name"],
                    url=r["url"],
                    category=r.get("category") or "general",
                    language=r.get("language") or "ko",
                    source_type=r.get("source_type") or "rss",
                )
                for r in rows
            ]
    except Exception as err:
        logger.warning(f"[fetch_news_sources_for_user] Level 1 DB 조회 실패: {err}")

    # Level 2: Template default sources
    if template_id:
        try:
            result = (
                supabase.table("news_sources")
                .select("name, url, category, language, source_type")
                .eq("template_id", template_id)
                .eq("is_active", True)
                .execute()
            )
            rows = result.data or []
            if rows:
                return [
                    NewsSource(
                        name=r["name"],
                        url=r["url"],
                        category=r.get("category") or "general",
                        language=r.get("language") or "ko",
                        source_type=r.get("source_type") or "rss",
                    )
                    for r in rows
                ]
        except Exception as err:
            logger.warning(f"[fetch_news_sources_for_user] Level 2 DB 조회 실패: {err}")

    # Level 3: Hardcoded fallback (domain-aware)
    return DOMAIN_NEWS_SOURCES.get(content_domain or "", [])


# ─── Types ───────────────────────────────────────────────────

@dataclass
class CrawledHeadline:
    title: str
    summary: str
    url: str
    published_at: str
    source_name: str
    language: str  # "en" | "ko"
    category: str = ""  # news source category (e.g. "gov_support", "global_startup")


@dataclass
class CrawlResult:
    headlines: List[CrawledHeadline]
    sources_attempted: int
    sources_succeeded: int
    errors: List[str]


# ─── Config ──────────────────────────────────────────────────

FETCH_TIMEOUT_SECONDS = 8
MAX_CONCURRENT = 5
MAX_ITEMS_PER_SOURCE = 10
MAX_TOTAL_HEADLINES = 50
MAX_AGE_HOURS = 24
MAX_AGE_HOURS_GOV = 24 * 7  # 7 days for government announcements


# ─── XML Parsing Helpers ─────────────────────────────────────

def _extract_tag(block: str, tag: str) -> str:
    """Extract text content from an XML tag, with CDATA support."""
    # CDATA: <tag><![CDATA[content]]></tag>
    cdata_re = re.compile(
        rf"<{tag}[^>]*>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*</{tag}>",
        re.IGNORECASE,
    )
    cdata_match = cdata_re.search(block)
    if cdata_match:
        return cdata_match.group(1)

    # Regular: <tag>content</tag>
    re_ = re.compile(rf"<{tag}[^>]*>([\s\S]*?)</{tag}>", re.IGNORECASE)
    match = re_.search(block)
    return match.group(1) if match else ""


def _extract_atom_link(block: str) -> str:
    """Extract href from Atom <link> elements."""
    alt_match = re.search(
        r'<link[^>]*rel\s*=\s*["\']alternate["\'][^>]*href\s*=\s*["\']([^"\']+)["\']',
        block,
        re.IGNORECASE,
    )
    if alt_match:
        return alt_match.group(1)

    href_match = re.search(
        r'<link[^>]*href\s*=\s*["\']([^"\']+)["\'][^>]*/?>',
        block,
        re.IGNORECASE,
    )
    return href_match.group(1) if href_match else ""


def _decode_html_entities(text: str) -> str:
    """Decode HTML entities in text."""
    return html.unescape(text)


def _strip_html(text: str) -> str:
    """Remove all HTML tags from text."""
    return re.sub(r"<[^>]+>", "", text).strip()


def _truncate(text: str, max_len: int) -> str:
    if len(text) <= max_len:
        return text
    return text[:max_len] + "..."


# ─── RSS/Atom Parser ─────────────────────────────────────────

def _parse_rss_items(xml: str, source: NewsSource) -> List[CrawledHeadline]:
    items: List[CrawledHeadline] = []

    # RSS 2.0: <item>…</item>  |  Atom: <entry>…</entry>
    block_pattern = re.compile(
        r"<(?:item|entry)[\s>]([\s\S]*?)</(?:item|entry)>",
        re.IGNORECASE,
    )
    blocks = block_pattern.findall(xml)

    for block in blocks[:MAX_ITEMS_PER_SOURCE]:
        raw_title = _extract_tag(block, "title")
        if not raw_title.strip():
            continue

        title = _decode_html_entities(_strip_html(raw_title)).strip()
        link = _extract_tag(block, "link").strip() or _extract_atom_link(block)
        raw_desc = (
            _extract_tag(block, "description")
            or _extract_tag(block, "summary")
            or _extract_tag(block, "content")
        )
        summary = _truncate(_decode_html_entities(_strip_html(raw_desc)), 200)
        pub_date = (
            _extract_tag(block, "pubDate")
            or _extract_tag(block, "published")
            or _extract_tag(block, "updated")
            or _extract_tag(block, "dc:date")
        )

        items.append(
            CrawledHeadline(
                title=title,
                summary=summary,
                url=link,
                published_at=pub_date.strip(),
                source_name=source.name,
                language=source.language,
                category=source.category,
            )
        )

    return items


# ─── HTML Listing Scraper ────────────────────────────────────

# Per-site scraping configs
# td indices are 0-based
_HTML_SCRAPER_CONFIGS = {
    "bizinfo.go.kr": {
        "list_selector": "tbody tr",
        "title_selector": "td.txt_l a",
        "date_selector": "td:nth-child(7)",  # 등록일 (td[6], CSS nth-child is 1-based)
        "summary_selector": "td:nth-child(4)",  # 신청기간
        "summary_prefix": "신청기간: ",
        "base_url": "https://www.bizinfo.go.kr",
    },
}


async def _parse_html_listing(html_text: str, source: NewsSource) -> List[CrawledHeadline]:
    """Parse HTML listing pages for government support program announcements."""
    from bs4 import BeautifulSoup
    from datetime import datetime, timezone

    soup = BeautifulSoup(html_text, "html.parser")
    headlines: List[CrawledHeadline] = []

    # Find config for this source
    config = None
    for domain, cfg in _HTML_SCRAPER_CONFIGS.items():
        if domain in source.url:
            config = cfg
            break

    if not config:
        logger.warning(f"[html_scraper] No config for {source.url}, trying generic table parse")
        config = {
            "list_selector": "table tbody tr",
            "title_selector": "td a",
            "date_selector": "td:last-child",
            "base_url": "",
        }

    rows = soup.select(config["list_selector"])
    for row in rows[:MAX_ITEMS_PER_SOURCE]:
        # Title + Link
        title_el = row.select_one(config["title_selector"])
        if not title_el:
            continue
        title = title_el.get_text(strip=True)
        if not title:
            continue

        href = title_el.get("href", "")
        if href and not href.startswith("http"):
            href = config.get("base_url", "") + href

        # Date
        date_el = row.select_one(config["date_selector"])
        date_str = ""
        if date_el:
            raw_date = date_el.get_text(strip=True)
            # Try common Korean date formats: 2026-03-07, 2026.03.07
            for fmt in ["%Y-%m-%d", "%Y.%m.%d", "%Y/%m/%d"]:
                try:
                    dt = datetime.strptime(raw_date, fmt).replace(tzinfo=timezone.utc)
                    date_str = dt.isoformat()
                    break
                except ValueError:
                    continue

        # Summary
        summary = ""
        summary_sel = config.get("summary_selector")
        if summary_sel:
            desc_el = row.select_one(summary_sel)
            if desc_el:
                prefix = config.get("summary_prefix", "")
                summary = _truncate(prefix + desc_el.get_text(strip=True), 200)

        headlines.append(CrawledHeadline(
            title=title,
            summary=summary,
            url=href,
            published_at=date_str,
            source_name=source.name,
            language=source.language,
            category=source.category,
        ))

    return headlines


# ─── Date Filtering ──────────────────────────────────────────

def _parse_date(date_str: str) -> float:
    """Parse a date string to a Unix timestamp. Returns 0 on failure."""
    if not date_str:
        return 0
    try:
        dt = parsedate_to_datetime(date_str)
        return dt.timestamp()
    except Exception:
        pass
    # Try ISO 8601 format as fallback
    try:
        from datetime import datetime, timezone
        dt = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
        return dt.timestamp()
    except Exception:
        return 0


def _filter_by_age(headlines: List[CrawledHeadline], max_age_hours: int) -> List[CrawledHeadline]:
    cutoff = time.time() - max_age_hours * 3600
    result = []
    for h in headlines:
        ts = _parse_date(h.published_at)
        if ts == 0:
            continue  # Skip articles with unparseable dates
        if ts >= cutoff:
            result.append(h)
    return result


# ─── Deduplication ───────────────────────────────────────────

def _normalize_for_compare(title: str) -> str:
    return re.sub(r"[^a-z0-9가-힣]", "", title.lower())[:40]


def _deduplicate_by_title(headlines: List[CrawledHeadline]) -> List[CrawledHeadline]:
    seen: set = set()
    result = []
    for h in headlines:
        key = _normalize_for_compare(h.title)
        if key not in seen:
            seen.add(key)
            result.append(h)
    return result


# ─── Date Sorting ────────────────────────────────────────────

def _sort_by_date(headlines: List[CrawledHeadline]) -> List[CrawledHeadline]:
    return sorted(headlines, key=lambda h: _parse_date(h.published_at), reverse=True)


# ─── Main Crawler ─────────────────────────────────────────────

async def crawl_news_sources(
    sources: Optional[List[NewsSource]] = None,
) -> CrawlResult:
    """
    Crawl RSS/Atom feeds from news sources, deduplicate, and return recent headlines.
    Processes sources in parallel batches of MAX_CONCURRENT.
    """
    target_sources = sources or AI_NEWS_SOURCES
    errors: List[str] = []
    sources_succeeded = 0
    all_headlines: List[CrawledHeadline] = []

    headers = {
        "User-Agent": "CardNewsBot/1.0",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml",
    }

    async def _fetch_source(source: NewsSource) -> List[CrawledHeadline]:
        async with httpx.AsyncClient(timeout=FETCH_TIMEOUT_SECONDS) as client:
            if source.source_type == "html_listing":
                response = await client.get(source.url, headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Accept": "text/html",
                }, follow_redirects=True)
            else:
                response = await client.get(source.url, headers=headers, follow_redirects=True)
            response.raise_for_status()

            if source.source_type == "html_listing":
                return await _parse_html_listing(response.text, source)
            else:
                return _parse_rss_items(xml=response.text, source=source)

    # Process in batches of MAX_CONCURRENT
    for i in range(0, len(target_sources), MAX_CONCURRENT):
        batch = target_sources[i : i + MAX_CONCURRENT]
        results = await asyncio.gather(
            *[_fetch_source(source) for source in batch],
            return_exceptions=True,
        )

        for j, result in enumerate(results):
            source = batch[j]
            if isinstance(result, Exception):
                errors.append(f"{source.name}: {str(result)}")
            elif isinstance(result, list) and result:
                all_headlines.extend(result)
                sources_succeeded += 1

    # Separate by category for different age filtering
    gov_headlines = [h for h in all_headlines if h.category == "gov_support"]
    other_headlines = [h for h in all_headlines if h.category != "gov_support"]

    recent_gov = _filter_by_age(gov_headlines, MAX_AGE_HOURS_GOV)
    recent_other = _filter_by_age(other_headlines, MAX_AGE_HOURS)
    recent = recent_gov + recent_other

    sorted_headlines = _sort_by_date(recent)
    deduped = _deduplicate_by_title(sorted_headlines)

    return CrawlResult(
        headlines=deduped[:MAX_TOTAL_HEADLINES],
        sources_attempted=len(target_sources),
        sources_succeeded=sources_succeeded,
        errors=errors,
    )

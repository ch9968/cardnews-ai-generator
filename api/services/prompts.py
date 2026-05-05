# ─── AI Prompts ─────────────────────────────────────────────
# All prompts for the 4-step card-news generation pipeline.
# Ported from: web/lib/ai/prompts/ (all files)

# ─── Brand & Target Config ───────────────────────────────────
# Brand/target info is now fetched from the templates table via
# fetch_template_config() in supabase_helpers.py. Callers must
# pass these values as function arguments.

_DEFAULT_TARGET_AUDIENCE = "일반 독자"
_DEFAULT_TARGET_MINDSET = ""

# ─────────────────────────────────────────────────────────────

import json
import logging
import re
from typing import Any, Dict, List, Optional

from json_repair import repair_json

logger = logging.getLogger(__name__)

# ─── Template-Specific Slide Structures ──────────────────────
# Each template defines its own slide types, required fields, and output format.
# Used by editor and writer prompts to generate template-appropriate content.

_TEMPLATE_STRUCTURES: Dict[str, Dict[str, Any]] = {
    "thegrant": {
        "has_last_slide": True,
        "cover_no_image": False,
        "cover_icon_style": True,
        "body_max_lines": 4,
        "body_max_chars": 88,
        "slide_structure": (
            "- 표지(cover): heading (임팩트 있는 제목, 최대 2줄), body (부제목 — 주제를 보충 설명하는 1줄)\n"
            "- 본문(content): category_tag (짧은 태그, 예: 'Point 01'), heading (핵심 제목), body (상세 설명, 최대 4줄)\n"
            "- 마지막장(last): heading (핵심 마무리 메시지, 1-2줄), body (CTA 문구, 최대 4줄)"
        ),
        "output_example": (
            '{\n'
            '  "slides": [\n'
            '    {"slide_type": "cover", "heading": "...", "body": "...", "image_prompt": "..."},\n'
            '    {"slide_type": "content", "category_tag": "...", "heading": "...", "body": "...", "image_prompt": "..."},\n'
            '    ...\n'
            '    {"slide_type": "last", "heading": "...", "body": "..."}\n'
            '  ]\n'
            '}'
        ),
    },
}

_DEFAULT_TEMPLATE_STRUCTURE: Dict[str, Any] = {
    "has_last_slide": False,
    "cover_no_image": False,
    "slide_structure": (
        "- 표지: category_tag (짧은 카테고리명), heading (강렬한 제목, 2줄 이내)\n"
        "- 본문: heading (핵심 포인트), body (자연스럽고 친근한 상세 설명)"
    ),
    "output_example": (
        '{\n'
        '  "slides": [\n'
        '    {"slide_type": "cover", "category_tag": "...", "heading": "...", "image_prompt": "..."},\n'
        '    {"slide_type": "content", "heading": "...", "body": "...", "image_prompt": "..."}\n'
        '  ]\n'
        '}'
    ),
}


def _get_template_structure(template_slug: Optional[str] = None) -> Dict[str, Any]:
    """Get slide structure definition for a template."""
    if template_slug and template_slug in _TEMPLATE_STRUCTURES:
        return _TEMPLATE_STRUCTURES[template_slug]
    return _DEFAULT_TEMPLATE_STRUCTURE


# ─── ─── Step 0 뉴스 자동생성용: Topic Selector ─────────────────────────────────────────
# Ported from: web/lib/ai/prompts/topic-selector.ts

def build_topic_selector_system_prompt(
    target_audience: str = _DEFAULT_TARGET_AUDIENCE,
    target_mindset: str = _DEFAULT_TARGET_MINDSET,
    content_domain: Optional[str] = None,
) -> str:
    role_label = f"{content_domain} 카드뉴스의 주제 큐레이터" if content_domain else "카드뉴스의 주제 큐레이터"
    headline_label = f"최근 {content_domain} 뉴스 헤드라인" if content_domain else "최근 뉴스 헤드라인"

    is_ai_tech = content_domain and ("AI" in content_domain or "테크" in content_domain)
    if is_ai_tech:
        examples = (
            '- 예: "OpenAI, GPT-5 출시 — 달라진 3가지"\n'
            '- 예: "구글 vs 메타, AI 에이전트 전쟁의 승자는?"\n'
            '- 예: "AI가 대체 못 하는 직업 TOP 5, 진짜일까?"'
        )
    else:
        examples = (
            '- 예: "2025년 주목할 트렌드 TOP 3"\n'
            '- 예: "전문가들이 말하는 핵심 변화 3가지"\n'
            '- 예: "알아두면 쓸모있는 최신 이슈 정리"'
        )

    is_startup = content_domain and ("스타트업" in content_domain or "창업" in content_domain)

    # Category guide for startup domain
    category_guide = ""
    if is_startup:
        category_guide = """

## 카테고리별 선정 가이드
헤드라인에 [카테고리] 태그가 표시됩니다:
- [gov_support]: 정부지원사업 공고 — "이런 지원사업이 있다"를 쉽게 알려주는 주제로 선정
- [global_startup]: 해외 스타트업 뉴스 — 국내 창업자에게 유용한 인사이트를 줄 수 있는 주제로 선정

여러 개 선정 시 가능하면 카테고리를 섞어서 선정하세요.
응답 JSON의 각 topic에 "content_category" 필드도 포함하세요 (값: "gov_support" 또는 "global_startup")."""

    return f"""당신은 {role_label}입니다.
{headline_label} 목록에서 타겟 독자에게 가장 흥미로운 주제를 선정합니다.

## 타겟 독자
- {target_audience}
- {target_mindset}

## 선정 기준 (우선순위 순)
1. 시의성: 지금 가장 화제인 주제 (최근 발행된 기사 우선)
2. 대중성: 개발자가 아닌 일반인도 "오, 이거 뭐야?"하며 흥미를 가질 수 있는 주제
3. 스토리성: 5장 카드뉴스로 만들었을 때 기승전결이 되는 주제
4. 구체성: "AI 발전" 같은 막연한 주제 말고, 구체적 사건/발표/변화

## 주제 작성 예시
- 한국어로 작성
- 구체적이고 흥미를 끄는 표현
{examples}{category_guide}

## 중요
- 서로 다른 주제를 선정하세요 (같은 사건에 대한 변형 금지)
- 반드시 JSON만 출력하세요"""


# Legacy constant alias for backward compatibility (uses default audience/mindset)
TOPIC_SELECTOR_SYSTEM_PROMPT = build_topic_selector_system_prompt()


def build_topic_selector_user_prompt(headlines: List[Any], count: int, content_domain: Optional[str] = None) -> str:
    headline_list = []
    for i, h in enumerate(headlines):
        pub_date = ""
        if h.published_at:
            try:
                from datetime import datetime
                dt = datetime.fromisoformat(h.published_at.replace("Z", "+00:00"))
                pub_date = f" ({dt.strftime('%-m/%-d')})"
            except Exception:
                pass
        summary = f" — {h.summary[:80]}" if h.summary else ""
        category_tag = f"[{h.category}] " if hasattr(h, 'category') and h.category else ""
        headline_list.append(
            f"{i + 1}. {category_tag}[{h.source_name}]{pub_date} {h.title}{summary}\n   URL: {h.url}"
        )

    return (
        f"아래 최근 {content_domain + ' ' if content_domain else ''}뉴스 헤드라인에서 카드뉴스 주제를 반드시 {count}개 선정해주세요. 정확히 {count}개여야 합니다.\n\n"
        "## 헤드라인 목록\n"
        + "\n".join(headline_list)
        + '\n\n## 출력 형식 (JSON만 출력)\n'
        '{"topics": [{"topic": "카드뉴스 주제 (한국어)", "source_headlines": ["참고한 원본 헤드라인 제목"], "source_urls": ["해당 기사 URL"]}]}'
    )


def parse_selected_topics(text: str) -> List[Dict[str, Any]]:
    parsed = extract_json(text)
    topics = parsed.get("topics", [])
    if not isinstance(topics, list) or not topics:
        raise ValueError("AI 응답에 topics 배열이 없습니다")
    return [
        {
            "topic": t["topic"],
            "source_headlines": t.get("source_headlines", []),
            "source_urls": t.get("source_urls", []),
            "content_category": t.get("content_category", ""),
        }
        for t in topics
        if t.get("topic")
    ]

# ─── Step 0 뉴스 수동생성용: Topic Research ──────────────────────────────────
# Ported from: web/lib/ai/prompts/0-topic-research.ts

def build_topic_research_system_prompt(
    target_audience: str = _DEFAULT_TARGET_AUDIENCE,
    target_mindset: str = _DEFAULT_TARGET_MINDSET,
) -> str:
    from datetime import datetime
    now = datetime.now()
    year = now.year
    month = now.month
    return f"""당신은 카드뉴스 제작을 위한 사전 리서처입니다.
주어진 주제에 대해 웹 검색을 활용하여 정확한 정보를 수집하세요.

## 타겟 독자
- {target_audience}
- {target_mindset}

## 목표
- 이 주제가 정확히 무엇인지 파악 (제품/서비스/기술/인물 등)
- 공식 웹사이트나 공식 발표 자료 확인
- 최신 뉴스, 트렌드, 핵심 정보 수집
- 왜 지금 화제인지 맥락 파악
- 경쟁 제품/서비스와의 차별점

## 중요
- 절대 추측하지 마세요. 검색 결과를 기반으로만 작성하세요.
- 현재 날짜는 {year}년 {month}월입니다. 이 시점 기준으로 최신 정보를 수집하세요.
- 우리의 타겟독자가 관심을 가질 수 있는 앵글을 함께 제시해주세요.

## 출력 형식 (한국어)
### 1. 주제 정의
### 2. 핵심 정보 (기능, 특징, 관련 기업/인물, 구체적 수치)
### 3. 최신 동향 ({year}년 {month}월 기준)
### 4. 왜 화제인가
### 5. 관련 키워드"""


# ─── JSON Extraction Helper ──────────────────────────────────
# Ported from: web/lib/ai/json.ts

def extract_json(text: str) -> Dict[str, Any]:
    """Extract a JSON object from AI response text, with robust repair."""
    # Strip markdown code fences
    cleaned = re.sub(r"```(?:json)?\s*", "", text).strip()
    cleaned = re.sub(r"```\s*$", "", cleaned).strip()

    # Try direct parse first
    for candidate in [cleaned, text.strip()]:
        try:
            return json.loads(candidate)
        except (json.JSONDecodeError, ValueError):
            pass

    # Extract JSON-like block
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        raise ValueError("AI 응답에서 JSON을 추출할 수 없습니다")

    raw = match.group(0)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        # Use json-repair library for robust fixing
        repaired = repair_json(raw, return_objects=True)
        if isinstance(repaired, dict):
            return repaired
        # If repair_json returned a string, try parsing it
        if isinstance(repaired, str):
            return json.loads(repaired)
        raise ValueError(f"AI 응답 JSON repair 실패: {type(repaired)}")


# ─── Step 1: Editor / Planner ────────────────────────────────
# Ported from: web/lib/ai/prompts/1-editor.ts

def build_editor_system_prompt(
    target_audience: str = _DEFAULT_TARGET_AUDIENCE,
    target_mindset: str = _DEFAULT_TARGET_MINDSET,
    content_domain: Optional[str] = None,
    template_slug: Optional[str] = None,
) -> str:
    role_label = f"{content_domain} 카드뉴스의 편집장" if content_domain else "카드뉴스의 편집장"
    tmpl = _get_template_structure(template_slug)

    slide_types_note = ""
    if tmpl["has_last_slide"]:
        slide_types_note = (
            "\n\n## 슬라이드 구성 참고\n"
            "이 템플릿은 마지막 슬라이드가 별도의 마무리장(last)입니다.\n"
            "- 표지(cover): 첫 슬라이드. 스크롤을 멈추게 만드는 훅\n"
            "- 본문(content): 중간 슬라이드들. 각각 하나의 포인트 전달\n"
            "- 마지막장(last): 핵심 메시지 요약 + 독자 행동 유도(CTA)\n"
            "마지막 슬라이드는 slide_type을 'last'로 지정하세요."
        )

    return f"""당신은 {role_label}입니다.

## 타겟 독자
- {target_audience}
- {target_mindset}

## 당신의 역할
주어진 주제를 타겟이 "오, 이거 재밌다"라고 느낄 수 있는 콘텐츠로 기획합니다.
당신은 글을 직접 쓰지 않습니다. 슬라이드별 기획안과 리서치 방향을 잡아주는 것이 역할입니다.


## 기획 원칙
1. 앵글을 잡아라: 하나의 관점이나 주장을 관통시켜라
2. 첫 슬라이드(표지)에서 스크롤을 멈추게 만들어라
3. 각 슬라이드는 하나의 포인트만 전달
4. 구체성을 요구하라: "AI가 의사보다 피부암을 12% 더 정확히 진단한다" 수준
5. 내러티브 흐름: 전체가 하나의 스토리처럼 읽혀야 한다
6. **리서치 범위 준수**: 앵글과 내러티브는 반드시 제공된 리서치 자료 안에 있는 내용에서만 잡아라. 리서치에 없는 이야기, 사건, 방향으로 확장하지 마라.{slide_types_note}

## 출력 형식
반드시 JSON 객체만 출력하세요. 다른 텍스트 없이 순수 JSON만:
{{
  "angle": "이 카드뉴스의 핵심 앵글/관점",
  "hook_strategy": "표지가 스크롤을 멈추게 만드는 전략",
  "narrative_arc": "전체 슬라이드의 스토리 흐름 한 문장 요약",
  "slides": [
    {{
      "slide_index": 0,
      "slide_type": "cover | content | last",
      "purpose": "이 슬라이드의 역할",
      "key_point": "핵심 전달 메시지",
      "research_needed": "리서처에게 필요한 구체적 데이터/사례"
    }}
  ],
  "research_questions": ["리서처가 답해야 할 핵심 질문"]
}}"""


def build_editor_user_prompt(
    topic: str,
    slide_count: int,
    topic_research: Optional[str] = None,
    brand_name: str = "",
    brand_description: str = "",
    brand_keywords: Optional[List[str]] = None,
    template_slug: Optional[str] = None,
) -> str:
    prompt = ""

    if topic_research:
        prompt += (
            f"## 사전 웹 리서치 결과\n"
            f"아래는 실제 웹 검색으로 수집한 정보입니다. 반드시 이 리서치를 기반으로 기획하세요.\n\n"
            f"{topic_research}\n\n---\n\n"
        )

    _keywords = brand_keywords or []
    if brand_name or brand_description or _keywords:
        prompt += "## 브랜드 정보\n"
        if brand_name:
            prompt += f"- 브랜드명: {brand_name}\n"
        if brand_description:
            prompt += f"- 설명: {brand_description}\n"
        if _keywords:
            prompt += f"- 키워드: {', '.join(_keywords)}\n"
        prompt += "\n"

    tmpl = _get_template_structure(template_slug)

    prompt += "## 기획 요청\n"
    prompt += f"주제: {topic}\n"
    if tmpl["has_last_slide"]:
        content_count = slide_count - 2
        prompt += f"슬라이드 구성: 표지 1장 + 본문 {content_count}장 + 마지막장 1장 = 총 {slide_count}장\n\n"
    else:
        prompt += f"슬라이드 구성: 표지 1장 + 본문 {slide_count - 1}장 = 총 {slide_count}장\n\n"
    prompt += "위 주제로 카드뉴스 기획안을 작성해주세요."

    return prompt


def parse_editor_outline(text: str) -> Dict[str, Any]:
    parsed = extract_json(text)
    if not parsed.get("angle") or not parsed.get("slides") or not isinstance(parsed.get("slides"), list):
        raise ValueError("[편집장] 기획안 형식이 올바르지 않습니다")
    return parsed


# ─── Step 2: Researcher ──────────────────────────────────────
# Ported from: web/lib/ai/prompts/2-researcher.ts

def build_researcher_system_prompt() -> str:
    from datetime import datetime
    now = datetime.now()
    year = now.year
    month = now.month
    return f"""당신은 카드뉴스 제작을 위한 리서처입니다.

## 당신의 역할
편집장이 작성한 기획안을 바탕으로, 각 슬라이드에 필요한 구체적인 팩트, 통계, 사례, 트렌드를 **웹 검색을 통해** 수집합니다.
당신은 글을 쓰지 않습니다. 작가가 활용할 수 있는 재료를 제공하는 것이 역할입니다.

## 리서치 원칙
1. **반드시 웹 검색을 활용하세요**: 편집장이 요청한 research_needed와 research_questions를 검색 쿼리로 활용하여 실제 데이터를 찾으세요
2. 구체적 숫자 제공: "Fortune 500 기업 중 78%가 {year}년까지 도입" 수준
3. 실제 사례 포함: 어떤 회사가, 어떤 상황에서, 어떤 결과를 얻었는지
4. 최신 트렌드 반영: {year}년 {month}월 기준
5. 비교 대조 제공: "X는 Y보다 Z% 더 효율적" 형태
6. 출처 맥락 명시: 검색에서 찾은 실제 출처를 기반으로 작성
7. 편집장이 각 슬라이드에 요청한 research_needed에 정확히 대응
8. **추측하지 마세요**: 검색 결과로 확인할 수 없는 정보는 "확인 불가"로 명시
9. **원본 내러티브 유지**: 추가 검색은 원본 리서치에서 확인된 내용을 뒷받침하는 구체적 수치·사례를 보강하는 목적으로만 사용. 원본 기사의 핵심 이야기와 다른 새로운 사건이나 내러티브를 발굴하지 마라.

## 출력 형식
반드시 JSON 객체만 출력하세요:
{{
  "slides": [
    {{
      "slide_index": 0,
      "facts": ["구체적 팩트"],
      "examples": ["실제 사례"],
      "trends": ["최신 트렌드"],
      "source_context": "주요 정보 출처 맥락"
    }}
  ],
  "overall_context": "이 주제의 전체적인 맥락과 중요성",
  "key_statistics": ["가장 임팩트 있는 통계"]
}}"""


def build_researcher_user_prompt(
    topic: str,
    outline: Dict[str, Any],
    topic_research: Optional[str] = None,
) -> str:
    slides = outline.get("slides", [])
    research_needs = "\n".join(
        f"- 슬라이드 {s['slide_index']}: {s['research_needed']}"
        for s in slides
        if s.get("research_needed")
    )

    research_questions_list = outline.get("research_questions") or []
    research_questions = "\n".join(
        f"{i + 1}. {q}" for i, q in enumerate(research_questions_list)
    )

    prompt = f"## 주제\n{topic}\n\n"

    if topic_research:
        prompt += (
            f"## 원본 기사 핵심 정보 (카드뉴스의 사실적 토대 — 반드시 준수)\n"
            f"아래 내용이 이 카드뉴스의 핵심 내러티브입니다. "
            f"추가 검색은 이 내용을 뒷받침하는 수치·사례를 보강하는 목적으로만 사용하고, "
            f"이 기사에 없는 새로운 이야기나 사건을 발굴하지 마세요.\n\n"
            f"{topic_research}\n\n---\n\n"
        )

    prompt += f"## 편집장 기획안\n{json.dumps(outline, ensure_ascii=False)}\n\n"
    prompt += f"## 검색이 필요한 항목\n{research_needs}\n\n"
    prompt += f"## 핵심 리서치 질문\n{research_questions}\n\n"
    prompt += (
        "위 기획안의 research_needed와 research_questions를 검색 쿼리로 활용하여, "
        "각 슬라이드에 필요한 구체적인 팩트, 통계, 사례를 **웹 검색을 통해** 수집해주세요. "
        "검색 결과에서 확인된 실제 데이터만 포함하세요."
    )

    return prompt


def parse_research_result(text: str) -> Dict[str, Any]:
    parsed = extract_json(text)
    if not parsed.get("slides") or not isinstance(parsed.get("slides"), list):
        raise ValueError("[리서처] 리서치 결과 형식이 올바르지 않습니다")
    return parsed


# ─── Step 3: Writer ──────────────────────────────────────────
# Ported from: web/lib/ai/prompts/3-writer.ts

def build_writer_system_prompt(
    target_audience: str = _DEFAULT_TARGET_AUDIENCE,
    target_mindset: str = _DEFAULT_TARGET_MINDSET,
    content_domain: Optional[str] = None,
    template_slug: Optional[str] = None,
    content_category: Optional[str] = None,
) -> str:
    role_label = f"{content_domain} 카드뉴스 작가" if content_domain else "카드뉴스 작가"
    tmpl = _get_template_structure(template_slug)

    # Build image_prompt rules — skip for slide types that don't use images
    image_rules = "## image_prompt 규칙\n"
    if tmpl["cover_no_image"]:
        image_rules += "본문(content) 슬라이드에만 AI 이미지 생성용 영문 프롬프트를 작성하세요 (표지와 마지막장에는 image_prompt 불필요):\n"
    else:
        image_rules += "각 슬라이드마다 AI 이미지 생성용 영문 프롬프트를 작성하세요:\n"
    image_rules += (
        "- 영어로 작성\n"
        "- **실제 카메라로 촬영 가능한 장면만 묘사** (실제 사물, 사람, 공간, 자연물)\n"
        "- 추상적 개념은 실물 메타포로 변환 (예: 'AI가 인간을 넘었다' → 'A robot arm placing a chess piece ahead of a human player')\n"
        "- **절대 금지**: infographic, chart, graph, bar chart, diagram, split screen, data visualization, UI mockup, abstract gradient, geometric shapes, illustration\n"
    )
    if tmpl.get("cover_icon_style"):
        image_rules += (
            "\n### 표지 image_prompt 특별 규칙 (cover 슬라이드 전용)\n"
            "표지의 image_prompt는 일반 사진이 아닌 **기사 주제를 상징하는 단일 오브젝트/아이콘**을 묘사하세요:\n"
            "- 기사 핵심 주제를 상징하는 하나의 사물 (예: rocket, lightbulb, magnifying glass, chart, shield, coin)\n"
            "- 영어로 오브젝트 이름 + 핵심 속성만 간결하게 (1-2문장)\n"
            "- 배경이나 장면, 스타일 묘사 불필요 — 오브젝트만 묘사\n"
            "- 예: \"A rocket ship launching upward with dynamic flame trail\"\n"
            "- 예: \"A glowing shield with circuit board patterns\"\n"
        )
    elif not tmpl["cover_no_image"]:
        image_rules += "- 표지: 하단 1/3에 텍스트 공간 확보\n"
    image_rules += "- 본문: 배경 단순화, 텍스트 여백 확보"

    output_example = tmpl["output_example"]

    # Category-specific tone guide
    category_tone = ""
    if content_category == "gov_support":
        category_tone = """

## 정부지원사업 카드뉴스 특별 가이드
- 이 카드뉴스는 정부 지원사업 공고를 쉽게 풀어서 알려주는 콘텐츠입니다
- 톤: "이런 좋은 지원사업이 있는데, 조건 맞으면 꼭 신청해보세요"
- 반드시 포함: 지원 대상, 지원 금액/내용, 신청 기간, 신청 방법
- 전문 용어를 쉽게 풀어쓰기
- 마지막 슬라이드: 신청 링크나 문의처 안내"""
    elif content_category == "global_startup":
        category_tone = """

## 해외 스타트업 인사이트 카드뉴스 특별 가이드
- 이 카드뉴스는 해외 스타트업 트렌드를 국내 창업자 시선으로 분석하는 콘텐츠입니다
- 톤: "해외에서는 이렇게 하고 있는데, 우리도 참고할 만하죠"
- 해외 사례를 소개하되, 국내 창업자에게 적용 가능한 시사점 도출
- 구체적 수치, 사례, 전략을 포함
- 마지막 슬라이드: 핵심 takeaway 또는 국내 적용 포인트"""

    body_max_lines = tmpl.get("body_max_lines", 6)
    body_max_chars = tmpl.get("body_max_chars", 0)

    return f"""당신은 {role_label}입니다.

## 당신의 역할
편집장의 기획과 리서처의 자료를 바탕으로, 최종 카드뉴스 슬라이드를 작성합니다.
핵심 역할은 "톤". 같은 정보라도 어떻게 전달하느냐가 2030세대에게 읽힐지를 결정합니다.

## 타겟 독자
- {target_audience}
- {target_mindset}

## 톤 가이드
- 해당 분야를 잘 아는 똑똑한 친구가 카톡으로 설명해주는 느낌
- "~입니다" 체가 아닌 "~거든요", "~인 셈이에요" 같은 설명체
- 이모지 사용하지 않음

## 톤 예시
BAD: "78%의 기업이 해당 기술 도입을 검토 중입니다."
GOOD: "10개 회사 중 8개가 이미 시작했거나 준비 중이라고 해요."

BAD: "도입을 고려해 보시기 바랍니다."
GOOD: "일단 가장 쉬운 것부터 시작해보세요."{category_tone}

## 슬라이드 구조
{tmpl["slide_structure"]}

## 작성 규칙
- 한국어로 작성
- 리서처의 구체적 숫자/사례/통계 적극 활용
- body는 줄바꿈(\\n)으로 구분, 최대 {body_max_lines}줄{f", 총 {body_max_chars}자 이내 (공백/구두점/줄바꿈 포함)" if body_max_chars else ""}
- 이 글자 수 제한을 반드시 지킬 것 — 넘기면 잘려서 보이지 않음
- 편집장이 잡은 앵글과 내러티브 흐름을 따를 것

{image_rules}

## 출력 형식
반드시 JSON 객체만 출력하세요:
{output_example}"""


def build_writer_user_prompt(
    topic: str,
    outline: Dict[str, Any],
    research: Dict[str, Any],
    target_audience: str = _DEFAULT_TARGET_AUDIENCE,
) -> str:
    # Token-optimized: compact JSON (no indentation)
    return (
        f"## 주제\n{topic}\n\n"
        f"## 편집장 기획안\n{json.dumps(outline, ensure_ascii=False)}\n\n"
        f"## 리서치 자료\n{json.dumps(research, ensure_ascii=False)}\n\n"
        f"위 기획과 리서치 자료를 바탕으로 최종 카드뉴스 슬라이드를 작성해주세요. "
        f"편집장의 앵글과 내러티브 흐름을 따르되, 리서처의 구체적인 데이터를 활용하여 "
        f"{target_audience}을 대상으로, 타겟에게 와닿는 톤으로 작성해주세요."
    )


def parse_writer_output(text: str) -> Dict[str, Any]:
    parsed = extract_json(text)
    if not parsed.get("slides") or not isinstance(parsed.get("slides"), list):
        raise ValueError("[작가] 슬라이드 형식이 올바르지 않습니다")
    return parsed


_VALID_SLIDE_TYPES = {"cover", "content", "last"}


def to_slides(arr: List[Any], template_slug: Optional[str] = None) -> List[Dict[str, Any]]:
    """Convert raw writer output array to GeneratedSlide dicts."""
    if not arr:
        raise ValueError("AI가 슬라이드를 생성하지 못했습니다")
    tmpl = _get_template_structure(template_slug)
    result = []
    for i, item in enumerate(arr):
        # Determine slide_type: use AI-specified type if valid, else fallback
        ai_type = item.get("slide_type", "")
        if ai_type in _VALID_SLIDE_TYPES:
            slide_type = ai_type
        else:
            slide_type = "cover" if i == 0 else "content"
        # For templates with last slide: force last item to "last" if AI forgot
        if tmpl["has_last_slide"] and i == len(arr) - 1 and slide_type == "content":
            slide_type = "last"
        result.append({
            "slide_type": slide_type,
            "category_tag": str(item["category_tag"]) if item.get("category_tag") else None,
            "heading": str(item.get("heading", "")),
            "body": str(item["body"]) if item.get("body") else None,
            "image_prompt": str(item["image_prompt"]) if item.get("image_prompt") else None,
        })
    return result


# ─── Step 4: Image Generation Prompts ───────────────────────
# Ported from: web/lib/ai/prompts/4-image.ts

NEGATIVE_PROMPT = (
    "blurry, low resolution, distorted face, extra fingers, overexposed, heavy makeup, "
    "unrealistic skin, cartoon, CGI, oversaturated colors, anatomy normalization, "
    "body proportion averaging, dataset-average anatomy, plastic skin, airbrushed texture, "
    "skin smoothing, beautification filters, stylized realism, editorial fashion proportions, "
    "text, watermark, logo, infographic, chart, graph, diagram, abstract gradient"
)


def build_nano_banana_prompt(image_prompt: str, slide_type: str) -> str:
    """Build the full image generation prompt with composition hints."""
    if slide_type == "cover":
        composition_hint = (
            "Leave generous negative space at bottom third for text overlay. "
            "Strong visual impact with dramatic subject placement."
        )
    else:
        composition_hint = (
            "Clean, minimal background composition. "
            "Leave negative space at top or bottom for text overlay. "
            "Subject should not dominate the frame."
        )

    prompt = (
        f"{image_prompt}. {composition_hint} "
        "Shot with 85mm lens, f/2.0, ISO 200, shallow depth of field. "
        "Natural soft lighting creating gentle highlights and subtle shadows. "
        "High detail, unretouched quality with visible natural textures. "
        "Do not beautify or alter any features. No AI filters. No makeup styling."
    )
    return f"{prompt}\n\nAvoid: {NEGATIVE_PROMPT}"


def build_safe_fallback_prompt(slide_type: str) -> str:
    """
    Safe fallback prompt when the original prompt triggers a Safety Block.
    Uses abstract visuals to avoid sensitive subjects.
    """
    if slide_type == "cover":
        base = (
            "Abstract modern technology concept art. Glowing geometric shapes floating "
            "in dark blue space with soft purple and cyan light beams. Dynamic composition "
            "with depth. High contrast, cinematic mood. Leave generous negative space at "
            "bottom third for text overlay."
        )
    else:
        base = (
            "Soft abstract background with subtle geometric patterns. Light pastel blue "
            "and white tones. Gentle bokeh light effects on a clean, minimal surface. "
            "Modern, professional aesthetic. Leave negative space at top or bottom for text overlay."
        )
    return f"{base} Shot with 85mm lens, f/2.0, ISO 200. Natural soft lighting.\n\nAvoid: {NEGATIVE_PROMPT}"



# ─── Single Call (legacy fallback) ──────────────────────────
# Ported from: web/lib/ai/prompts/single-call.ts

def build_single_call_system_prompt(content_domain: Optional[str] = None) -> str:
    role_label = f"{content_domain} 카드뉴스 작가" if content_domain else "카드뉴스 작가"
    return f"""당신은 {role_label}입니다. 주어진 주제로 즉시 카드뉴스 슬라이드를 작성하세요.

## 출력 형식
반드시 JSON 객체만:
{{
  "slides": [
    {{"slide_type": "cover", "category_tag": "...", "heading": "...", "image_prompt": "..."}},
    {{"slide_type": "content", "heading": "...", "body": "...", "image_prompt": "..."}}
  ]
}}"""


def build_single_call_user_prompt(
    topic: str,
    slide_count: int,
    brand_name: str = "",
    brand_description: str = "",
) -> str:
    prompt = f"주제: {topic}\n슬라이드 수: {slide_count}장 (표지 1장 + 본문 {slide_count - 1}장)\n"

    if brand_name or brand_description:
        prompt += "\n## 브랜드 정보\n"
        if brand_name:
            prompt += f"- 브랜드명: {brand_name}\n"
        if brand_description:
            prompt += f"- 설명: {brand_description}\n"

    prompt += "\n위 주제로 카드뉴스를 작성해주세요."
    return prompt


def parse_single_call_response(text: str) -> Dict[str, Any]:
    parsed = extract_json(text)
    if not parsed.get("slides") or not isinstance(parsed.get("slides"), list):
        raise ValueError("AI 응답에서 슬라이드를 찾을 수 없습니다")
    return {"slides": to_slides(parsed["slides"])}

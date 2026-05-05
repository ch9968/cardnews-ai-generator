#!/usr/bin/env node
/**
 * 올바른 모델로 파이프라인 출력 예시 수집
 * - Step 0 (topic-research): Gemini 3.1 Pro + Google Search + Deep Think
 * - Step 1 (editor): Gemini 3.1 Pro
 * - Step 2 (researcher): Gemini 3.1 Pro
 * - Step 3 (writer): Claude Opus 4.6
 */

import { GoogleGenAI } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import { writeFileSync } from "fs";

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!GOOGLE_API_KEY) { console.error("GOOGLE_API_KEY 필요"); process.exit(1); }
if (!ANTHROPIC_API_KEY) { console.error("ANTHROPIC_API_KEY 필요"); process.exit(1); }

const ai = new GoogleGenAI({ vertexai: true, apiKey: GOOGLE_API_KEY });
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

const GEMINI_MODEL = "gemini-3.1-pro-preview";
const OPUS_MODEL = "claude-opus-4-6";
const TOPIC = "OpenAI, GPT-5 출시 — 달라진 3가지";
const SLIDE_COUNT = 5;
const outputs = {};

function parseJSON(text) {
  let cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "");
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) return JSON.parse(match[0]);
  throw new Error("JSON 파싱 실패: " + text.slice(0, 200));
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ═══════════════════════════════════════════════════
// Step 0: Topic Research — Gemini + Google Search + Deep Think
// ═══════════════════════════════════════════════════
async function step0() {
  console.log("🚀 Step 0: Topic Research (Gemini 3.1 Pro + Google Search + Deep Think)");

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `다음 주제에 대해 철저히 조사해주세요: "${TOPIC}"`,
    config: {
      systemInstruction: `당신은 카드뉴스 제작을 위한 사전 리서처입니다.
주어진 주제에 대해 Google 검색을 활용하여 정확한 정보를 수집하세요.

## 목표
- 이 주제가 정확히 무엇인지 파악 (제품/서비스/기술/인물 등)
- 공식 웹사이트나 공식 발표 자료 확인
- 최신 뉴스, 트렌드, 핵심 정보 수집
- 왜 지금 화제인지 맥락 파악
- 경쟁 제품/서비스와의 차별점

## 중요
- 절대 추측하지 마세요. 검색 결과를 기반으로만 작성하세요.
- 2030세대(20~30대)가 관심을 가질 수 있는 앵글을 함께 제시해주세요.

## 출력 형식 (한국어)
### 1. 주제 정의
### 2. 핵심 정보 (기능, 특징, 관련 기업/인물, 구체적 수치)
### 3. 최신 동향 (2024-2026)
### 4. 왜 화제인가
### 5. 관련 키워드`,
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: "HIGH" },
    },
  });

  const text = response.text ?? "";
  const tokens = response.usageMetadata;
  console.log(`   ✅ ${text.length}자, input=${tokens?.promptTokenCount}, output=${tokens?.candidatesTokenCount}`);
  console.log("─".repeat(50));
  console.log(text.slice(0, 1500) + "\n...(truncated)");
  outputs.step0 = text;
  return text;
}

// ═══════════════════════════════════════════════════
// Step 1: Editor — Gemini 3.1 Pro
// ═══════════════════════════════════════════════════
async function step1(topicResearch) {
  console.log("\n🚀 Step 1: Editor (Gemini 3.1 Pro)");

  let userMsg = "";
  if (topicResearch) {
    userMsg += `## 사전 웹 리서치 결과\n아래는 실제 웹 검색으로 수집한 정보입니다. 반드시 이 리서치를 기반으로 기획하세요.\n\n${topicResearch.slice(0, 3000)}\n\n---\n\n`;
  }
  userMsg += `## 기획 요청\n주제: ${TOPIC}\n슬라이드 구성: 표지 1장 + 본문 ${SLIDE_COUNT - 1}장 = 총 ${SLIDE_COUNT}장\n\n위 주제로 카드뉴스 기획안을 작성해주세요.`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: userMsg,
    config: {
      systemInstruction: `당신은 2030세대 대상 AI/테크 카드뉴스의 편집장입니다.

## 당신의 역할
주어진 주제를 2030세대가 "오, 이거 재밌다"라고 느낄 수 있는 콘텐츠로 기획합니다.
당신은 글을 직접 쓰지 않습니다. 슬라이드별 기획안과 리서치 방향을 잡아주는 것이 역할입니다.

## 타겟 독자
- 20~30대, AI/테크에 관심 있지만 전문가는 아닌 사람들
- "그래서 나한테 어떤 의미가 있는데?"를 항상 생각하는 세대

## 기획 원칙
1. 앵글을 잡아라: 하나의 관점이나 주장을 관통시켜라
2. 첫 슬라이드(표지)에서 스크롤을 멈추게 만들어라
3. 각 슬라이드는 하나의 포인트만 전달
4. 구체성을 요구하라: "AI가 의사보다 피부암을 12% 더 정확히 진단한다" 수준
5. 내러티브 흐름: 전체가 하나의 스토리처럼 읽혀야 한다

## 출력 형식
반드시 JSON 객체만 출력하세요. 다른 텍스트 없이 순수 JSON만:
{
  "angle": "이 카드뉴스의 핵심 앵글/관점",
  "hook_strategy": "표지가 스크롤을 멈추게 만드는 전략",
  "narrative_arc": "전체 슬라이드의 스토리 흐름 한 문장 요약",
  "slides": [
    {
      "slide_index": 0,
      "slide_type": "cover",
      "purpose": "이 슬라이드의 역할",
      "key_point": "핵심 전달 메시지",
      "research_needed": "리서처에게 필요한 구체적 데이터/사례"
    }
  ],
  "research_questions": ["리서처가 답해야 할 핵심 질문"]
}`,
    },
  });

  const text = response.text ?? "";
  const tokens = response.usageMetadata;
  console.log(`   ✅ ${text.length}자, input=${tokens?.promptTokenCount}, output=${tokens?.candidatesTokenCount}`);
  console.log("─".repeat(50));
  console.log(text);
  outputs.step1 = text;
  return parseJSON(text);
}

// ═══════════════════════════════════════════════════
// Step 2: Researcher — Gemini 3.1 Pro
// ═══════════════════════════════════════════════════
async function step2(outline) {
  console.log("\n🚀 Step 2: Researcher (Gemini 3.1 Pro)");

  const userMsg = `## 주제\n${TOPIC}\n\n## 편집장 기획안\n${JSON.stringify(outline)}\n\n위 기획안을 바탕으로 각 슬라이드에 필요한 구체적인 팩트, 통계, 사례를 수집해주세요. research_needed와 research_questions에 정확히 대응하는 자료를 제공해주세요.`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: userMsg,
    config: {
      systemInstruction: `당신은 카드뉴스 제작을 위한 리서처입니다.

## 당신의 역할
편집장이 작성한 기획안을 바탕으로, 각 슬라이드에 필요한 구체적인 팩트, 통계, 사례, 트렌드를 수집합니다.
당신은 글을 쓰지 않습니다. 작가가 활용할 수 있는 재료를 제공하는 것이 역할입니다.

## 리서치 원칙
1. 구체적 숫자 제공: "Fortune 500 기업 중 78%가 2025년까지 도입" 수준
2. 실제 사례 포함: 어떤 회사가, 어떤 상황에서, 어떤 결과를 얻었는지
3. 최신 트렌드 반영: 2024-2026년 기준
4. 비교 대조 제공: "X는 Y보다 Z% 더 효율적" 형태
5. 출처 맥락 명시
6. 편집장이 각 슬라이드에 요청한 research_needed에 정확히 대응

## 출력 형식
반드시 JSON 객체만 출력하세요:
{
  "slides": [
    {
      "slide_index": 0,
      "facts": ["구체적 팩트"],
      "examples": ["실제 사례"],
      "trends": ["최신 트렌드"],
      "source_context": "주요 정보 출처 맥락"
    }
  ],
  "overall_context": "이 주제의 전체적인 맥락과 중요성",
  "key_statistics": ["가장 임팩트 있는 통계"]
}`,
    },
  });

  const text = response.text ?? "";
  const tokens = response.usageMetadata;
  console.log(`   ✅ ${text.length}자, input=${tokens?.promptTokenCount}, output=${tokens?.candidatesTokenCount}`);
  console.log("─".repeat(50));
  console.log(text);
  outputs.step2 = text;
  return parseJSON(text);
}

// ═══════════════════════════════════════════════════
// Step 3: Writer — Claude Opus 4.6
// ═══════════════════════════════════════════════════
async function step3(outline, research) {
  console.log("\n🚀 Step 3: Writer (Claude Opus 4.6)");

  const system = `당신은 2030세대를 위한 카드뉴스 작가입니다.

## 당신의 역할
편집장의 기획과 리서처의 자료를 바탕으로, 최종 카드뉴스 슬라이드를 작성합니다.
핵심 역할은 "톤". 같은 정보라도 어떻게 전달하느냐가 2030세대에게 읽힐지를 결정합니다.

## 톤 가이드
- AI 잘 아는 똑똒한 친구가 카톡으로 설명해주는 느낌
- "~입니다" 체가 아닌 "~거든요", "~한다는 거죠", "~인 셈이에요" 같은 설명체
- 이모지 사용하지 않음

## 톤 예시
BAD: "78%의 기업이 AI 에이전트 도입을 검토 중입니다."
GOOD: "10개 회사 중 8개가 이미 시작했거나 준비 중이거든요."

## 슬라이드 구조
- 표지: category_tag (짧은 카테고리명), heading (강렬한 제목, 2줄 이내)
- 본문: heading (핵심 포인트), body (자연스럽고 친근한 상세 설명)

## 작성 규칙
- 한국어로 작성
- 리서처의 구체적 숫자/사례/통계 적극 활용
- body는 줄바꿈(\\n)을 활용해 가독성 있게 작성
- body는 빈 줄을 포함해 최대 6줄까지만 작성
- 편집장이 잡은 앵글과 내러티브 흐름을 따를 것

## image_prompt 규칙
각 슬라이드마다 AI 이미지 생성용 영문 프롬프트를 작성하세요:
- 영어로 작성
- 구체적 장면 묘사 (사물, 배경, 재질, 색감)
- 표지: 하단 1/3에 텍스트 공간 확보
- 본문: 배경 단순화, 텍스트 여백 확보

## 출력 형식
반드시 JSON 객체만 출력하세요:
{
  "slides": [
    {"slide_type": "cover", "category_tag": "...", "heading": "...", "image_prompt": "..."},
    {"slide_type": "content", "heading": "...", "body": "...", "image_prompt": "..."}
  ]
}`;

  const userMsg = `## 주제\n${TOPIC}\n\n## 편집장 기획안\n${JSON.stringify(outline)}\n\n## 리서치 자료\n${JSON.stringify(research)}\n\n위 기획과 리서치 자료를 바탕으로 최종 카드뉴스 슬라이드를 작성해주세요.`;

  const response = await anthropic.messages.create({
    model: OPUS_MODEL,
    max_tokens: 4096,
    system,
    messages: [{ role: "user", content: userMsg }],
  });

  const text = response.content.find(b => b.type === "text")?.text ?? "";
  console.log(`   ✅ ${text.length}자, input=${response.usage.input_tokens}, output=${response.usage.output_tokens}`);
  console.log("─".repeat(50));
  console.log(text);
  outputs.step3 = text;
  return parseJSON(text);
}

// ═══════════════════════════════════════════════════
// Main
// ═══════════════════════════════════════════════════
async function main() {
  console.log("╔═══════════════════════════════════════════════════╗");
  console.log("║  올바른 모델로 파이프라인 출력 예시 수집           ║");
  console.log("║  Gemini 3.1 Pro → Gemini → Gemini → Opus 4.6    ║");
  console.log("╚═══════════════════════════════════════════════════╝\n");

  try {
    const research = await step0();
    await sleep(3000);

    const outline = await step1(research);
    await sleep(3000);

    const researchData = await step2(outline);
    await sleep(3000);

    const writerOutput = await step3(outline, researchData);

    // Step 4: image prompt build (no AI call)
    console.log("\n🖼️  Step 4: Image Prompt Builder (Nano Banana 2용, AI 호출 없음)");
    const NEGATIVE = "blurry, low resolution, distorted face, extra fingers...";
    if (writerOutput.slides?.[0]) {
      const s = writerOutput.slides[0];
      console.log(`   Cover image_prompt: ${s.image_prompt}`);
      console.log(`   → 최종: ${s.image_prompt}. Leave generous negative space... Shot with 85mm lens...`);
    }

    writeFileSync("scripts/pipeline-outputs-correct.json", JSON.stringify(outputs, null, 2), "utf-8");
    console.log("\n✅ 전체 출력 저장 완료: scripts/pipeline-outputs-correct.json");
  } catch (err) {
    console.error("\n❌ 에러:", err.message || err);
    writeFileSync("scripts/pipeline-outputs-correct.json", JSON.stringify(outputs, null, 2), "utf-8");
    console.log("⚠️  부분 출력 저장됨");
    process.exit(1);
  }
}

main();

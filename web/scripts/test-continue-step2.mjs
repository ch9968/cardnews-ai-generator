#!/usr/bin/env node
/**
 * Step 2 (Gemini Researcher) + Step 3 (Opus Writer) 이어서 실행
 */
import { GoogleGenAI } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, writeFileSync } from "fs";

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ai = new GoogleGenAI({ vertexai: true, apiKey: GOOGLE_API_KEY });
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

const GEMINI_MODEL = "gemini-3.1-pro-preview";
const OPUS_MODEL = "claude-opus-4-6";
const TOPIC = "OpenAI, GPT-5 출시 — 달라진 3가지";

const prev = JSON.parse(readFileSync("scripts/pipeline-outputs-correct.json", "utf-8"));

function parseJSON(text) {
  let cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "");
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) return JSON.parse(match[0]);
  throw new Error("JSON 파싱 실패");
}

const outline = parseJSON(prev.step1);

// Step 2: Researcher (Gemini)
async function step2() {
  console.log("🚀 Step 2: Researcher (Gemini 3.1 Pro)");
  const userMsg = `## 주제\n${TOPIC}\n\n## 편집장 기획안\n${JSON.stringify(outline)}\n\n위 기획안을 바탕으로 각 슬라이드에 필요한 구체적인 팩트, 통계, 사례를 수집해주세요.`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: userMsg,
    config: {
      systemInstruction: `당신은 카드뉴스 제작을 위한 리서처입니다.

## 당신의 역할
편집장이 작성한 기획안을 바탕으로, 각 슬라이드에 필요한 구체적인 팩트, 통계, 사례, 트렌드를 수집합니다.

## 리서치 원칙
1. 구체적 숫자 제공
2. 실제 사례 포함
3. 최신 트렌드 반영: 2024-2026년 기준
4. 비교 대조 제공
5. 출처 맥락 명시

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
  prev.step2 = text;
  return parseJSON(text);
}

// Step 3: Writer (Opus)
async function step3(research) {
  console.log("\n🚀 Step 3: Writer (Claude Opus 4.6)");

  const system = `당신은 2030세대를 위한 카드뉴스 작가입니다.

## 톤 가이드
- AI 잘 아는 똑똒한 친구가 카톡으로 설명해주는 느낌
- "~거든요", "~한다는 거죠", "~인 셈이에요" 같은 설명체
- 이모지 사용하지 않음

## 슬라이드 구조
- 표지: category_tag, heading (강렬한 제목)
- 본문: heading, body (친근한 상세 설명, 최대 6줄)

## image_prompt 규칙
- 영어로 작성, 구체적 장면 묘사
- 표지: 하단 1/3 텍스트 공간 확보
- 본문: 배경 단순화

## 출력 형식 (JSON만)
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
  prev.step3 = text;
  return parseJSON(text);
}

async function main() {
  const research = await step2();
  console.log("\n⏳ Opus 호출 전 3초 대기...");
  await new Promise(r => setTimeout(r, 3000));
  await step3(research);
  writeFileSync("scripts/pipeline-outputs-correct.json", JSON.stringify(prev, null, 2), "utf-8");
  console.log("\n✅ 전체 출력 저장 완료!");
}

main().catch(err => {
  console.error("❌", err.message || err);
  writeFileSync("scripts/pipeline-outputs-correct.json", JSON.stringify(prev, null, 2), "utf-8");
  process.exit(1);
});

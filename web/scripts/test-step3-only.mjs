#!/usr/bin/env node
/** Step 3 Writer (Opus 4.6) only — retry after overloaded */
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, writeFileSync } from "fs";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const prev = JSON.parse(readFileSync("scripts/pipeline-outputs-correct.json", "utf-8"));

function parseJSON(text) {
  let cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "");
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) return JSON.parse(match[0]);
  throw new Error("JSON 파싱 실패");
}

const outline = parseJSON(prev.step1);
const research = parseJSON(prev.step2);
const TOPIC = "OpenAI, GPT-5 출시 — 달라진 3가지";

async function main() {
  console.log("🚀 Step 3: Writer (Claude Opus 4.6)");

  const system = `당신은 2030세대를 위한 카드뉴스 작가입니다.

## 톤 가이드
- AI 잘 아는 똑똒한 친구가 카톡으로 설명해주는 느낌
- "~거든요", "~한다는 거죠", "~인 셈이에요" 같은 설명체
- 이모지 사용하지 않음

## 슬라이드 구조
- 표지: category_tag, heading (강렬한 제목, 2줄 이내)
- 본문: heading, body (친근한 상세 설명, 최대 6줄)

## image_prompt 규칙
- 영어로, 구체적 장면 묘사 (사물, 배경, 재질, 색감)
- 표지: 하단 1/3 텍스트 공간 확보
- 본문: 배경 단순화, 텍스트 여백 확보

## 출력: JSON만
{
  "slides": [
    {"slide_type": "cover", "category_tag": "...", "heading": "...", "image_prompt": "..."},
    {"slide_type": "content", "heading": "...", "body": "...", "image_prompt": "..."}
  ]
}`;

  const userMsg = `## 주제\n${TOPIC}\n\n## 편집장 기획안\n${JSON.stringify(outline)}\n\n## 리서치 자료\n${JSON.stringify(research)}\n\n위 기획과 리서치 자료를 바탕으로 최종 카드뉴스 슬라이드를 작성해주세요.`;

  for (let i = 0; i < 3; i++) {
    try {
      const response = await anthropic.messages.create({
        model: "claude-opus-4-6",
        max_tokens: 4096,
        system,
        messages: [{ role: "user", content: userMsg }],
      });
      const text = response.content.find(b => b.type === "text")?.text ?? "";
      console.log(`   ✅ ${text.length}자, input=${response.usage.input_tokens}, output=${response.usage.output_tokens}`);
      console.log("─".repeat(50));
      console.log(text);
      prev.step3 = text;
      writeFileSync("scripts/pipeline-outputs-correct.json", JSON.stringify(prev, null, 2), "utf-8");
      console.log("\n✅ 저장 완료!");
      return;
    } catch (err) {
      console.log(`   ⏳ 시도 ${i+1}/3 실패 (${err.status || err.message}), 30초 대기...`);
      await new Promise(r => setTimeout(r, 30000));
    }
  }
  console.error("❌ 3회 시도 모두 실패");
  process.exit(1);
}

main();

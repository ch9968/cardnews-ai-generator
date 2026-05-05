# AI API Cost Rules

When writing code that calls AI APIs (Anthropic, Gemini, OpenAI, etc.):

| Rule | Why |
|------|-----|
| Keep system prompts concise. One short example, no filler. | Fewer input tokens per call |
| Each pipeline step receives only previous step's output, not raw input. | Prevents redundant data passing |
| `JSON.stringify(data)` compact, not `JSON.stringify(data, null, 2)` in prompts. | Whitespace = wasted tokens |
| Use cheap models (Haiku, Flash) for structured tasks. Reserve expensive models for creative/nuanced work. | Cost per task optimization |
| Set `max_tokens` to expected output size, not model max. | Prevents runaway responses |
| Define prompts/templates in ONE place, import everywhere. | No duplication |

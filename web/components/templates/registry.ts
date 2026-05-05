import * as defaultTemplate from "./default";
import * as sample1Template from "./sample-1";
import * as thegrantTemplate from "./thegrant";

const TEMPLATES = {
  default: defaultTemplate,
  "sample-1": sample1Template,
  thegrant: thegrantTemplate,
} as const;

export function getTemplate(slug: string) {
  return TEMPLATES[slug as keyof typeof TEMPLATES] ?? TEMPLATES.default;
}

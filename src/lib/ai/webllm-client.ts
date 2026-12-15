"use client";

import type { ProductDraft } from "./local-generator";

type Engine = {
  chat: { completions: { create: (options: Record<string, unknown>) => Promise<{ choices?: { message?: { content?: string } }[] }> } };
};
type WebLLMModule = { CreateMLCEngine: (model: string, options?: Record<string, unknown>) => Promise<Engine> };
const MODEL_ID = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
let enginePromise: Promise<Engine> | null = null;

export function isWebGPUAvailable() {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

export async function loadBrowserModel(onProgress?: (text: string) => void) {
  if (!isWebGPUAvailable()) throw new Error("WebGPU is unavailable in this browser.");
  if (!enginePromise) {
    enginePromise = import("@mlc-ai/web-llm").then(async (module) => {
      const webllm = module as unknown as WebLLMModule;
      return webllm.CreateMLCEngine(MODEL_ID, {
        initProgressCallback: (report: { text?: string }) => onProgress?.(report.text || "Loading browser model…")
      });
    }).catch((error) => { enginePromise = null; throw error; });
  }
  return enginePromise;
}

export async function improveProductDraft(engine: Engine, draft: ProductDraft): Promise<ProductDraft> {
  const system = `You are the ecommerce product content assistant for New Optic Corner in Nepal. Return only valid JSON matching the supplied draft structure. Improve natural SEO wording without keyword stuffing. Preserve every supplied factual attribute. Never invent brands, prices, lens technology, UV ratings, medical benefits, materials, stock or specifications. Keep missingInformation and unverified FAQs explicit. Product language is English; use Nepal context naturally. Do not add Nepali transliterations to titles.`;
  const response = await engine.chat.completions.create({
    messages: [
      { role: "system", content: system },
      { role: "user", content: `Improve this product draft. Keep its structure and output JSON only:\n${JSON.stringify(draft)}` }
    ],
    temperature: 0.25,
    max_tokens: 1100,
    response_format: { type: "json_object" }
  });
  const content = response.choices?.[0]?.message?.content;
  if (!content) throw new Error("The browser model returned an empty response.");
  const parsed = JSON.parse(content) as ProductDraft;
  if (!parsed.name || !parsed.category || !parsed.seo?.title || !parsed.desc) throw new Error("The model response did not pass product validation.");
  return { ...draft, ...parsed, status: "draft", missingInformation: [...new Set([...(draft.missingInformation || []), ...(parsed.missingInformation || [])])] };
}

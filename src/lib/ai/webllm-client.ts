"use client";
import type { ProductDraft } from "./local-generator";
type Engine = { chat: { completions: { create: (options: Record<string, unknown>) => Promise<{ choices?: { message?: { content?: string } }[] }> } } };
type WebLLMModule = { CreateMLCEngine: (model: string, options?: Record<string, unknown>) => Promise<Engine> };
const MODEL_ID = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
let enginePromise: Promise<Engine> | null = null;
export function isWebGPUAvailable() { return typeof navigator !== "undefined" && "gpu" in navigator; }
export async function loadBrowserModel(onProgress?: (text: string) => void) {
  if (!isWebGPUAvailable()) throw new Error("WebGPU is unavailable in this browser. The local SEO assistant is still available.");
  if (!enginePromise) {
    enginePromise = (async () => {
      // Runtime code is fetched only after the admin explicitly enables browser AI; model inference remains on-device.
      const moduleUrl = "https://esm.sh/@mlc-ai/web-llm@0.2.79";
      const webllm = await import(/* webpackIgnore: true */ moduleUrl) as unknown as WebLLMModule;
      return webllm.CreateMLCEngine(MODEL_ID, { initProgressCallback: (report: { text?: string }) => onProgress?.(report.text || "Loading model…") });
    })().catch((error) => { enginePromise = null; throw error; });
  }
  return enginePromise;
}
export async function improveProductDraft(engine: Engine, draft: ProductDraft): Promise<ProductDraft> {
  const system = "You write ecommerce product content for New Optic Corner in Nepal. Return only valid JSON. Preserve supplied facts. Never invent brands, prices, lens technology, UV ratings, medical benefits, stock, material or specifications. Keep missingInformation and unverified FAQs explicit. Avoid keyword stuffing and use Nepal context naturally.";
  const response = await engine.chat.completions.create({
    messages: [{ role: "system", content: system }, { role: "user", content: `Improve this product draft. Preserve the exact schema and output JSON only:\n${JSON.stringify(draft)}` }],
    temperature: 0.2, max_tokens: 1100, response_format: { type: "json_object" }
  });
  const content = response.choices?.[0]?.message?.content;
  if (!content) throw new Error("The browser model returned an empty response.");
  const parsed = JSON.parse(content) as ProductDraft;
  if (!parsed.name || !parsed.category || !parsed.seo?.title || !parsed.desc) throw new Error("The generated content failed validation.");
  return { ...draft, ...parsed, status: "draft", missingInformation: [...new Set([...(draft.missingInformation || []), ...(parsed.missingInformation || [])])] };
}

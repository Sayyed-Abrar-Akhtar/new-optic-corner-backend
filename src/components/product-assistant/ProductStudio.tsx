"use client";

import { useMemo, useState } from "react";
import { Bot, Sparkles, Search, PackagePlus, RefreshCw, Cpu, CheckCircle2, AlertCircle } from "lucide-react";
import { detectCategory, findKeywordSuggestions, generateLocalDraft, type ProductCategory, type ProductDraft } from "@/lib/ai/local-generator";
import { improveProductDraft, isWebGPUAvailable, loadBrowserModel } from "@/lib/ai/webllm-client";
import productTemplates from "@/data/catalogue/product-templates.json";

type ProductRecord = { id: string; name: string; category?: string; price: number; image?: string; desc?: string };
type Message = { role: "assistant" | "user"; text: string };

const inputClass = "noc-field w-full rounded-xl px-3 py-2.5 text-sm outline-none";
const buttonClass = "rounded-xl border border-[var(--noc-border)] bg-[var(--noc-surface)] px-3 py-2 text-sm font-semibold text-[var(--noc-ink)] hover:border-[var(--noc-brand)] hover:text-[var(--noc-brand)] transition-colors";

export default function ProductStudio({ products, onSaved }: { products: ProductRecord[]; onSaved: () => void }) {
  const [mode, setMode] = useState<"new" | "existing" | null>(null);
  const [task, setTask] = useState<"seo" | "full" | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [savedDraftId, setSavedDraftId] = useState("");
  const [sourceProductId, setSourceProductId] = useState("");
  const [input, setInput] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "I can create a new product draft or improve an existing listing. I’ll reuse known catalogue data and only ask you to confirm facts that cannot be inferred safely." }]);
  const [engine, setEngine] = useState<Awaited<ReturnType<typeof loadBrowserModel>> | null>(null);
  const [modelStatus, setModelStatus] = useState("Local SEO assistant ready");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const imageMatches = useMemo(() => draft ? products.filter((p) => p.category === draft.category && p.image && /^https?:/i.test(p.image)).slice(0, 4) : [], [products, draft]);

  const matches = useMemo(() => {
    const q = input.toLowerCase().trim();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)).slice(0, 8);
  }, [products, input]);

  async function enableBrowserAI() {
    setBusy(true); setError(""); setModelStatus("Downloading and preparing browser model…");
    try {
      const loaded = await loadBrowserModel((text) => setModelStatus(text));
      setEngine(loaded); setModelStatus("Browser AI ready");
    } catch (e) {
      setEngine(null); setModelStatus("Local fallback active");
      setError(e instanceof Error ? e.message : "Browser AI could not start. Local mode remains available.");
    } finally { setBusy(false); }
  }

  async function prepareDraft(text: string, category?: ProductCategory) {
    setBusy(true); setError(""); setSaved(false); setSavedDraftId("");
    try {
      let next = generateLocalDraft(text, category);
      const keywords = findKeywordSuggestions(next.category, text);
      next.seo.secondaryKeywords = [...new Set([...next.seo.secondaryKeywords, ...keywords.slice(0, 5).map((item) => item.keyword)])];
      if (engine) {
        try { next = await improveProductDraft(engine, next); }
        catch { setModelStatus("AI generation failed; local draft retained"); }
      }
      setDraft(next);
      setMessages((current) => [...current, { role: "user", text }, { role: "assistant", text: `Prepared a ${next.category} draft. I found ${products.filter((p) => p.category === next.category && p.name.toLowerCase().includes(text.split(" ")[0]?.toLowerCase() || "___")).length} possible related listings. Review the preview and confirm any missing specifications.` }]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not prepare draft."); }
    finally { setBusy(false); }
  }

  async function improveExisting() {
    const product = products.find((item) => item.id === selectedId);
    if (!product) return;
    const category = (["sunglasses", "powerglasses", "bluecut", "contactlens"] as string[]).includes(product.category || "") ? product.category as ProductCategory : detectCategory(product.name);
    const existingText = [product.name, product.desc || "", `NPR ${product.price}`].join(". ");
    await prepareDraft(existingText, category);
    setMessages((current) => [...current, { role: "assistant", text: `I used “${product.name}” as the source. This creates a proposed revision; the existing listing will not be overwritten.` }]);
  }

  async function uploadDraftImage(file: File) {
    setUploadingImage(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: form, credentials: "same-origin" });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Image upload failed.");
      setDraft((current) => current ? { ...current, image: data.url } : current);
    } catch (e) { setError(e instanceof Error ? e.message : "Image upload failed."); }
    finally { setUploadingImage(false); }
  }

  async function saveDraft() {
    if (!draft) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/products", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ ...draft, price: draft.price, image: draft.image || "👓", desc: draft.desc, status: "draft", seo: draft.seo, faqs: draft.faqs, features: draft.features, gender: draft.gender, material: draft.material, frameColour: draft.frameColour, sourceProductId: sourceProductId || undefined })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save draft.");
      setSaved(true); setSavedDraftId(data.product?.id || ""); onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save draft."); }
    finally { setBusy(false); }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl font-black">AI Product Studio</h2><p className="mt-1 text-sm text-[var(--noc-muted)]">Create and optimise product listings with Nepal-focused SEO.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><Cpu className="mr-1 inline h-3.5 w-3.5"/>{modelStatus}</span>
          <button className={buttonClass} disabled={busy || !isWebGPUAvailable()} onClick={enableBrowserAI}>{busy ? "Loading…" : engine ? "Browser AI enabled" : "Enable browser AI"}</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4 noc-surface rounded-2xl p-5">
          <div className="flex items-center gap-2"><Bot className="h-5 w-5 text-[var(--noc-brand)]"/><h3 className="font-bold">Product assistant</h3></div>
          <div className="space-y-2 noc-surface-muted rounded-xl p-3 text-sm">
            {messages.slice(-5).map((message, index) => <div key={index} className={message.role === "user" ? "ml-6 rounded-xl bg-[var(--noc-brand)] p-3 text-white" : "mr-4 noc-surface-muted rounded-xl p-3 text-[var(--noc-ink)]"}>{message.text}</div>)}
          </div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--noc-muted)]">What do you want to do?</p>
          <div className="grid grid-cols-2 gap-2">
            <button className={mode === "new" ? "rounded-xl border-2 border-[var(--noc-brand)] bg-[color-mix(in_srgb,var(--noc-brand)_10%,var(--noc-surface))] p-3 text-left" : buttonClass + " p-3 text-left"} onClick={() => { setMode("new"); setTask(null); setSelectedCategory(null); setSourceProductId(""); }}><PackagePlus className="mb-1 h-5 w-5"/><b className="block">New product</b><small>Create a new draft</small></button>
            <button className={mode === "existing" ? "rounded-xl border-2 border-[var(--noc-brand)] bg-[color-mix(in_srgb,var(--noc-brand)_10%,var(--noc-surface))] p-3 text-left" : buttonClass + " p-3 text-left"} onClick={() => { setMode("existing"); setTask(null); }}><RefreshCw className="mb-1 h-5 w-5"/><b className="block">Existing product</b><small>Improve a listing</small></button>
          </div>

          {mode === "new" && <>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--noc-muted)]">Product type</p>
            <div className="grid grid-cols-2 gap-2">
              {([["sunglasses","Sunglasses"],["powerglasses","Power glasses"],["bluecut","Blue-cut glasses"],["contactlens","Contact lenses"]] as [ProductCategory,string][]).map(([value,label]) => <button key={value} className={selectedCategory === value ? "rounded-xl border-2 border-[var(--noc-brand)] bg-[color-mix(in_srgb,var(--noc-brand)_10%,var(--noc-surface))] px-3 py-2 text-sm font-semibold text-[var(--noc-brand)]" : buttonClass} onClick={() => setSelectedCategory(value)}>{label}{selectedCategory === value ? " ✓" : ""}</button>)}
            </div>
            <select className={inputClass} value={selectedTemplateId} onChange={(e) => { const template = productTemplates.templates.find((item) => item.id === e.target.value); setSelectedTemplateId(e.target.value); if (template) { setSelectedCategory(template.category as ProductCategory); setInput([template.name, template.gender, template.shape, template.material].filter(Boolean).join(" ")); } }}><option value="">Start from a common style template (optional)…</option>{productTemplates.templates.filter((item) => !selectedCategory || item.category === selectedCategory).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <textarea className={inputClass + " min-h-28"} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Describe it naturally: Men's black rectangular blue-cut frame, lightweight, NPR 1500…"/>
            <button disabled={busy || !input.trim()} onClick={() => prepareDraft(input, selectedCategory || undefined)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--noc-brand)] px-4 py-3 font-bold text-white disabled:opacity-50"><Sparkles className="h-4 w-4"/>Generate product draft</button>
          </>}

          {mode === "existing" && <>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--noc-muted)]">Find a product</p>
            <input className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search product name or category"/>
            <select className={inputClass} value={selectedId} onChange={(e) => setSelectedId(e.target.value)}><option value="">Select a product…</option>{matches.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.category}</option>)}</select>
            <div className="grid grid-cols-2 gap-2">
              <button className={buttonClass} onClick={() => setTask("seo")}>SEO improvement</button>
              <button className={buttonClass} onClick={() => setTask("full")}>Full improvement</button>
            </div>
            <button disabled={!selectedId || !task || busy} onClick={improveExisting} className="w-full rounded-xl bg-[var(--noc-brand)] px-4 py-3 font-bold text-white disabled:opacity-50"><Search className="mr-2 inline h-4 w-4"/>Analyse selected product</button>
          </>}
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mr-1 inline h-4 w-4"/>{error}</p>}
        </div>

        <div className="space-y-4 noc-surface rounded-2xl p-5">
          <div className="flex items-center justify-between"><h3 className="font-bold">Draft preview</h3>{draft && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">Unpublished draft</span>}</div>
          {!draft ? <div className="flex min-h-64 flex-col items-center justify-center text-center text-[var(--noc-muted)]"><Sparkles className="mb-3 h-8 w-8"/><p className="font-semibold">Your product preview will appear here</p><p className="mt-1 text-xs">Choose New or Existing product to begin.</p></div> : <>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Product title</label><input className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}/></div>
            <div className="grid grid-cols-2 gap-3"><div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Category</label><input className={inputClass} value={draft.category} readOnly/></div><div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Price (NPR)</label><input className={inputClass} type="number" value={draft.price ?? ""} onChange={(e) => setDraft({ ...draft, price: e.target.value ? Number(e.target.value) : undefined })}/></div></div>
            {imageMatches.length > 0 && <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Matching images already in catalogue</label><div className="flex flex-wrap gap-2">{imageMatches.map((item) => <button key={item.id} type="button" onClick={() => setDraft({ ...draft, image: item.image })} className={draft.image === item.image ? "rounded-lg border-2 border-[var(--noc-brand)] p-1" : "rounded-lg border border-[var(--noc-border)] p-1"}><img src={item.image} alt={item.name} className="h-16 w-20 rounded object-cover"/><span className="block max-w-20 truncate text-[10px]">{item.name}</span></button>)}</div></div>}
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Product image</label><input type="file" accept="image/*" disabled={uploadingImage} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadDraftImage(file); }} className="w-full rounded-xl border border-[var(--noc-border)] p-2 text-xs"/>{uploadingImage && <p className="mt-1 text-xs text-[var(--noc-brand)]">Uploading image…</p>}{draft.image && /^https?:/i.test(draft.image) && <img src={draft.image} alt={draft.name} className="mt-2 h-32 w-40 rounded-xl object-cover"/>}</div>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Product description</label><textarea className={inputClass + " min-h-28"} value={draft.desc} onChange={(e) => setDraft({ ...draft, desc: e.target.value })}/></div>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">SEO title</label><input className={inputClass} value={draft.seo.title} onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, title: e.target.value } })}/></div>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Meta description</label><textarea className={inputClass} value={draft.seo.metaDescription} onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}/></div>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">Keywords</label><p className="noc-surface-muted rounded-lg p-3 text-xs text-[var(--noc-ink-soft)]">{[draft.seo.primaryKeyword, ...draft.seo.secondaryKeywords].join(" · ")}</p></div>
            <div><label className="mb-1 block text-xs font-bold text-[var(--noc-muted)]">FAQs</label><div className="space-y-2">{draft.faqs.map((faq, index) => <div key={index} className="noc-surface-muted rounded-lg p-3 text-sm text-[var(--noc-ink)]"><b>{faq.question}</b><p className="mt-1 text-xs text-[var(--noc-ink-soft)]">{faq.answer}</p><span className={faq.verified ? "text-emerald-700" : "text-amber-700"}>{faq.verified ? "Verified" : "Needs product confirmation"}</span></div>)}</div></div>
            {draft.missingInformation.length > 0 && <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><b>Still needs confirmation:</b> {draft.missingInformation.join(", ")}</div>}
            <button disabled={busy || saved} onClick={saveDraft} className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white disabled:opacity-50">{saved ? <><CheckCircle2 className="mr-2 inline h-4 w-4"/>Draft saved</> : "Save as unpublished product draft"}</button>
            {savedDraftId && <button disabled={busy || !draft.price || draft.price <= 0 || !draft.image || !/^https?:/i.test(draft.image)} onClick={async () => { setBusy(true); try { const response = await fetch(`/api/products/${savedDraftId}/publish`, { method: "POST", credentials: "same-origin" }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Publish failed"); setModelStatus("Product published"); onSaved(); } catch (e) { setError(e instanceof Error ? e.message : "Publish failed"); } finally { setBusy(false); } }} className="w-full rounded-xl border border-emerald-600 px-4 py-3 font-bold text-emerald-700 disabled:opacity-50">Approve and publish product</button>}
          </>}
        </div>
      </div>
    </section>
  );
}

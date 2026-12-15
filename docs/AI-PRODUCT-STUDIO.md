# AI Product Studio

## Architecture
- Browser-first inference through WebLLM and WebGPU. The Qwen2.5 1.5B quantized model is loaded only after an admin explicitly selects Enable browser AI.
- WebLLM runtime JavaScript is fetched from esm.sh on demand; model weights are downloaded by the browser runtime. Inference runs on the administrator's device. There is no New Optic Corner AI inference API and no API key.
- If WebGPU is absent, the runtime cannot load, or inference fails, the deterministic local generator continues using the versioned JSON keyword libraries.
- Product matching, authentication, validation, persistence and publishing remain server-side.

## Admin workflow
1. Open AI Product Studio from the admin control desk.
2. Choose New product or Existing product.
3. Select a category or optional style template, then describe the product naturally.
4. Review generated title, description, meta description, keyword suggestions and FAQs.
5. Save as an unpublished draft. Add or confirm the real price and image.
6. Select Approve and publish product when complete.
7. For existing products, approval applies the proposed revision to the original listing and removes the temporary revision draft. Existing listings are not changed before approval.

## Catalogue templates
src/data/catalogue/product-templates.json contains 32 evergreen and trend-led style templates across sunglasses, power glasses, blue-cut glasses and contact lenses. These are product-creation starting points only, not stock records, brands, supplier SKUs, live inventory or verified technical specifications. Do not run them as sellable products.

## SEO library
src/data/seo/ contains Nepal market modifiers, English/Nepali/Romanised Nepali synonyms, category keywords, FAQ topics and claim rules. Keyword volume is deliberately not fabricated. Entries marked as suggested must be validated against Search Console, Trends or a keyword research source before treating them as measured demand.

## Product safety
- Price is optional on drafts, but required before publishing.
- UV ratings, polarization, coatings, lens filter properties, contact lens powers/dimensions, expiry and medical claims must be confirmed from supplier/product data.
- FAQ answers that need product-specific facts remain marked unverified.
- Public GET /api/products excludes drafts. Admin GET /api/products?includeDrafts=1 requires the admin session.
- Publishing is authenticated and validates required product fields.

## Browser support and fallback
WebGPU support varies by browser, OS and device. The first model download may be large and local storage can be cleared. If browser inference is unavailable or too slow, use the local SEO assistant; product creation and draft persistence remain available.
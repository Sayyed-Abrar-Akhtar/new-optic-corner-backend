import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product, { type IProduct } from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

const CATEGORIES = ["sunglasses", "powerglasses", "contactlens", "bluecut"] as const;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const includeDrafts = searchParams.get("includeDrafts") === "1";
    if (includeDrafts && !verifyAdminRequest(request)) return adminUnauthorized();
    if (category && !CATEGORIES.includes(category as typeof CATEGORIES[number])) {
      return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
    }
    await connectToDatabase();
    const filter: { category?: IProduct["category"]; status?: { $ne: IProduct["status"] } } = {};
    if (category) filter.category = category as IProduct["category"];
    if (!includeDrafts) filter.status = { $ne: "draft" };
    const dbProducts = await Product.find(filter).sort({ createdAt: -1 }).lean();
    const mapped = dbProducts.map((p) => ({
      id: p._id.toString(), name: p.name, category: p.category, price: p.price, tag: p.tag,
      image: p.image, desc: p.desc, shape: p.shape, duration: p.duration, lensType: p.lensType,
      gender: p.gender, material: p.material, frameColour: p.frameColour, features: p.features,
      status: p.status || "published", seo: p.seo, faqs: p.faqs
    }));
    return NextResponse.json({ products: mapped }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET products error:", error);
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!verifyAdminRequest(request)) return adminUnauthorized();
  try {
    await connectToDatabase();
    const body = await request.json();
    const { name, category, price, tag, image, desc, shape, duration, lensType, gender, material, frameColour, features, seo, faqs, sourceProductId } = body;
    const status = body.status === "draft" ? "draft" : "published";
    if (!name?.trim() || !CATEGORIES.includes(category) || !desc?.trim() || (status === "published" && !(Number(price) > 0))) {
      return NextResponse.json({ error: "A name, valid category and description are required. Published products also need a price greater than zero." }, { status: 400 });
    }
    const newProduct = await Product.create({
      name: name.trim(), category, ...(Number.isFinite(Number(price)) && Number(price) > 0 ? { price: Number(price) } : {}),
      tag, image: image || "👓", desc: desc.trim(), shape, duration, lensType, gender, material, frameColour,
      features: Array.isArray(features) ? features.filter((value: unknown) => typeof value === "string").slice(0, 30) : [],
      status, sourceProductId: status === "draft" && sourceProductId ? sourceProductId : undefined,
      seo: seo && typeof seo === "object" ? seo : undefined,
      faqs: Array.isArray(faqs) ? faqs.slice(0, 12) : []
    });
    return NextResponse.json({ success: true, product: { id: newProduct._id.toString(), name: newProduct.name, category: newProduct.category, price: newProduct.price, status: newProduct.status } }, { status: 201 });
  } catch (error) {
    console.error("POST products error:", error);
    return NextResponse.json({ error: "Unable to save product." }, { status: 500 });
  }
}

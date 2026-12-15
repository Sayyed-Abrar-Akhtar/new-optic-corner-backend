import { NextResponse } from "next/server";
import type { FilterQuery } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Product, { IProduct } from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

const CATEGORIES = ["sunglasses", "powerglasses", "contactlens", "bluecut"] as const;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    if (category && !CATEGORIES.includes(category as typeof CATEGORIES[number])) {
      return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
    }

    await connectToDatabase();
    const filter: FilterQuery<IProduct> = {};
    if (category) filter.category = category as IProduct["category"];
    const dbProducts = await Product.find(filter).sort({ createdAt: -1 }).lean();

    // Map Mongoose documents to standard serializable objects
    const mapped = dbProducts.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      category: p.category,
      price: p.price,
      tag: p.tag,
      image: p.image,
      desc: p.desc,
      shape: p.shape,
      duration: p.duration,
      lensType: p.lensType,
    }));

    return NextResponse.json(
      { products: mapped },
      { headers: { "Cache-Control": "no-store" } }
    );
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

    const { name, category, price, tag, image, desc, shape, duration, lensType } = body;

    if (!name || !category || !price || !desc) {
      return NextResponse.json(
        { error: "Required fields name, category, price, or desc are missing." },
        { status: 400 }
      );
    }

    const newProduct = await Product.create({
      name,
      category,
      price,
      tag,
      image: image || "https://images.unsplash.com/photo-1591076482161-42ce6da69f67",
      desc,
      shape,
      duration,
      lensType,
    });

    return NextResponse.json({
      success: true,
      product: {
        id: newProduct._id.toString(),
        name: newProduct.name,
        category: newProduct.category,
        price: newProduct.price,
      },
    });
  } catch (error) {
    console.error("POST products error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

export async function GET(request: Request) {
  if (!verifyAdminRequest(request)) return adminUnauthorized();
  try {
    await connectToDatabase();
    const drafts = await Product.find({ status: "draft" }).sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ drafts: drafts.map((p) => ({ id: p._id.toString(), name: p.name, category: p.category, price: p.price, seo: p.seo, updatedAt: p.updatedAt })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET product drafts error:", error);
    return NextResponse.json({ error: "Unable to load drafts." }, { status: 500 });
  }
}

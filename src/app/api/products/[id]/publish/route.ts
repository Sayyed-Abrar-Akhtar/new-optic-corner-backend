import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

type Context = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Context) {
  if (!verifyAdminRequest(request)) return adminUnauthorized();
  try {
    const { id } = await params;
    await connectToDatabase();
    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    if (!(Number(product.price) > 0)) return NextResponse.json({ error: "Add a valid price before publishing." }, { status: 400 });
    if (!product.name || !product.desc || !product.image) return NextResponse.json({ error: "Complete the title, description and image before publishing." }, { status: 400 });
    product.status = "published";
    await product.save();
    return NextResponse.json({ success: true, status: product.status, id: product._id.toString() });
  } catch (error) {
    console.error("Publish product error:", error);
    return NextResponse.json({ error: "Unable to publish product." }, { status: 500 });
  }
}

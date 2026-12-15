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
    const draft = await Product.findById(id);
    if (!draft || draft.status !== "draft") return NextResponse.json({ error: "Product draft not found." }, { status: 404 });
    if (!(Number(draft.price) > 0)) return NextResponse.json({ error: "Add a valid price before publishing." }, { status: 400 });
    if (!draft.name || !draft.desc || !draft.image || !/^https?:/i.test(draft.image)) return NextResponse.json({ error: "Add a real product image URL before publishing." }, { status: 400 });

    if (draft.sourceProductId) {
      const original = await Product.findById(draft.sourceProductId);
      if (!original) return NextResponse.json({ error: "The original product no longer exists." }, { status: 404 });
      for (const key of ["name", "category", "price", "tag", "image", "desc", "shape", "duration", "lensType", "gender", "material", "frameColour", "features", "seo", "faqs"] as const) {
        const value = draft.get(key);
        if (value !== undefined) original.set(key, value);
      }
      original.status = "published";
      await original.save();
      await draft.deleteOne();
      return NextResponse.json({ success: true, status: "published", id: original._id.toString(), updatedExisting: true });
    }

    draft.status = "published";
    await draft.save();
    return NextResponse.json({ success: true, status: draft.status, id: draft._id.toString(), updatedExisting: false });
  } catch (error) {
    console.error("Publish product error:", error);
    return NextResponse.json({ error: "Unable to publish product." }, { status: 500 });
  }
}

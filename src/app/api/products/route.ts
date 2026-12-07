import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

// Mock fallbacks in case database is in transit state or local mode
const fallbackProducts = [
  {
    id: "sunglasses-1",
    name: "Classic Sunglasses",
    category: "sunglasses",
    price: 850,
    tag: "newin",
    image: "🕶️",
    desc: "UV protected premium finish black aviators with durable metallic frame.",
  },
  {
    id: "power-glasses-1",
    name: "Acetate Power Frame",
    category: "powerglasses",
    price: 850,
    tag: "newin",
    image: "👓",
    desc: "Lightweight flexible arms with custom frame structure.",
  },
];

export async function GET() {
  try {
    await connectToDatabase();
    const dbProducts = await Product.find({}).sort({ createdAt: -1 });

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

    // Merge with defaults for seamless out-of-the-box experience
    return NextResponse.json({ products: [...mapped, ...fallbackProducts] });
  } catch (error) {
    console.error("GET products error, returning defaults:", error);
    return NextResponse.json({ products: fallbackProducts });
  }
}

export async function POST(request: Request) {\n  if (!verifyAdminRequest(request)) return adminUnauthorized();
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

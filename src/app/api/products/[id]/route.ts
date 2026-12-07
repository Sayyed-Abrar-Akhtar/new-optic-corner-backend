import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function DELETE(request: Request, { params }: RouteParams) {\n  if (!verifyAdminRequest(request)) return adminUnauthorized();
  try {
    await connectToDatabase();
    
    // Await params since params is a Promise in Next.js 15+!
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Product ID parameter is missing." },
        { status: 400 }
      );
    }

    const deletedProduct = await Product.findByIdAndDelete(id);

    if (!deletedProduct) {
      return NextResponse.json(
        { error: "Product frame not found inside database inventory." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product frame deleted successfully from database inventory.",
    });
  } catch (error) {
    console.error("DELETE product error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

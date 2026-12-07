import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import cloudinary from "@/lib/cloudinary";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(request)) return adminUnauthorized();

  try {
    const { id } = await params;
    await connectToDatabase();
    const order = await Order.findOne({ orderId: id }).select("prescriptionPublicId prescriptionResourceType prescriptionFormat");
    if (!order?.prescriptionPublicId || !order.prescriptionFormat) {
      return NextResponse.json({ error: "Private prescription file not found." }, { status: 404 });
    }

    const signedUrl = cloudinary.utils.private_download_url(
      order.prescriptionPublicId,
      order.prescriptionFormat,
      {
        resource_type: order.prescriptionResourceType || "image",
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 300,
      }
    );

    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    console.error("Private prescription delivery error:", error);
    return NextResponse.json({ error: "Unable to open prescription file." }, { status: 500 });
  }
}
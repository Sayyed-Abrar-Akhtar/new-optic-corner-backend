import { NextResponse } from "next/server";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";

export async function POST(request: Request) {\n  if (!verifyAdminRequest(request)) return adminUnauthorized();
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file was selected for upload." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Call Cloudinary stream upload helper
    const uploadResult = await uploadToCloudinary(buffer, "new-optic-corner-frames");

    return NextResponse.json({
      success: true,
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
    });
  } catch (error) {
    console.error("Cloudinary upload api route error:", error);
    return NextResponse.json(
      { error: "Internal Server Error during upload process." },
      { status: 500 }
    );
  }
}

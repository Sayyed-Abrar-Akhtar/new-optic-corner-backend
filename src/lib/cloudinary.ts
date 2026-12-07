import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

type UploadOptions = { access?: "public" | "authenticated" };
type UploadResult = { secure_url: string; public_id: string; resource_type: string };

export async function uploadToCloudinary(
  buffer: Buffer,
  folder: string = "new-optic-corner",
  options: UploadOptions = {}
): Promise<UploadResult> {
  const configured = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
  if (!configured) {
    throw new Error("Cloudinary credentials are required for real asset storage.");
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
        type: options.access === "authenticated" ? "authenticated" : "upload",
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary upload failed: no result returned."));
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          resource_type: result.resource_type,
        });
      }
    );
    uploadStream.end(buffer);
  });
}

export default cloudinary;
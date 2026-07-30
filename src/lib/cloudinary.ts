import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "new-optic-corner-abdul",
  api_key: process.env.CLOUDINARY_API_KEY || "dummy-key",
  api_secret: process.env.CLOUDINARY_API_SECRET || "dummy-secret",
});

export async function uploadToCloudinary(
  buffer: Buffer,
  folder: string = "new-optic-corner"
): Promise<{ secure_url: string; public_id: string }> {
  // If credentials are left as dummy, fallback to simulated storage to prevent blocking development
  if (
    !process.env.CLOUDINARY_API_KEY ||
    process.env.CLOUDINARY_API_KEY === "dummy-key"
  ) {
    console.warn("Cloudinary keys not provided, mocking upload success.");
    return {
      secure_url: `https://res.cloudinary.com/new-optic-corner-abdul/image/upload/mocked-upload-${Date.now()}.jpg`,
      public_id: `mocked-${Date.now()}`,
    };
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (!result) {
          return reject(new Error("Cloudinary upload failed: no result returned."));
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

export default cloudinary;

import { CloudinaryStorage } from "multer-storage-cloudinary";
import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "Clothography_Development",
    allowedFormat: ["png", "jpg", "jpeg", "webp"],
    // random suffix: two admins uploading "shirt.jpg" in the same millisecond
    // would otherwise generate an identical public_id and overwrite each other.
    public_id: (req, file) =>
      `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.originalname}`,
  },
});

export { cloudinary, storage };

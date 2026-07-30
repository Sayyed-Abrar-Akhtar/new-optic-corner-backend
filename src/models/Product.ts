import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProduct extends Document {
  name: string;
  category: "sunglasses" | "powerglasses" | "contactlens" | "bluecut";
  price: number;
  tag?: string;
  image: string; // Image URL (local or Cloudinary)
  desc: string;
  shape?: string;
  duration?: string;
  lensType?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema: Schema<IProduct> = new Schema(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ["sunglasses", "powerglasses", "contactlens", "bluecut"],
    },
    price: { type: Number, required: true },
    tag: { type: String },
    image: { type: String, required: true },
    desc: { type: String, required: true },
    shape: { type: String },
    duration: { type: String },
    lensType: { type: String },
  },
  {
    timestamps: true,
  }
);

// Prevent mongoose from compiling the model multiple times
const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

export default Product;

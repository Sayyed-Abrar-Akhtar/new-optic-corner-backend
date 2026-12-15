import mongoose, { Schema, Document, Model } from "mongoose";

export type ProductCategory = "sunglasses" | "powerglasses" | "contactlens" | "bluecut";
export interface IProduct extends Document {
  name: string; category: ProductCategory; price?: number; tag?: string; image: string; desc: string;
  shape?: string; duration?: string; lensType?: string; gender?: string; material?: string; frameColour?: string;
  features?: string[]; sourceProductId?: mongoose.Types.ObjectId; status: "draft" | "published";
  seo?: { title?: string; metaDescription?: string; slug?: string; primaryKeyword?: string; secondaryKeywords?: string[]; language?: string };
  faqs?: { question: string; answer: string; verified: boolean }[];
  createdAt: Date; updatedAt: Date;
}
const ProductSchema: Schema<IProduct> = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, enum: ["sunglasses", "powerglasses", "contactlens", "bluecut"] },
  price: { type: Number, min: 0, required: function(this: IProduct) { return this.status !== "draft"; } },
  tag: { type: String },
  image: { type: String, default: "👓" },
  desc: { type: String, required: true },
  shape: { type: String }, duration: { type: String }, lensType: { type: String },
  gender: { type: String, enum: ["men", "women", "unisex", "kids"] },
  material: { type: String }, frameColour: { type: String },
  features: [{ type: String }],\n  sourceProductId: { type: Schema.Types.ObjectId, ref: "Product" },
  status: { type: String, enum: ["draft", "published"], default: "published", index: true },
  seo: {
    title: String, metaDescription: String, slug: String, primaryKeyword: String,
    secondaryKeywords: [String], language: { type: String, default: "en" }
  },
  faqs: [{ question: String, answer: String, verified: { type: Boolean, default: false } }]
}, { timestamps: true });
const Product: Model<IProduct> = mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
export default Product;

import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrder extends Document {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  prescriptionMethod: "upload" | "manual" | "none";
  prescriptionFileUrl?: string;
  prescriptionPublicId?: string;
  prescriptionResourceType?: string;
  prescriptionFormat?: string;
  manualValues?: {
    odSph?: string;
    odCyl?: string;
    odAxis?: string;
    odAdd?: string;
    osSph?: string;
    osCyl?: string;
    osAxis?: string;
    osAdd?: string;
    pd?: string;
  };
  cartItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    category?: string;
    image?: string;
  }>;
  additionalNotes?: string;
  status: "pending" | "confirmed" | "dispatched" | "delivered" | "cancelled" | "processing" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema: Schema<IOrder> = new Schema(
  {
    orderId: { type: String, required: true, unique: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    customerEmail: { type: String },
    deliveryAddress: { type: String, required: true },
    prescriptionMethod: {
      type: String,
      required: true,
      enum: ["upload", "manual", "none"],
    },
    prescriptionFileUrl: { type: String },
    prescriptionPublicId: { type: String },
    prescriptionResourceType: { type: String, enum: ["image", "raw", "video"] },
    prescriptionFormat: { type: String },
    manualValues: {
      odSph: { type: String },
      odCyl: { type: String },
      odAxis: { type: String },
      odAdd: { type: String },
      osSph: { type: String },
      osCyl: { type: String },
      osAxis: { type: String },
      osAdd: { type: String },
      pd: { type: String },
    },
    cartItems: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        category: { type: String },
        image: { type: String },
      },
    ],
    additionalNotes: { type: String },
    status: {
      type: String,
      required: true,
      enum: ["pending", "confirmed", "dispatched", "delivered", "cancelled", "processing", "completed"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;

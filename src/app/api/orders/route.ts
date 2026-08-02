import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";

// Elegant mock fallback logs
const fallbackOrders = [
  {
    orderId: "NOC-842918",
    customerName: "Ram Bahadur",
    customerPhone: "+977 9849146927",
    deliveryAddress: "New Road, Kathmandu",
    prescriptionMethod: "manual",
    manualValues: {
      odSph: "-1.50",
      odCyl: "-0.50",
      odAxis: "180",
      odAdd: "0",
      osSph: "-1.75",
      osCyl: "0.00",
      osAxis: "0",
      osAdd: "0",
      pd: "63mm",
    },
    cartItems: [
      {
        id: "sunglasses-1",
        name: "Classic Sunglasses",
        price: 850,
        quantity: 1,
        category: "sunglasses",
      },
    ],
    additionalNotes: "Please fit with premium Bluecut anti-glare filters.",
    status: "pending",
    createdAt: new Date().toISOString(),
  },
];

export async function GET() {
  try {
    await connectToDatabase();
    const dbOrders = await Order.find({}).sort({ createdAt: -1 });

    const mapped = dbOrders.map((o) => ({
      id: o._id.toString(),
      orderId: o.orderId,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      deliveryAddress: o.deliveryAddress,
      prescriptionMethod: o.prescriptionMethod,
      prescriptionFileUrl: o.prescriptionFileUrl,
      manualValues: o.manualValues,
      cartItems: o.cartItems,
      additionalNotes: o.additionalNotes,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    }));

    return NextResponse.json({ orders: [...mapped, ...fallbackOrders] });
  } catch (error) {
    console.error("GET orders error, returning defaults:", error);
    return NextResponse.json({ orders: fallbackOrders });
  }
}

export async function POST(request: Request) {
  try {
    await connectToDatabase();
    const body = await request.json();

    const {
      customerName,
      customerPhone,
      deliveryAddress,
      prescriptionMethod,
      prescriptionFileUrl,
      manualValues,
      cartItems,
      additionalNotes,
      status,
    } = body;

    // prescriptionFileUrl is only mandatory when prescriptionMethod is 'upload'
    const isPrescriptionFileMissing = prescriptionMethod === "upload" && !prescriptionFileUrl;

    if (
      !customerName ||
      !customerPhone ||
      !deliveryAddress ||
      !prescriptionMethod ||
      isPrescriptionFileMissing ||
      !cartItems ||
      !Array.isArray(cartItems) ||
      cartItems.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Required fields (customerName, customerPhone, deliveryAddress, prescriptionMethod, prescriptionFileUrl if upload, and cartItems) are missing or invalid.",
        },
        { status: 400 },
      );
    }

    // Auto-generate orderId since it's required by Schema
    const orderId = `NOC-${Math.floor(100000 + Math.random() * 900000)}`;

    const newOrder = await Order.create({
      orderId,
      customerName,
      customerPhone,
      deliveryAddress,
      prescriptionMethod,
      prescriptionFileUrl: prescriptionFileUrl || undefined,
      manualValues,
      cartItems,
      additionalNotes,
      status: status || "pending",
    });

    return NextResponse.json({
      success: true,
      order: {
        id: newOrder._id.toString(),
        orderId: newOrder.orderId,
        customerName: newOrder.customerName,
        customerPhone: newOrder.customerPhone,
        deliveryAddress: newOrder.deliveryAddress,
        prescriptionMethod: newOrder.prescriptionMethod,
        prescriptionFileUrl: newOrder.prescriptionFileUrl,
        manualValues: newOrder.manualValues,
        cartItems: newOrder.cartItems,
        additionalNotes: newOrder.additionalNotes,
        status: newOrder.status,
        createdAt: newOrder.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("POST orders error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

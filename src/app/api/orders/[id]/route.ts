import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import { verifyAdminRequest, adminUnauthorized } from "@/lib/admin-auth";
import { sendOrderStatusEmail } from "@/lib/notifications";

const ALLOWED_STATUSES = ["confirmed", "dispatched", "delivered", "cancelled"] as const;
type OrderStatus = typeof ALLOWED_STATUSES[number];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(request)) return adminUnauthorized();

  try {
    const { id } = await params;
    const body = await request.json();
    const status = body?.status as OrderStatus;
    if (!id || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid order reference or status." }, { status: 400 });
    }

    await connectToDatabase();
    const order = await Order.findOneAndUpdate(
      { orderId: id },
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    // Email delivery is best-effort; order status remains saved if the email provider is unavailable.
    await sendOrderStatusEmail({
      email: order.customerEmail,
      customerName: order.customerName,
      orderId: order.orderId,
      status,
    });

    return NextResponse.json({ success: true, order: { orderId: order.orderId, status: order.status } });
  } catch (error) {
    console.error("PATCH order status error:", error);
    return NextResponse.json({ error: "Unable to update order status." }, { status: 500 });
  }
}

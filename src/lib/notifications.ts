export async function sendOrderStatusEmail(input: { email?: string; customerName: string; orderId: string; status: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  if (!apiKey || !from || !input.email) return;

  const labels: Record<string, string> = {
    confirmed: "Your order has been confirmed",
    dispatched: "Your order has been dispatched",
    delivered: "Your order has been marked delivered",
    cancelled: "Your order has been cancelled",
  };
  const subject = labels[input.status] || `Order update — ${input.orderId}`;
  const message = labels[input.status] || `Your order status is now ${input.status}.`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: `${subject} | New Optic Corner`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172033"><h2>Hello ${input.customerName.replace(/[&<>"']/g, "")},</h2><p>${message}.</p><p><strong>Order reference:</strong> ${input.orderId}</p><p>Thank you for choosing New Optic Corner.</p></div>`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error("Order status email failed:", response.status, await response.text());
  } catch (error) {
    console.error("Order status email could not be delivered:", error);
  }
}

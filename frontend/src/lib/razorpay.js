import { loadScript } from "@/lib/api";

export async function openRazorpay(order, { user, description }) {
  await loadScript("https://checkout.razorpay.com/v1/checkout.js");
  const key = order.key || order.keyId || order.key_id || process.env.REACT_APP_RAZORPAY_KEY_ID;
  if (!key) throw new Error("Payment is not configured yet. Please try again later.");
  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay({
      key,
      order_id: order.id || order.order_id || order.razorpay_order_id,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "BlipOut",
      description,
      prefill: { contact: user?.phone || user?.mobile || "", email: user?.email || "" },
      theme: { color: "#0F172A" },
      handler: resolve,
      modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
    });
    rz.on("payment.failed", (r) => reject(new Error(r?.error?.description || "Payment failed")));
    rz.open();
  });
}

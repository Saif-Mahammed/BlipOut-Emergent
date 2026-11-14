import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, CreditCard, Smartphone, Banknote, FlaskConical } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useShop, inr } from "@/context/ShopContext";
import { bill } from "@/components/CartSheet";

const PAY = [["upi", "UPI", Smartphone], ["card", "Card", CreditCard], ["cod", "Cash", Banknote]];
const STEPS = ["Order confirmed", "Packed at store", "Rider assigned", "Out for delivery"];

const Tracker = ({ eta }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => Math.min(v + 1, STEPS.length - 1)), 1500);
    return () => clearInterval(t);
  }, []);
  return (
    <div data-testid="order-tracker" className="space-y-4">
      {STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-3">
          <motion.span animate={{ scale: i <= n ? 1 : 0.85 }} className={`grid h-8 w-8 place-items-center rounded-full ${i <= n ? "bg-primary text-white" : "bg-secondary text-muted-foreground"} transition-colors`}>
            {i <= n ? <Check className="h-4 w-4" /> : i + 1}
          </motion.span>
          <span className={`text-sm font-semibold ${i <= n ? "" : "text-muted-foreground"}`}>{s}</span>
        </div>
      ))}
      <p className="rounded-2xl bg-accent p-3 text-sm font-semibold text-accent-foreground">Estimated arrival (simulated): {eta} mins</p>
    </div>
  );
};

export default function CheckoutDialog() {
  const { checkoutOpen, setCheckoutOpen, subtotal, location, clearCart } = useShop();
  const [step, setStep] = useState("details");
  const [pay, setPay] = useState("upi");
  const [addr, setAddr] = useState("");
  const { total } = bill(subtotal);
  const close = (o) => { setCheckoutOpen(o); if (!o) setStep("details"); };
  const place = () => { setStep("track"); clearCart(); };

  return (
    <Dialog open={checkoutOpen} onOpenChange={close}>
      <DialogContent data-testid="checkout-dialog" className="rounded-3xl sm:max-w-md">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
          <FlaskConical className="h-3.5 w-3.5" /> Simulated checkout · no real order or payment
        </span>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{step === "track" ? "Order placed (demo)" : "Checkout"}</DialogTitle>
          <DialogDescription>{step === "track" ? "This is a simulated delivery tracker." : `Delivering to ${location.area}, ${location.city}`}</DialogDescription>
        </DialogHeader>
        {step === "track" ? <Tracker eta={location.eta} /> : (
          <div className="space-y-5">
            <div>
              <label className="text-sm font-semibold">Flat / house & landmark</label>
              <input data-testid="checkout-address-input" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="e.g. 12B, Rose Apartments, near Metro"
                className="mt-2 h-11 w-full rounded-xl border bg-secondary/60 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
            </div>
            <div>
              <label className="text-sm font-semibold">Payment method (demo)</label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {PAY.map(([id, label, Icon]) => (
                  <button key={id} data-testid={`pay-${id}`} onClick={() => setPay(id)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-semibold transition-colors ${pay === id ? "border-primary bg-accent text-accent-foreground" : "hover:bg-secondary"}`}>
                    <Icon className="h-5 w-5" />{label}
                  </button>
                ))}
              </div>
            </div>
            <button data-testid="place-order-btn" disabled={!addr.trim() || !subtotal} onClick={place}
              className="h-12 w-full rounded-full bg-primary font-semibold text-white disabled:opacity-40 transition-opacity">
              Place demo order · {inr(total)}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

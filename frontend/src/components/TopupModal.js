import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useShop } from "@/context/ShopContext";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import { openRazorpay } from "@/lib/razorpay";
import { inr } from "@/lib/normalize";
import { Btn } from "@/components/Primitives";

const AMOUNTS = [100, 200, 500];

export default function TopupModal() {
  const { topupOpen, setTopupOpen, wallet, refreshWallet } = useShop();
  const { user } = useAuth();
  const [amount, setAmount] = useState(200);
  const [busy, setBusy] = useState(false);

  const topup = async () => {
    setBusy(true);
    try {
      const res = await api.topupWallet({ amount });
      const order = res?.razorpay_order || res?.order || res;
      if (order?.id || order?.order_id || order?.razorpay_order_id) {
        const pay = await openRazorpay(order, { user, description: `Wallet top-up ${inr(amount)}` });
        await api.verifyRazorpay({ ...pay, purpose: "wallet_topup", amount });
      }
      await refreshWallet();
      toast.success(`${inr(amount)} added to your wallet`);
      setTopupOpen(false);
    } catch (e) {
      if (e.message !== "Payment cancelled") toast.error(e.response ? errorMessage(e) : e.message);
    }
    setBusy(false);
  };

  return (
    <Dialog open={topupOpen} onOpenChange={setTopupOpen}>
      <DialogContent data-testid="topup-modal" className="rounded-2xl border-slate-200 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">Wallet</DialogTitle>
          <DialogDescription>Current balance <b data-testid="topup-balance" className="font-semibold text-slate-900">{wallet === null ? "—" : inr(wallet)}</b></DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {AMOUNTS.map((a) => (
            <button key={a} data-testid={`topup-amount-${a}`} onClick={() => setAmount(a)}
              className={`h-12 rounded-xl border text-sm font-semibold tabular-nums transition-colors ${amount === a ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"}`}>
              {inr(a)}
            </button>
          ))}
        </div>
        <Btn data-testid="topup-submit-btn" disabled={busy} onClick={topup} className="w-full">{busy ? "Processing…" : `Add ${inr(amount)}`}</Btn>
        <p className="text-center text-[11px] text-slate-400">Secured by Razorpay</p>
      </DialogContent>
    </Dialog>
  );
}

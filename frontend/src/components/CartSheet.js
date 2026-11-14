import { ShoppingBag, Zap, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useShop, inr, FREE_DELIVERY_AT } from "@/context/ShopContext";
import { QtyControl } from "@/components/ProductCard";

export const bill = (subtotal) => {
  const delivery = subtotal >= FREE_DELIVERY_AT || subtotal === 0 ? 0 : 30;
  const handling = subtotal ? 5 : 0;
  return { delivery, handling, total: subtotal + delivery + handling };
};

const Row = ({ k, v, testid, bold }) => (
  <div className={`flex justify-between ${bold ? "text-base font-bold" : "text-sm text-muted-foreground"}`}>
    <span>{k}</span><span data-testid={testid} className={bold ? "" : "text-foreground"}>{v}</span>
  </div>
);

export default function CartSheet() {
  const { cartOpen, setCartOpen, items, subtotal, mrpTotal, location, setQty, setCheckoutOpen, goShop } = useShop();
  const { delivery, handling, total } = bill(subtotal);
  const left = Math.max(0, FREE_DELIVERY_AT - subtotal);
  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent data-testid="cart-drawer" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b p-5 text-left">
          <SheetTitle className="font-display text-2xl">Your cart</SheetTitle>
          <SheetDescription className="flex items-center gap-1 text-primary font-semibold">
            <Zap className="h-3.5 w-3.5" fill="currentColor" /> Delivery in {location.eta} mins to {location.area}
          </SheetDescription>
        </SheetHeader>
        {!items.length ? (
          <div data-testid="cart-empty" className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent"><ShoppingBag className="h-7 w-7 text-primary" /></div>
            <p className="mt-4 font-display text-lg font-bold">Cart khaali hai, boss!</p>
            <p className="text-sm text-muted-foreground">Ekdum fresh stuff is just a blip away.</p>
            <button data-testid="cart-browse-btn" onClick={() => { setCartOpen(false); goShop("all"); }} className="mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white">Browse products</button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="rounded-2xl bg-accent p-3">
                <p data-testid="free-delivery-msg" className="text-xs font-semibold text-accent-foreground">
                  {left ? `Add ${inr(left)} more for FREE delivery` : "Yay! You've unlocked FREE delivery"}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_AT) * 100)}%` }} />
                </div>
              </div>
              {items.map((i) => (
                <div key={i.id} data-testid={`cart-item-${i.id}`} className="flex items-center gap-3">
                  <img src={i.image} alt={i.name} className="h-16 w-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{i.name}</p>
                    <p className="text-xs text-muted-foreground">{i.size} · {inr(i.price)}</p>
                    <button data-testid={`cart-remove-${i.id}`} onClick={() => setQty(i.id, 0)} className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"><Trash2 className="h-3 w-3" />Remove</button>
                  </div>
                  <QtyControl p={i} small />
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t bg-secondary/50 p-5">
              <Row k="Item total" v={inr(subtotal)} testid="bill-subtotal" />
              <Row k="Delivery fee" v={delivery ? inr(delivery) : "FREE"} testid="bill-delivery" />
              <Row k="Handling charge" v={inr(handling)} testid="bill-handling" />
              {mrpTotal > subtotal && <Row k="You save" v={inr(mrpTotal - subtotal)} testid="bill-savings" />}
              <Row k="To pay" v={inr(total)} testid="bill-total" bold />
              <button data-testid="checkout-btn" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}
                className="mt-2 h-12 w-full rounded-full bg-primary font-semibold text-white shadow-[0_10px_30px_hsl(var(--primary)/.35)] hover:opacity-95 transition-opacity">
                Proceed to checkout · {inr(total)}
              </button>
              <p className="text-center text-[11px] text-muted-foreground">Demo store — checkout is simulated, no real payment is taken.</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

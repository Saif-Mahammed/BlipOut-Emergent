import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api, asList, errorMessage } from "@/lib/api";
import { toStore, toOrder, inr, isToday } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { Shell, Kpi, Toggle, SubTabs, ListSkeleton } from "@/components/Dash";
import { EmptyState, ErrorState } from "@/components/Primitives";
import { FulfillmentBadge, VendorBadge } from "@/components/Cards";
import ThelaPin from "@/components/store/ThelaPin";
import OrderQueue from "@/components/store/OrderQueue";
import CatalogManager from "@/components/store/CatalogManager";
import Settlements from "@/components/store/Settlements";
import CoverUpload from "@/components/store/CoverUpload";
import SpecialsEditor from "@/components/store/SpecialsEditor";
import { openRazorpay } from "@/lib/razorpay";

const FINAL = ["store_handoff", "cancelled"];

export default function StoreDashboard() {
  const { user, loading: authLoading, sessionError, retrySession } = useAuth();
  const storeId = user?.store_id ?? user?.storeId ?? user?.store?.id ?? user?.store?._id ?? null;
  const store = useLoad(() => api.store(storeId).then((d) => toStore(d.store || d)), [storeId], !!storeId);
  const orders = useLoad(() => api.storeOrders(storeId).then((d) => asList(d, "orders").map(toOrder)), [storeId], !!storeId, 20000);
  const [tab, setTab] = useState("orders");
  const [subscriptionBusy, setSubscriptionBusy] = useState(false);

  const s = store.data;
  const patchStore = async (body) => {
    const prev = s;
    store.setData((x) => ({ ...x, ...(body.is_open !== undefined && { isOpen: body.is_open }), ...(body.delivery_enabled !== undefined && { deliveryEnabled: body.delivery_enabled }) }));
    try { await api.updateStore(storeId, body); toast.success("Store updated"); }
    catch (e) { store.setData(prev); toast.error(errorMessage(e)); }
  };

  const subscribeDiscovery = async () => {
    setSubscriptionBusy(true);
    try {
      const order = await api.createProDiscoverySubscription(storeId);
      const payment = await openRazorpay(order, { user, description: "BlipOut Pro Discovery · 30 days" });
      await api.verifyProDiscoverySubscription(storeId, {
        razorpayOrderId: payment.razorpay_order_id,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpaySignature: payment.razorpay_signature,
      });
      toast.success("Pro Discovery is active for 30 days");
      await store.reload();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setSubscriptionBusy(false); }
  };

  const list = orders.data || [];
  const today = list.filter((o) => isToday(o.createdAt));
  const gross = today.filter((o) => o.status !== "cancelled").reduce((a, o) => a + o.total, 0);
  const active = list.filter((o) => !FINAL.includes(o.status)).length;

  return (
    <Shell testid="page-store" title={s?.name || "Store dashboard"} subtitle={s ? <span className="flex flex-wrap gap-1.5"><VendorBadge type={s.vendorType} testid="store-vendor-badge" /><FulfillmentBadge deliveryEnabled={s.deliveryEnabled} testid="store-mode-badge" /></span> : "Manage orders, catalog and payouts."}
      actions={s && (
        <div className="flex flex-wrap gap-2">
          <Toggle testid="store-open-switch" label={s.isOpen ? "Listing visible" : "Listing hidden"} checked={s.isOpen} onChange={(v) => patchStore({ is_open: v })} />
          <Toggle testid="store-delivery-switch" label="Store-arranged delivery" checked={s.deliveryEnabled} onChange={(v) => patchStore({ delivery_enabled: v })} />
        </div>
      )}>
      {!storeId ? (
        <div className="mt-8">
          {authLoading ? <ListSkeleton rows={2} />
            : sessionError ? <ErrorState testid="session-error" message={sessionError} onRetry={retrySession} />
            : <EmptyState testid="no-store" title="No store linked to this account" text="Sign in with a store owner account to manage your store." />}
        </div>
      ) : (
        <>
          {store.error && <div className="mt-6"><ErrorState testid="store-error" message={store.error} onRetry={store.reload} /></div>}
          {s?.vendorType === "thela" && <ThelaPin storeId={storeId} store={s} onPinned={(lat, lng) => store.setData((x) => ({ ...x, lat, lng, locationUpdatedAt: new Date().toISOString() }))} />}
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Kpi testid="kpi-today-orders" label="Today's Orders" value={orders.data ? today.length : null} loading={orders.loading} />
            <Kpi testid="kpi-gross-sales" label="Gross Sales" value={orders.data ? inr(gross) : null} loading={orders.loading} hint="Today" />
            <Kpi testid="kpi-active-orders" label="Active Orders" value={orders.data ? active : null} loading={orders.loading} />
          </div>
          {s?.listing_tier !== "PRO_DISCOVERY" && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
            <div><p className="text-sm font-semibold text-slate-900">Get discovered nearby</p><p className="mt-0.5 text-xs text-slate-600">Pro Discovery boosts your listing within nearby distance bands.</p></div>
            <button type="button" disabled={subscriptionBusy} onClick={subscribeDiscovery} className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60">{subscriptionBusy ? "Opening checkout…" : "Activate Pro Discovery"}</button>
          </div>}
          <div className="mt-8 space-y-4">
            <SubTabs prefix="store-tab" value={tab} onChange={setTab} tabs={[["orders", "Order Queue"], ["storefront", s?.vendorType === "thela" ? "Daily Menu & Photo" : "Storefront & Specials"], ["catalog", "Catalog"], ["settlements", "Settlements & Returns"]]} />
            {tab === "orders" && <OrderQueue orders={orders} />}
            {tab === "storefront" && s && (
              <div className="grid gap-4 lg:grid-cols-2">
                <SpecialsEditor key={s.specialsUpdatedAt || "new"} storeId={storeId} store={s} onSaved={(specials, at) => store.setData((x) => ({ ...x, specials, specialsUpdatedAt: at }))} />
                <CoverUpload storeId={storeId} store={s} onSaved={(image) => store.setData((x) => ({ ...x, image }))} />
              </div>
            )}
            {tab === "catalog" && <CatalogManager storeId={storeId} />}
            {tab === "settlements" && <Settlements storeId={storeId} />}
          </div>
        </>
      )}
    </Shell>
  );
}

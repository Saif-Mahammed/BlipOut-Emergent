import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { ChevronRight, Star, LifeBuoy, ReceiptText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { api, asList, errorMessage } from "@/lib/api";
import { toOrder, inr } from "@/lib/normalize";
import { StatusBadge, ErrorState, EmptyState, Btn } from "@/components/Primitives";
import { Tracker, RatingDialog, IssueSheet, AiOrderStatus, ReturnRequest } from "@/components/OrderParts";

const FINAL = ["delivered", "cancelled"];
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

const OrderDetail = ({ id }) => {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [rateOpen, setRateOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState(null);

  const load = useCallback(() => api.order(id).then((d) => { setOrder(toOrder({ ...(d.order || d), items: d.items || d.order?.items || [] })); setError(null); }).catch((e) => setError(errorMessage(e))), [id]);
  useEffect(() => { setOrder(null); load(); }, [load]);
  useEffect(() => {
    if (!order || FINAL.includes(order.status)) return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [order, load]);

  if (error && !order) return <ErrorState testid="order-error" message={error} onRetry={load} />;
  if (!order) return <Skeleton className="h-[480px] rounded-2xl bg-slate-200/70" />;
  const finished = order.status === "delivered";

  const openInvoice = async () => {
    const invoiceWindow = window.open("about:blank", "_blank");
    if (!invoiceWindow) {
      setInvoiceError("Allow pop-ups to view your receipt.");
      return;
    }
    invoiceWindow.opener = null;
    setInvoiceLoading(true);
    setInvoiceError(null);
    try {
      const invoice = await api.orderInvoice(id);
      const invoiceUrl = URL.createObjectURL(invoice);
      invoiceWindow.location.href = invoiceUrl;
      window.setTimeout(() => URL.revokeObjectURL(invoiceUrl), 60000);
    } catch (e) {
      invoiceWindow.close();
      setInvoiceError(errorMessage(e));
    } finally {
      setInvoiceLoading(false);
    }
  };

  return (
    <div data-testid="order-detail" className="space-y-5 rounded-2xl border border-slate-200 bg-white shadow-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">Order #{order.code}</p>
          <p className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">{order.storeName || "Your order"}</p>
        </div>
        <StatusBadge status={order.status} testid="order-detail-status" />
      </div>
      <Tracker order={order} />
      {order.fulfillment === "delivery" && <p data-testid="store-delivery-note" className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">Delivery, if offered, is arranged directly between you and the store. BlipOut does not coordinate or verify it.</p>}
      {order.buyerProtection?.deliveryOtp && <div data-testid="buyer-delivery-otp" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"><p className="text-xs font-medium text-slate-600">Share this code with the store only when you receive the order</p><p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-slate-900">{order.buyerProtection.deliveryOtp}</p></div>}
      <AiOrderStatus order={order} onChanged={load} />
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
        {order.items.map((i, k) => (
          <li key={k} className="flex justify-between px-3 py-2 text-sm"><span className="text-slate-700">{i.qty} × {i.name}</span><span className="tabular-nums text-slate-900">{inr(i.qty * i.price)}</span></li>
        ))}
        <li className="flex justify-between px-3 py-2 text-sm font-semibold"><span>Total</span><span data-testid="order-detail-total" className="tabular-nums">{inr(order.total)}</span></li>
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        <Btn data-testid="order-invoice-btn" variant="secondary" disabled={invoiceLoading} onClick={openInvoice}><ReceiptText className="h-4 w-4" />{invoiceLoading ? "Preparing receipt…" : "View receipt / bill"}</Btn>
        <Btn data-testid="rate-order-btn" disabled={!finished} onClick={() => setRateOpen(true)}><Star className="h-4 w-4" />{order.rating ? `Rated ${order.rating}/5` : "Rate order"}</Btn>
        <Btn data-testid="report-issue-btn" variant="secondary" onClick={() => setIssueOpen(true)}><LifeBuoy className="h-4 w-4" />Report an issue</Btn>
        <ReturnRequest order={order} />
      </div>
      {invoiceError && <p role="alert" className="text-sm text-red-600">{invoiceError}</p>}
      <RatingDialog order={order} open={rateOpen} onOpenChange={setRateOpen} onDone={load} />
      <IssueSheet order={order} open={issueOpen} onOpenChange={setIssueOpen} onDone={load} />
    </div>
  );
};

export default function Orders() {
  const { isAuthed, loading: authLoading } = useAuth();
  const [state, setState] = useState({ loading: true, error: null, list: [] });
  const [selected, setSelected] = useState(null);

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    api.orders()
      .then((d) => {
        const list = asList(d, "orders").map(toOrder);
        setState({ loading: false, error: null, list });
        setSelected((s) => s || list[0]?.id || null);
      })
      .catch((e) => setState({ loading: false, error: errorMessage(e), list: [] }));
  }, []);
  useEffect(() => { if (isAuthed) load(); }, [isAuthed, load]);

  if (!authLoading && !isAuthed) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-16">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Orders</h1>
      <p className="mt-2 text-sm text-slate-500">See store order updates, manage refunds and contact stores directly about their own delivery arrangements.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-2">
          {state.loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl bg-slate-200/70" />)
            : state.error ? <ErrorState testid="orders-error" message={state.error} onRetry={load} />
            : !state.list.length ? <EmptyState testid="orders-empty" title="No orders yet" text="Your orders will show up here." />
            : state.list.map((o) => (
              <button key={o.id} data-testid={`order-row-${o.id}`} onClick={() => setSelected(o.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition-colors ${selected === o.id ? "border-slate-900" : "border-slate-200 hover:border-slate-300"}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{o.storeName || `Order #${o.code}`}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{[when(o.createdAt), `${o.items.length} ${o.items.length === 1 ? "item" : "items"}`, inr(o.total)].filter(Boolean).join(" · ")}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">{selected && <OrderDetail id={selected} />}</div>
      </div>
    </div>
  );
}

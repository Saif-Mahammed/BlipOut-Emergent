import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, asList } from "@/lib/api";
import { toOrder, inr } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { StatusBadge, STATUS, EmptyState, ErrorState } from "@/components/Primitives";
import { Panel, KindBadge, SubTabs, ListSkeleton, when } from "@/components/Dash";
import { Tracker, MapPreview, ProofViewer } from "@/components/OrderParts";

export const OrderBody = ({ o }) => (
  <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-2"><KindBadge kind={o.fulfillment} /><StatusBadge status={o.status} /></div>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      {[["Store", o.storeName], ["Customer", o.customerName || o.customerPhone], ["Placed", when(o.createdAt)], ["Total", inr(o.total)]].map(([k, v]) => (
        <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v || "—"}</dd></div>
      ))}
    </dl>
    <Tracker order={o} />
    {o.fulfillment !== "pickup" && <MapPreview order={o} />}
    <ProofViewer url={o.proofUrl} />
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
      {o.items.map((i, k) => <li key={k} className="flex justify-between px-3 py-2 text-sm"><span>{i.qty} × {i.name}</span><span className="tabular-nums">{inr(i.qty * i.price)}</span></li>)}
    </ul>
  </div>
);

export default function OrderMonitor() {
  const orders = useLoad(() => api.orders().then((d) => asList(d, "orders").map(toOrder)), [], true, 20000);
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");
  const [open, setOpen] = useState(null);
  const list = (orders.data || []).filter((o) => (status === "all" || o.status === status) && (kind === "all" || o.fulfillment === kind));

  return (
    <Panel testid="order-monitor" title="Live order monitor" meta={orders.data && `${list.length} orders · refreshes every 20s`}>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
        <SubTabs prefix="monitor-kind" value={kind} onChange={setKind} tabs={[["all", "All"], ["delivery", "Delivery"], ["pickup", "Pickup"]]} />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger data-testid="monitor-status-filter" className="h-9 rounded-full border-slate-200 sm:ml-auto sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(STATUS).map(([k, [l]]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {orders.loading ? <ListSkeleton h="h-12" rows={5} /> : orders.error ? <div className="p-4"><ErrorState testid="monitor-error" message={orders.error} onRetry={orders.reload} /></div>
        : !list.length ? <div className="p-4"><EmptyState testid="monitor-empty" title="No matching orders" /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                {["Order", "Store", "Type", "Status", "Placed", "Total", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((o) => (
                  <tr key={o.id} data-testid={`monitor-row-${o.id}`} onClick={() => setOpen(o)} className="cursor-pointer hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">#{o.code}</td>
                    <td className="max-w-[180px] truncate px-4 py-3">{o.storeName || "—"}</td>
                    <td className="px-4 py-3"><KindBadge kind={o.fulfillment} /></td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-slate-500">{when(o.createdAt)}</td>
                    <td className="px-4 py-3 font-medium tabular-nums text-slate-900">{inr(o.total)}</td>
                    <td className="px-4 py-3 text-right"><ChevronRight className="ml-auto h-4 w-4 text-slate-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent data-testid="order-drawer" className="w-full overflow-y-auto border-slate-200 sm:max-w-md">
          <SheetHeader className="mb-5 text-left">
            <SheetTitle className="text-lg font-semibold tracking-tight">Order #{open?.code}</SheetTitle>
            <SheetDescription>{open?.addressLabel || "Order details"}</SheetDescription>
          </SheetHeader>
          {open && <OrderBody o={open} />}
        </SheetContent>
      </Sheet>
    </Panel>
  );
}

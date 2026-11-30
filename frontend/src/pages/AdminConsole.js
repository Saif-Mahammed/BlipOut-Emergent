import { useState } from "react";
import { api } from "@/lib/api";
import { inr } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { Shell, Kpi, SubTabs } from "@/components/Dash";
import { Badge, ErrorState } from "@/components/Primitives";
import OrderMonitor from "@/components/admin/OrderMonitor";
import StoreApprovals from "@/components/admin/StoreApprovals";
import DisputesQueue from "@/components/admin/DisputesQueue";
import OrderTickets from "@/components/admin/OrderTickets";

const watchTone = (s) => (/ok|healthy|green|up|running/i.test(s) ? "emerald" : /degraded|warn|slow/i.test(s) ? "amber" : "rose");

export default function AdminConsole() {
  const ov = useLoad(() => api.adminOverview(), [], true, 30000);
  const [tab, setTab] = useState("orders");
  const d = ov.data || {};
  const watchdog = d.watchdog_status ?? d.watchdog?.status ?? d.watchdog ?? null;
  const gmv = d.gmv_today ?? d.todays_gmv ?? d.today_gmv;

  return (
    <Shell testid="page-admin" title="Admin & Ops" subtitle="Monitor orders, approve stores and resolve disputes.">
      {ov.error && <div className="mt-6"><ErrorState testid="overview-error" message={ov.error} onRetry={ov.reload} /></div>}
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi testid="kpi-active-orders" label="Active Orders" value={d.active_orders} loading={ov.loading} />
        <Kpi testid="kpi-gmv" label="Today's GMV" value={gmv != null ? inr(gmv) : null} loading={ov.loading} />
        <Kpi testid="kpi-open-disputes" label="Open Disputes" value={d.open_disputes} loading={ov.loading} />
        <Kpi testid="kpi-watchdog" label="Watchdog Health" loading={ov.loading}
          value={watchdog ? <Badge tone={watchTone(String(watchdog))} testid="watchdog-badge">{String(watchdog)}</Badge> : null} />
      </div>
      <div className="mt-8 space-y-4">
        <SubTabs prefix="admin-tab" value={tab} onChange={setTab} tabs={[["orders", "Live Orders"], ["stores", "Store Approvals"], ["disputes", "Disputes & Refunds"], ["tickets", "Order Tickets"]]} />
        {tab === "orders" && <OrderMonitor />}
        {tab === "stores" && <StoreApprovals />}
        {tab === "disputes" && <DisputesQueue />}
        {tab === "tickets" && <OrderTickets />}
      </div>
    </Shell>
  );
}

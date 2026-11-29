import { toast } from "sonner";
import { api, asList, errorMessage } from "@/lib/api";
import { toStore } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { Badge, Btn, Img, EmptyState, ErrorState } from "@/components/Primitives";
import { Panel, ListSkeleton } from "@/components/Dash";
import { FulfillmentBadge } from "@/components/Cards";

const TONE = { approved: "emerald", active: "emerald", pending: "amber", suspended: "rose", rejected: "rose" };

export default function StoreApprovals() {
  const stores = useLoad(() => api.adminStores().then((d) => asList(d, "stores").map(toStore)), []);
  const set = async (s, status) => {
    const prev = stores.data;
    stores.setData((l) => l.map((x) => (x.id === s.id ? { ...x, status } : x)));
    try { await api.adminUpdateStore(s.id, { status }); toast.success(`${s.name} ${status}`); }
    catch (e) { stores.setData(prev); toast.error(errorMessage(e)); }
  };
  return (
    <Panel testid="store-approvals" title="Store approvals" meta={stores.data && `${stores.data.filter((s) => s.status === "pending").length} pending`}>
      {stores.loading ? <ListSkeleton h="h-14" /> : stores.error ? <div className="p-4"><ErrorState testid="stores-admin-error" message={stores.error} onRetry={stores.reload} /></div>
        : !stores.data?.length ? <div className="p-4"><EmptyState testid="stores-admin-empty" title="No stores yet" /></div> : (
          <ul className="divide-y divide-slate-100">
            {stores.data.map((s) => (
              <li key={s.id} data-testid={`admin-store-${s.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <Img src={s.image} name={s.name} className="h-10 w-10 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{s.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={TONE[s.status] || "slate"}>{s.status}</Badge>
                    <FulfillmentBadge deliveryEnabled={s.deliveryEnabled} />
                    {s.owner && <span className="text-xs text-slate-500">{s.owner}</span>}
                  </div>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Btn data-testid={`approve-store-${s.id}`} disabled={s.status === "approved"} onClick={() => set(s, "approved")} className="h-9 flex-1 px-4 sm:flex-none">Approve</Btn>
                  <Btn data-testid={`suspend-store-${s.id}`} variant="secondary" disabled={s.status === "suspended"} onClick={() => set(s, "suspended")} className="h-9 flex-1 px-4 sm:flex-none">Suspend</Btn>
                </div>
              </li>
            ))}
          </ul>
        )}
    </Panel>
  );
}

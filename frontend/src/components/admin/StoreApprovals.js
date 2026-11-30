import { useState } from "react";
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
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [routeId, setRouteId] = useState("");
  const [reason, setReason] = useState("");
  const open = async (s) => {
    setSelected(s.id);
    setDetails(null);
    setRouteId("");
    setReason("");
    try { setDetails(await api.adminStoreKyc(s.id)); }
    catch (e) { setSelected(null); toast.error(errorMessage(e)); }
  };
  const set = async (s, status) => {
    try {
      await api.adminUpdateStore(s.id, { status, razorpayRouteAccountId: routeId, reason });
      toast.success(`${s.name} ${status.toLowerCase()}`);
      setSelected(null);
      setDetails(null);
      await stores.reload();
    } catch (e) { toast.error(errorMessage(e)); }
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
                    <Badge tone={TONE[s.kycStatus] || TONE[s.status] || "slate"}>{s.kycStatus.replaceAll("_", " ")}</Badge>
                    <FulfillmentBadge deliveryEnabled={s.deliveryEnabled} />
                    {s.owner && <span className="text-xs text-slate-500">{s.owner}</span>}
                  </div>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Btn data-testid={`review-store-${s.id}`} variant="secondary" onClick={() => open(s)} className="h-9 flex-1 px-4 sm:flex-none">Review KYC</Btn>
                  <Btn data-testid={`suspend-store-${s.id}`} variant="secondary" disabled={s.kycStatus === "SUSPENDED"} onClick={() => set(s, "SUSPENDED")} className="h-9 flex-1 px-4 sm:flex-none">Suspend</Btn>
                </div>
                {selected === s.id && details && <div className="w-full space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">Seller verification details</p>
                  <p>Legal name: {details.legal_name} · PAN: {details.pan_number} · GSTIN: {details.gst_registered ? details.gstin : "Not registered"}</p>
                  <p>Bank: {details.bank_account_name} · {details.bank_account_number} · {details.bank_ifsc}</p>
                  <p>Address: {[details.address_line_1, details.address_line_2, details.locality_name, details.city, details.state, details.pincode].filter(Boolean).join(", ")}</p>
                  <p>Coordinates: {details.latitude}, {details.longitude} · Business type: {details.business_type} · Razorpay terms: {details.razorpay_terms_accepted ? "Accepted" : "Missing"}</p>
                  <p className="font-medium">AI review: {details.ai_risk_level || "MEDIUM"} risk. {details.ai_review_summary || "No AI review summary available."}</p>
                  {!!details.ai_risk_flags?.length && <p>Flags: {details.ai_risk_flags.join(" · ")}</p>}
                  <p>Route onboarding: {details.razorpay_onboarding_status || "not started"}</p>
                  <input value={routeId || details.razorpay_route_account_id || ""} onChange={(e) => setRouteId(e.target.value)} placeholder="Optional existing Razorpay Route account ID (acc_…)" className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" />
                  <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Rejection reason (required to reject)" className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" />
                  <div className="flex flex-wrap gap-2">
                    <Btn data-testid={`approve-store-${s.id}`} disabled={!details.razorpay_terms_accepted} onClick={() => set(s, "VERIFIED")} className="h-9 px-4">Approve verified seller</Btn>
                    <Btn variant="secondary" disabled={!reason.trim()} onClick={() => set(s, "REJECTED")} className="h-9 px-4">Reject</Btn>
                    <Btn variant="secondary" onClick={() => { setSelected(null); setDetails(null); }} className="h-9 px-4">Close</Btn>
                  </div>
                </div>}
              </li>
            ))}
          </ul>
        )}
    </Panel>
  );
}

import { useState } from "react";
import { toast } from "sonner";
import { api, asList, errorMessage } from "@/lib/api";
import useLoad from "@/lib/useLoad";
import { Badge, Btn, EmptyState, ErrorState } from "@/components/Primitives";
import { Panel, ListSkeleton } from "@/components/Dash";
import { inr } from "@/lib/normalize";

export default function OrderTickets() {
  const tickets = useLoad(() => api.adminTickets().then((d) => asList(d, "tickets")), []);
  const [busy, setBusy] = useState(null);
  const resolve = async (ticket, action) => {
    let amount;
    if (action === "PARTIAL_REFUND") {
      amount = Number(window.prompt(`Partial refund amount (max ${inr(ticket.grand_total)}):`, ""));
      if (!Number.isFinite(amount) || amount <= 0 || amount >= Number(ticket.grand_total)) return;
    }
    setBusy(`${ticket.id}:${action}`);
    try {
      await api.resolveAdminTicket(ticket.id, { action, amount, note: `Admin resolution: ${action}` });
      toast.success(`Ticket ${ticket.ticket_number} resolved`);
      await tickets.reload();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(null); }
  };
  return (
    <Panel testid="order-ticket-queue" title="Order support tickets" meta={tickets.data && `${tickets.data.length} awaiting resolution`}>
      {tickets.loading ? <ListSkeleton h="h-16" /> : tickets.error ? <div className="p-4"><ErrorState message={tickets.error} onRetry={tickets.reload} /></div> : !tickets.data?.length ? <div className="p-4"><EmptyState title="No open order tickets" /></div> : (
        <ul className="divide-y divide-slate-100">
          {tickets.data.map((ticket) => <li key={ticket.id} className="space-y-3 px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{ticket.ticket_number} · Order {ticket.order_number}</span><Badge tone={ticket.priority === "high" || ticket.priority === "urgent" ? "rose" : "amber"}>{ticket.priority}</Badge><Badge tone="slate">{ticket.status.replaceAll("_", " ")}</Badge></div>
            <p className="text-sm text-slate-700">{ticket.description}</p>
            <p className="text-xs text-slate-500">{ticket.store_name} · {inr(ticket.grand_total)} · handoff {ticket.protection_state}</p>
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-900">AI triage: {ticket.ai_triage_summary} Recommended: <strong>{ticket.ai_recommended_action}</strong></p>
            <div className="flex flex-wrap gap-2">
              <Btn disabled={!!busy} onClick={() => resolve(ticket, "REFUND_BUYER")} className="h-9 px-3">Full refund</Btn>
              <Btn disabled={!!busy} variant="secondary" onClick={() => resolve(ticket, "PARTIAL_REFUND")} className="h-9 px-3">Partial refund</Btn>
              <Btn disabled={!!busy || ticket.protection_state !== "DELIVERED"} variant="secondary" onClick={() => resolve(ticket, "RELEASE_TO_SELLER")} className="h-9 px-3">Release settlement</Btn>
            </div>
          </li>)}
        </ul>
      )}
    </Panel>
  );
}

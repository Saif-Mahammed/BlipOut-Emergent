import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Wallet, Package, LogOut, Store, Shield, Trash2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useShop } from "@/context/ShopContext";
import { inr } from "@/lib/normalize";
import { api, errorMessage } from "@/lib/api";
import { Monogram, Btn } from "@/components/Primitives";

export default function Account() {
  const { isAuthed, loading, user, role, signOut } = useAuth();
  const { wallet, setTopupOpen } = useShop();
  const nav = useNavigate();
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [deletionConfirmation, setDeletionConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deletionError, setDeletionError] = useState("");
  if (!loading && !isAuthed) return <Navigate to="/login" replace />;
  const name = user?.name || user?.phone || user?.mobile || "";
  const deleteAccount = async () => {
    if (deletionConfirmation !== "DELETE" || deleting) return;
    setDeleting(true);
    setDeletionError("");
    try {
      const deletion = await api.deleteAccount();
      signOut();
      toast.success(deletion?.followUpRequired
        ? `Your account was disabled. Customer care will follow up about your remaining balance (ticket ${deletion.ticketNumber}).`
        : "Your account was disabled and personal profile details were anonymized.");
      nav("/", { replace: true });
    } catch (error) {
      setDeletionError(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  };
  return (
    <div className="mx-auto max-w-lg px-4 pb-28 pt-8 sm:px-6 lg:pb-16">
      <div data-testid="account-card" className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white shadow-card p-5">
        <Monogram name={name || "B"} className="h-14 w-14 rounded-2xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold tracking-tight text-slate-900">{user?.name || "Your account"}</p>
          <p className="truncate text-sm text-slate-500">{user?.phone || user?.mobile || user?.email || ""}</p>
        </div>
      </div>
      <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-card">
        <button data-testid="account-wallet" onClick={() => setTopupOpen(true)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
          <Wallet className="h-4 w-4 text-slate-500" /><span className="flex-1 text-sm font-medium">Wallet</span>
          <span className="text-sm font-semibold tabular-nums">{wallet === null ? "—" : inr(wallet)}</span>
        </button>
        <button data-testid="account-orders" onClick={() => nav("/orders")} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
          <Package className="h-4 w-4 text-slate-500" /><span className="flex-1 text-sm font-medium">Orders</span>
        </button>
        {(role === "store_owner" || role === "admin") && (
          <button data-testid="account-store-console" onClick={() => nav("/store")} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
            <Store className="h-4 w-4 text-slate-500" /><span className="flex-1 text-sm font-medium">Store Console</span>
          </button>
        )}
        {role === "admin" && (
          <button data-testid="account-admin" onClick={() => nav("/admin")} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
            <Shield className="h-4 w-4 text-slate-500" /><span className="flex-1 text-sm font-medium">Admin</span>
          </button>
        )}
      </div>
      <Btn data-testid="account-signout" variant="secondary" onClick={() => { signOut(); nav("/"); }} className="mt-4 w-full"><LogOut className="h-4 w-4" />Sign out</Btn>
      <section className="mt-8 rounded-2xl border border-rose-200 bg-white p-5 shadow-card">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700"><Trash2 className="h-4 w-4" /></span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Delete account</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">This immediately disables sign-in and hides your store listings. Order, payment, tax, dispute, and support records required for legal or reconciliation purposes may be retained.</p>
            <button type="button" onClick={() => { setDeletionOpen(true); setDeletionError(""); }} className="mt-3 min-h-10 rounded-xl border border-rose-300 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50">Delete account</button>
          </div>
        </div>
      </section>
      {deletionOpen && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeletionOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h2 id="delete-account-title" className="text-lg font-semibold text-slate-900">Delete your BlipOut account now?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">Your access will stop immediately, and profile details will be anonymized. Any wallet balance is preserved for customer care to resolve; it is not erased. Required financial and legal records may remain.</p>
              </div>
            </div>
            <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="delete-account-confirmation">Type DELETE to confirm</label>
            <input id="delete-account-confirmation" autoComplete="off" value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100" />
            {deletionError && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{deletionError}</p>}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" disabled={deleting} onClick={() => setDeletionOpen(false)} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50">Keep account</button>
              <button type="button" disabled={deleting || deletionConfirmation !== "DELETE"} onClick={deleteAccount} className="min-h-11 rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{deleting ? "Deleting…" : "Delete account now"}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

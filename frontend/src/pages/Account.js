import { Navigate, useNavigate } from "react-router-dom";
import { Wallet, Package, LogOut, Store, Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useShop } from "@/context/ShopContext";
import { inr } from "@/lib/normalize";
import { Monogram, Btn } from "@/components/Primitives";

export default function Account() {
  const { isAuthed, loading, user, role, signOut } = useAuth();
  const { wallet, setTopupOpen } = useShop();
  const nav = useNavigate();
  if (!loading && !isAuthed) return <Navigate to="/login" replace />;
  const name = user?.name || user?.phone || user?.mobile || "";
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
    </div>
  );
}

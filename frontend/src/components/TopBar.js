import { Link, NavLink, useNavigate } from "react-router-dom";
import { MapPin, Search, ShoppingBag, Wallet, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useShop } from "@/context/ShopContext";
import { useAuth, ROLE_HOME } from "@/context/AuthContext";
import { inr } from "@/lib/normalize";

export const Logo = () => (
  <Link to="/" data-testid="logo-link" className="flex shrink-0 items-center gap-2">
    <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-[13px] font-bold tracking-tight text-white">B</span>
    <span className="hidden text-[17px] font-semibold tracking-tight text-slate-900 sm:inline">BlipOut</span>
  </Link>
);

const ROLES = [["customer", "Customer"], ["store_owner", "Store"], ["driver", "Driver"], ["admin", "Admin"]];

export const RoleSwitcher = ({ className = "" }) => {
  const { role, setPreviewRole } = useAuth();
  const nav = useNavigate();
  return (
    <div data-testid="role-switcher" className={`items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 ${className}`}>
      {ROLES.map(([r, l]) => (
        <button key={r} data-testid={`role-${r}`} onClick={() => { setPreviewRole(r); nav(ROLE_HOME[r]); }}
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${role === r ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
          {l}
        </button>
      ))}
    </div>
  );
};

const AccountMenu = () => {
  const { isAuthed, user, signOut } = useAuth();
  const nav = useNavigate();
  if (!isAuthed)
    return <Link to="/login" data-testid="header-login-link" className="hidden h-10 items-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 transition-colors md:inline-flex">Sign in</Link>;
  const label = user?.name || user?.phone || user?.mobile || "Account";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-testid="account-menu-trigger" className="hidden h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:border-slate-300 md:inline-flex">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-[10px] font-semibold text-white">{String(label)[0]?.toUpperCase()}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 rounded-xl">
        <DropdownMenuLabel className="truncate text-xs font-normal text-slate-500">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid="menu-orders" onClick={() => nav("/orders")}>Orders</DropdownMenuItem>
        <DropdownMenuItem data-testid="menu-account" onClick={() => nav("/account")}>Account</DropdownMenuItem>
        <DropdownMenuItem data-testid="menu-signout" onClick={() => { signOut(); nav("/"); }} className="text-rose-600">Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default function TopBar() {
  const { location, setLocationOpen, search, setSearch, count, total, setCartOpen, wallet, setTopupOpen } = useShop();
  const { isAuthed } = useAuth();
  const nav = useNavigate();
  return (
    <header data-testid="top-bar" className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Logo />
        <button data-testid="location-picker-btn" onClick={() => setLocationOpen(true)}
          className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-slate-100 transition-colors">
          <MapPin className="h-4 w-4 shrink-0 text-slate-900" />
          <span className="min-w-0">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500">Deliver to · 10 km</span>
            <span data-testid="location-label" className="block max-w-[150px] truncate text-sm font-semibold text-slate-900 sm:max-w-[220px]">{location?.label || "Set location"}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        </button>

        <nav className="ml-2 hidden items-center gap-1 lg:flex">
          {[["/", "Shop"], ["/orders", "Orders"]].map(([to, l]) => (
            <NavLink key={to} to={to} end data-testid={`nav-${l.toLowerCase()}`}
              className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${isActive ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-900"}`}>{l}</NavLink>
          ))}
        </nav>

        <label className="mx-2 hidden h-10 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-slate-400 focus-within:bg-white transition-colors md:flex">
          <Search className="h-4 w-4 text-slate-400" />
          <input data-testid="search-input" value={search} onChange={(e) => { setSearch(e.target.value); nav("/"); }} placeholder="Search products"
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400" />
        </label>

        <div className="ml-auto flex items-center gap-2">
          <RoleSwitcher className="hidden xl:flex" />
          {isAuthed && (
            <button data-testid="wallet-badge" onClick={() => setTopupOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 hover:border-slate-300 transition-colors">
              <Wallet className="h-4 w-4 text-slate-500" /><span className="tabular-nums">{wallet === null ? "—" : inr(wallet)}</span>
            </button>
          )}
          <button data-testid="cart-btn" onClick={() => setCartOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-3.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors">
            <ShoppingBag className="h-4 w-4" />
            {count > 0 ? <span data-testid="cart-count" className="tabular-nums">{count} · {inr(total)}</span> : <span className="hidden sm:inline">Cart</span>}
          </button>
          <AccountMenu />
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 pb-3 md:hidden">
        <label className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input data-testid="search-input-mobile" value={search} onChange={(e) => { setSearch(e.target.value); nav("/"); }} placeholder="Search products"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
        </label>
      </div>
      <div className="no-scrollbar flex justify-center overflow-x-auto px-4 pb-2 xl:hidden"><RoleSwitcher className="flex" /></div>
    </header>
  );
}

import { useState } from "react";
import { useTheme } from "next-themes";
import { MapPin, ChevronDown, Search, ShoppingBag, Sun, Moon, Zap, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, NavLink, useLocation as useRoute } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useShop, LOCATIONS } from "@/context/ShopContext";

export const Logo = () => (
  <Link to="/" data-testid="logo-link" className="flex items-center gap-2 shrink-0">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-electric text-white shadow-electric">
      <Zap className="h-5 w-5" fill="currentColor" />
    </span>
    <span className="font-display text-xl font-extrabold tracking-tight">blipout</span>
  </Link>
);

const NAV = [["/", "Home"], ["/shop", "Shop"], ["/deals", "Deals"]];
const Nav = ({ className = "", prefix }) => (
  <nav className={`items-center gap-1 rounded-full bg-secondary/80 p-1 ${className}`}>
    {NAV.map(([to, label]) => (
      <NavLink key={to} to={to} end data-testid={`${prefix}-${label.toLowerCase()}`}
        className={({ isActive }) => `relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${isActive ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
        {label}
      </NavLink>
    ))}
  </nav>
);

const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <button data-testid="theme-toggle" aria-label="Toggle theme" onClick={() => setTheme(dark ? "light" : "dark")}
      className="grid h-10 w-10 place-items-center rounded-full border bg-card hover:bg-accent transition-colors">
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
};

const SearchBox = ({ testid, className = "" }) => {
  const { search, setSearch, goShop } = useShop();
  const { pathname } = useRoute();
  return (
    <label className={`flex items-center gap-2 rounded-full border bg-secondary/70 px-4 h-11 focus-within:ring-2 focus-within:ring-primary/40 transition-shadow ${className}`}>
      <Search className="h-4 w-4 text-muted-foreground" />
      <input data-testid={testid} value={search} placeholder='Search "mangoes", "earbuds"...'
        onChange={(e) => { setSearch(e.target.value); if (pathname !== "/shop") goShop(); }} onKeyDown={(e) => e.key === "Enter" && goShop()}
        className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
    </label>
  );
};

export default function Header() {
  const { location, setLocation, count, setCartOpen } = useShop();
  const [open, setOpen] = useState(false);
  return (
    <header data-testid="header-nav" className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Logo />
        <Nav className="ml-2 hidden xl:flex" prefix="nav" />
        <button data-testid="location-selector-btn" onClick={() => setOpen(true)}
          className="ml-1 flex min-w-0 flex-col items-start rounded-xl px-2 py-1 text-left hover:bg-accent transition-colors">
          <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Zap className="h-3 w-3" fill="currentColor" /> {location.eta} min<span className="hidden sm:inline"> delivery</span>
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold">
            <span className="max-w-[110px] truncate sm:max-w-none">{location.area}<span className="hidden sm:inline">, {location.city}</span></span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          </span>
        </button>
        <SearchBox testid="header-search-input" className="mx-4 hidden flex-1 md:flex" />
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <motion.button whileTap={{ scale: 0.94 }} data-testid="cart-open-btn" onClick={() => setCartOpen(true)}
            className="relative flex h-10 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90 transition-opacity">
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <AnimatePresence>
              {count > 0 && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} data-testid="cart-count-badge"
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden"><SearchBox testid="mobile-search-input" /></div>
      <div className="flex justify-center px-4 pb-3 xl:hidden"><Nav className="flex" prefix="mnav" /></div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="location-selector-modal" className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Where should we deliver?</DialogTitle>
            <DialogDescription>Pick your neighbourhood to see delivery times (demo locations).</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {LOCATIONS.map((l) => {
              const active = l.area === location.area;
              return (
                <button key={l.area} data-testid={`location-option-${l.area.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => { setLocation(l); setOpen(false); }}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${active ? "border-primary bg-accent" : "hover:bg-secondary"}`}>
                  <MapPin className="h-4 w-4 text-primary" />
                  <span className="flex-1"><b className="block text-sm">{l.area}</b><span className="text-xs text-muted-foreground">{l.city}</span></span>
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{l.eta} min</span>
                  {active && <Check className="h-4 w-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}

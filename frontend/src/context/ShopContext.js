import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { pickBalance } from "@/lib/normalize";
import { useAuth } from "@/context/AuthContext";

const LOC_KEY = "blipout_location";
const CART_KEY = "blipout_cart";
const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };

export function ShopProvider({ children }) {
  const { isAuthed } = useAuth();
  const [location, setLocationState] = useState(() => read(LOC_KEY, null));
  const [cart, setCart] = useState(() => read(CART_KEY, {}));
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [wallet, setWallet] = useState(null);

  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }, [cart]);

  const setLocation = (l) => { localStorage.setItem(LOC_KEY, JSON.stringify(l)); setLocationState(l); };

  const refreshWallet = useCallback(() => {
    if (!isAuthed) { setWallet(null); return Promise.resolve(); }
    return api.wallet().then((d) => setWallet(pickBalance(d))).catch(() => setWallet(null));
  }, [isAuthed]);
  useEffect(() => { refreshWallet(); }, [refreshWallet]);

  const setQty = (product, qty, store) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[product.id];
      else next[product.id] = {
        product: { ...product, storeName: product.storeName || store?.name || null, storeDelivery: store?.deliveryEnabled ?? product.storeDelivery ?? true },
        qty,
      };
      return next;
    });

  const lines = Object.values(cart);
  const groups = useMemo(() => {
    const g = {};
    lines.forEach((l) => {
      const k = l.product.storeId || "store";
      (g[k] ||= { storeId: k, storeName: l.product.storeName || "Store", deliveryEnabled: true, lines: [], subtotal: 0 });
      g[k].lines.push(l);
      g[k].subtotal += l.qty * l.product.price;
      if (l.product.storeDelivery === false) g[k].deliveryEnabled = false;
    });
    return Object.values(g);
  }, [lines]);

  const value = {
    location, setLocation, locationOpen, setLocationOpen,
    search, setSearch, cartOpen, setCartOpen, topupOpen, setTopupOpen,
    wallet, refreshWallet,
    cart, setQty, groups,
    count: lines.reduce((s, l) => s + l.qty, 0),
    total: lines.reduce((s, l) => s + l.qty * l.product.price, 0),
    clearCart: () => setCart({}),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

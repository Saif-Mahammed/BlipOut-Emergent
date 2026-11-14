import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation as useRoute } from "react-router-dom";
import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
export const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export const LOCATIONS = [
  { area: "Indiranagar", city: "Bengaluru", eta: 11 },
  { area: "Koramangala", city: "Bengaluru", eta: 10 },
  { area: "Bandra West", city: "Mumbai", eta: 9 },
  { area: "Powai", city: "Mumbai", eta: 13 },
  { area: "Hauz Khas", city: "New Delhi", eta: 12 },
  { area: "Jubilee Hills", city: "Hyderabad", eta: 14 },
];

export const FREE_DELIVERY_AT = 499;

const ShopCtx = createContext(null);
export const useShop = () => useContext(ShopCtx);

export function ShopProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [aiMode, setAiMode] = useState("demo");
  const [cart, setCart] = useState({});
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const askBlip = (text) => { setChatOpen(true); setPendingPrompt(text); };

  useEffect(() => {
    axios.get(`${API}/catalog`).then(({ data }) => {
      setProducts(data.products);
      setCategories(data.categories);
      setAiMode(data.ai_mode);
    });
  }, []);

  const byId = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const setQty = (id, qty) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  const add = (id) => setQty(id, (cart[id] || 0) + 1);
  const items = Object.entries(cart).filter(([id]) => byId[id]).map(([id, qty]) => ({ ...byId[id], qty }));
  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const mrpTotal = items.reduce((s, i) => s + i.qty * i.mrp, 0);

  const navigate = useNavigate();
  const { pathname } = useRoute();
  const goShop = (cat) => {
    if (cat) setCategory(cat);
    if (cat === "all") setSearch("");
    if (pathname !== "/shop") navigate("/shop");
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const value = {
    products, categories, byId, aiMode, cart, setQty, add, items, count, subtotal, mrpTotal,
    location, setLocation, search, setSearch, category, setCategory, goShop,
    cartOpen, setCartOpen, checkoutOpen, setCheckoutOpen, chatOpen, setChatOpen, askBlip, pendingPrompt, setPendingPrompt,
    clearCart: () => setCart({}),
  };
  return <ShopCtx.Provider value={value}>{children}</ShopCtx.Provider>;
}

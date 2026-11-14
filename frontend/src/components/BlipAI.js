import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, ArrowUp } from "lucide-react";
import { useShop, API, inr } from "@/context/ShopContext";
import { QtyControl } from "@/components/ProductCard";

const PROMPTS = ["Snacks under ₹300", "Compare the earbuds and headphones", "Healthy breakfast ideas", "Gift ideas under ₹1000"];
const GREETING = { role: "assistant", content: "Hey! I'm Blip, your neighbourhood shopping buddy. Ask me to find products, compare items, or plan a quick order." };

const ProductChip = ({ p }) => (
  <div data-testid={`ai-product-${p.id}`} className="flex items-center gap-2 rounded-xl border bg-background p-2">
    <img src={p.image} alt={p.name} className="h-10 w-10 rounded-lg object-cover" />
    <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{inr(p.price)} · {p.eta} min</p></div>
    <QtyControl p={p} small />
  </div>
);

const Bubble = ({ m }) => {
  const { byId } = useShop();
  const ids = [...new Set([...m.content.matchAll(/\[\[(p\d+)\]\]/g)].map((x) => x[1]))].filter((id) => byId[id]);
  const text = m.content.replace(/\s?\[\[p\d+\]\]/g, "").replace(/\*\*/g, "").replace(/^\s*[*-]\s+/gm, "• ");
  const me = m.role === "user";
  return (
    <div className={`flex ${me ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm ${me ? "rounded-br-md bg-primary text-white" : "rounded-bl-md bg-secondary"}`}>
        <p className="whitespace-pre-wrap leading-relaxed">{text || <span className="blink">Thinking…</span>}</p>
        {ids.map((id) => <ProductChip key={id} p={byId[id]} />)}
      </div>
    </div>
  );
};

export default function BlipAI() {
  const { chatOpen, setChatOpen, aiMode } = useShop();
  const [msgs, setMsgs] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = async (text) => {
    const q = text.trim();
    if (!q || busy) return;
    const history = [...msgs.slice(1), { role: "user", content: q }].slice(-10);
    setMsgs((m) => [...m, { role: "user", content: q }, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true);
    const append = (t) => setMsgs((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], content: c[c.length - 1].content + t }; return c; });
    try {
      const res = await fetch(`${API}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history }) });
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n"); buf = parts.pop();
        for (const line of parts) {
          const d = line.replace(/^data: /, "");
          if (d && d !== "[DONE]") append(JSON.parse(d).t);
        }
      }
    } catch { append("Sorry, I couldn't reach the store right now. Please try again."); }
    setBusy(false);
  };

  return (
    <>
      <AnimatePresence>
        {!chatOpen && (
          <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            data-testid="blip-ai-open-btn" onClick={() => setChatOpen(true)}
            className="fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-primary pl-4 pr-5 font-semibold text-white shadow-[0_12px_40px_hsl(var(--primary)/.5)]">
            <Sparkles className="h-5 w-5" /> Blip AI
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {chatOpen && (
          <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setChatOpen(false)}
            data-testid="blip-ai-backdrop" className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm sm:hidden" />
        )}
        {chatOpen && (
          <motion.div key="panel" data-testid="blip-ai-widget" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-3xl border bg-card shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[620px] sm:w-[400px] sm:rounded-3xl">
            <div className="flex items-center gap-3 border-b bg-gradient-to-r from-primary/10 to-transparent p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white"><Sparkles className="h-5 w-5" /></span>
              <div className="flex-1">
                <p className="font-display font-bold leading-tight">Blip AI</p>
                <p data-testid="blip-ai-mode" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={`h-1.5 w-1.5 rounded-full ${aiMode === "live" ? "bg-emerald-500" : "bg-amber-500"}`} />
                  {aiMode === "live" ? "Online · your shopping assistant" : "DEMO MODE · scripted answers"}
                </p>
              </div>
              <button data-testid="blip-ai-close-btn" onClick={() => setChatOpen(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary"><X className="h-4 w-4" /></button>
            </div>
            <div data-testid="blip-ai-messages" className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => <Bubble key={i} m={m} />)}
              {msgs.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {PROMPTS.map((p, i) => (
                    <button key={p} data-testid={`ai-prompt-${i}`} onClick={() => send(p)} className="rounded-full border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary transition-colors">{p}</button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t p-3">
              <input data-testid="blip-ai-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Blip anything…"
                className="h-11 flex-1 rounded-full bg-secondary px-4 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
              <button data-testid="blip-ai-send-btn" disabled={busy || !input.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-primary text-white disabled:opacity-40 transition-opacity"><ArrowUp className="h-4 w-4" /></button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, ArrowUp } from "lucide-react";
import { useShop, API, inr } from "@/context/ShopContext";
import { QtyControl } from "@/components/ProductCard";

const PROMPTS = ["I'm hungry!", "Snacks under ₹300", "Earbuds vs headphones — kaunsa lu?", "Gift ideas under ₹1000"];
const GREETING = { role: "assistant", content: "Namaste! Main Blip hoon, your mohalla shopping buddy. Products dhoondhna ho, compare karna ho, or a quick order plan karna ho, just ask. Kya chahiye aaj?" };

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
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex items-end gap-2 ${me ? "justify-end" : "justify-start"}`}>
      {!me && <span className="mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-electric text-white"><Sparkles className="h-3.5 w-3.5" /></span>}
      <div className={`max-w-[82%] space-y-2 rounded-[1.25rem] px-4 py-2.5 text-[13.5px] ${me ? "rounded-br-md bg-electric text-white shadow-electric" : "rounded-bl-md border bg-background"}`}>
        {text ? <p className="whitespace-pre-wrap leading-relaxed">{text}</p> : (
          <span data-testid="ai-typing" className="flex gap-1 py-1.5">{[0, 1, 2].map((i) => <i key={i} className="dot h-1.5 w-1.5 rounded-full bg-primary" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
        )}
        {ids.map((id) => <ProductChip key={id} p={byId[id]} />)}
      </div>
    </motion.div>
  );
};

export default function BlipAI() {
  const { chatOpen, setChatOpen, aiMode, pendingPrompt, setPendingPrompt } = useShop();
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

  useEffect(() => {
    if (!pendingPrompt || busy) return;
    setPendingPrompt(null);
    send(pendingPrompt);
  }, [pendingPrompt, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <AnimatePresence>
        {!chatOpen && (
          <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            data-testid="blip-ai-open-btn" onClick={() => setChatOpen(true)}
            className="fixed bottom-4 right-4 z-50 flex h-12 items-center gap-2 rounded-full bg-electric px-3.5 font-display font-bold text-white shadow-electric sm:bottom-5 sm:right-5 sm:h-14 sm:pl-4 sm:pr-5">
            <Sparkles className="h-5 w-5" /> <span className="hidden sm:inline">Blip AI</span>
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
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-[2rem] border bg-card/95 shadow-2xl backdrop-blur-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[640px] sm:w-[410px] sm:rounded-[2rem]">
            <div className="relative overflow-hidden bg-electric p-5 text-white">
              <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
              <div className="relative flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 backdrop-blur"><Sparkles className="h-5 w-5" /></span>
                <div className="flex-1">
                  <p className="font-display text-lg font-bold leading-tight">Blip AI</p>
                  <p data-testid="blip-ai-mode" className="flex items-center gap-1.5 text-xs text-white/80">
                    <span className={`h-1.5 w-1.5 rounded-full ${aiMode === "live" ? "bg-emerald-300" : "bg-amber-300"}`} />
                    {aiMode === "live" ? "Online · replies in seconds" : "DEMO MODE · scripted answers"}
                  </p>
                </div>
                <button data-testid="blip-ai-close-btn" onClick={() => setChatOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/15 hover:bg-white/25 transition-colors"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div data-testid="blip-ai-messages" className="flex-1 space-y-3 overflow-y-auto bg-secondary/40 p-4">
              {msgs.map((m, i) => <Bubble key={i} m={m} />)}
              {msgs.length === 1 && (
                <div className="space-y-2 pl-9 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Try asking</p>
                  <div className="flex flex-wrap gap-2">
                  {PROMPTS.map((p, i) => (
                    <button key={p} data-testid={`ai-prompt-${i}`} onClick={() => send(p)} className="rounded-full border bg-background px-3 py-1.5 text-xs font-semibold hover:-translate-y-0.5 hover:border-primary hover:text-primary transition-[transform,color,border-color]">{p}</button>
                  ))}
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t bg-card p-3">
              <div className="flex items-center gap-2 rounded-full border bg-secondary/60 p-1.5 pl-4 focus-within:ring-2 focus-within:ring-primary/40 transition-shadow">
                <input data-testid="blip-ai-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Blip anything…"
                  className="h-9 flex-1 bg-transparent text-sm outline-none" />
                <button data-testid="blip-ai-send-btn" disabled={busy || !input.trim()} className="grid h-9 w-9 place-items-center rounded-full bg-electric text-white disabled:opacity-40 transition-opacity"><ArrowUp className="h-4 w-4" /></button>
              </div>
              <p className="mt-2 text-center text-[10px] text-muted-foreground">Blip AI can make mistakes · prices are demo data</p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

import { motion } from "framer-motion";
import { Pizza, Popcorn, Sparkles, Headphones, Gift, Coffee } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { SectionHead } from "@/components/Categories";

const MOODS = [
  ["hungry", Pizza, "Bhook lagi hai", "I'm hungry! Suggest something tasty."],
  ["movie", Popcorn, "Movie night", "Plan snacks for a movie night with friends."],
  ["chai", Coffee, "Chai time", "What goes best with my evening chai?"],
  ["glow", Sparkles, "Glow-up", "Suggest a simple skincare glow-up kit."],
  ["geek", Headphones, "Gadget geek", "Which gadget should I buy today?"],
  ["gift", Gift, "Gift karna hai", "Gift ideas under ₹1000 please."],
];

export default function MoodStrip() {
  const { askBlip } = useShop();
  return (
    <section data-testid="mood-strip" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
      <SectionHead eyebrow="Ask Blip AI" title={<>Aaj ka <span className="font-serif-i font-normal text-electric">mood</span> kya hai?</>} />
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {MOODS.map(([id, Icon, label, prompt], i) => (
          <motion.button key={id} data-testid={`mood-${id}`} onClick={() => askBlip(prompt)}
            initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4 }} whileTap={{ scale: 0.96 }}
            className="group flex w-40 shrink-0 flex-col items-start gap-6 rounded-[1.5rem] bg-card p-4 text-left ring-1 ring-border/80 hover:ring-primary/50 transition-shadow sm:w-auto">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-accent-foreground group-hover:bg-electric group-hover:text-white transition-colors">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-display font-bold">{label}</span>
              <span className="text-xs text-muted-foreground">Ask Blip →</span>
            </span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}

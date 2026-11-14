import { ArrowRight } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import ProductCard from "@/components/ProductCard";
import { SectionHead } from "@/components/Categories";
import { Parallax } from "@/components/Motion";

const COPY = {
  trending: { eyebrow: "Trending near you", title: <>What your <span className="font-serif-i font-normal text-electric">padosi</span> are ordering</> },
  featured: { eyebrow: "Featured", title: <>Handpicked, <span className="font-serif-i font-normal text-electric">ekdum special</span></> },
};

export default function ProductRail({ kind }) {
  const { products, goShop } = useShop();
  const list = products.filter((p) => p[kind]);
  const featured = kind === "featured";
  return (
    <section data-testid={`${kind}-section`} className={featured ? "bg-secondary/60 py-14" : "py-6"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHead {...COPY[kind]} action={
          <button data-testid={`${kind}-see-all-btn`} onClick={() => goShop("all")} className="hidden items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-[gap] sm:flex">
            See all <ArrowRight className="h-4 w-4" />
          </button>
        } />
        {featured ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {list.slice(0, 8).map((p, i) => <Parallax key={p.id} speed={10 + (i % 4) * 8}><ProductCard p={p} /></Parallax>)}
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4">
            {list.map((p) => <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-56"><ProductCard p={p} /></div>)}
          </div>
        )}
      </div>
    </section>
  );
}

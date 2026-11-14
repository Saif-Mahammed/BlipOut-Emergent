import { Flame } from "lucide-react";
import { Page, Parallax } from "@/components/Motion";
import { useShop } from "@/context/ShopContext";
import ProductCard from "@/components/ProductCard";
import ProductRail from "@/components/ProductRail";
import PromoBanner from "@/components/PromoBanner";
import { SectionHead } from "@/components/Categories";

export default function Deals() {
  const { products } = useShop();
  const top = [...products].sort((a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp).slice(0, 8);
  return (
    <Page testid="page-deals">
      <section className="relative mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 lg:px-8">
        <Parallax speed={20}>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-accent-foreground">
            <Flame className="h-3.5 w-3.5" /> Today only
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl lg:text-7xl">
            Golden hour <span className="font-serif-i font-normal text-electric">deals.</span>
          </h1>
          <p className="mt-4 max-w-lg text-muted-foreground"><em className="font-serif-i text-lg text-foreground">Paisa vasool</em> discounts from your neighbourhood, refreshed every morning.</p>
        </Parallax>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Biggest savings" title={<>Steals of the <span className="font-serif-i font-normal text-electric">day</span></>} />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {top.map((p, i) => <Parallax key={p.id} speed={10 + (i % 4) * 8}><ProductCard p={p} /></Parallax>)}
        </div>
      </section>
      <PromoBanner />
      <ProductRail kind="featured" />
    </Page>
  );
}

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { SearchX } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useShop } from "@/context/ShopContext";
import ProductCard from "@/components/ProductCard";
import { SectionHead } from "@/components/Categories";

const SORTS = { relevance: "Relevance", low: "Price: Low to High", high: "Price: High to Low", rating: "Top Rated", fast: "Fastest Delivery" };

export default function Catalog() {
  const { products, categories, search, setSearch, category, setCategory } = useShop();
  const [sort, setSort] = useState("relevance");
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const r = products.filter((p) => (category === "all" || p.category === category) &&
      (!q || `${p.name} ${p.description} ${catName[p.category]}`.toLowerCase().includes(q)));
    const fn = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating, fast: (a, b) => a.eta - b.eta }[sort];
    return fn ? [...r].sort(fn) : r;
  }, [products, search, category, sort, catName]);

  const pill = (id, label) => (
    <button key={id} data-testid={`filter-${id}`} onClick={() => setCategory(id)}
      className={`h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${category === id ? "bg-foreground text-background" : "border bg-card hover:bg-accent"}`}>
      {label}
    </button>
  );

  return (
    <section id="shop" data-testid="product-catalog" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHead eyebrow="All products" title={<>Shop the <span className="font-serif-i font-normal text-electric">mohalla</span></>} />
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-1 lg:px-0">
          {pill("all", "All")}
          {categories.map((c) => pill(c.id, c.name))}
        </div>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger data-testid="sort-select" className="h-10 w-full rounded-full lg:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(SORTS).map(([k, v]) => <SelectItem key={k} value={k} data-testid={`sort-option-${k}`}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div data-testid="catalog-result-count" className="mb-4 text-sm text-muted-foreground">
        {list.length} {list.length === 1 ? "product" : "products"}{search && <> for "<b className="text-foreground">{search}</b>"</>}
      </div>
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">{list.map((p) => <ProductCard key={p.id} p={p} catName={catName[p.category]} />)}</AnimatePresence>
        </div>
      ) : (
        <div data-testid="catalog-empty" className="flex flex-col items-center rounded-3xl border border-dashed py-16 text-center">
          <SearchX className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Arre, nothing found nearby!</p>
          <button data-testid="clear-filters-btn" onClick={() => { setSearch(""); setCategory("all"); }} className="mt-4 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white">Clear filters</button>
        </div>
      )}
    </section>
  );
}

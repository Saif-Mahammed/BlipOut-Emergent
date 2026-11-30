import { useState } from "react";
import { toast } from "sonner";
import { Plus, ScanLine } from "lucide-react";
import ScanProduct from "@/components/store/ScanProduct";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { api, asList, errorMessage } from "@/lib/api";
import { toProduct } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { Img, Btn, EmptyState, ErrorState } from "@/components/Primitives";
import { Panel, ListSkeleton } from "@/components/Dash";

const inputCls = "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-400 focus:bg-white";

const Row = ({ p, onPatch }) => {
  const [price, setPrice] = useState(String(p.price ?? ""));
  const [mrp, setMrp] = useState(p.mrp == null ? "" : String(p.mrp));
  const dirty = price !== String(p.price ?? "") || mrp !== (p.mrp == null ? "" : String(p.mrp));
  const save = () => onPatch(p, { price: Number(price), mrp: mrp === "" ? null : Number(mrp) });
  return (
    <li data-testid={`catalog-row-${p.id}`} className="grid gap-3 p-4 sm:grid-cols-[48px_minmax(0,1fr)_110px_110px_auto] sm:items-center">
      <Img src={p.image} name={p.name} className="hidden h-12 w-12 rounded-xl sm:block" />
      <div className="flex min-w-0 items-center gap-3 sm:block">
        <Img src={p.image} name={p.name} className="h-12 w-12 shrink-0 rounded-xl sm:hidden" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{[p.unit, p.category].filter(Boolean).join(" · ") || "Product"}</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 sm:contents">
          <span className={`text-xs font-medium sm:hidden ${p.inStock ? "text-violet-700" : "text-slate-500"}`}>{p.inStock ? "In stock" : "Out"}</span>
          <Switch data-testid={`stock-toggle-${p.id}`} aria-label={`${p.inStock ? "Mark" : "Put"} ${p.name} ${p.inStock ? "out of stock" : "in stock"}`} checked={p.inStock} onCheckedChange={(v) => onPatch(p, { stockQty: v ? Math.max(1, p.stockQty) : 0 })} className="data-[state=checked]:bg-violet-600 sm:order-last" />
        </label>
      </div>
      <label className="min-w-0"><span className="mb-1 block text-[11px] font-medium text-slate-500">Price (₹)</span><input aria-label={`${p.name} price in rupees`} data-testid={`price-input-${p.id}`} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} onKeyDown={(e) => e.key === "Enter" && dirty && save()} placeholder="Price" className={inputCls} /></label>
      <label className="min-w-0"><span className="mb-1 block text-[11px] font-medium text-slate-500">MRP (₹)</span><input aria-label={`${p.name} MRP in rupees`} data-testid={`mrp-input-${p.id}`} inputMode="decimal" value={mrp} onChange={(e) => setMrp(e.target.value)} onKeyDown={(e) => e.key === "Enter" && dirty && save()} placeholder="Optional" className={inputCls} /></label>
      <Btn data-testid={`price-save-${p.id}`} disabled={!dirty || !Number.isFinite(Number(price)) || Number(price) <= 0} onClick={save} className={`h-11 w-full sm:w-auto ${dirty ? "" : "sm:invisible"}`}>Save changes</Btn>
    </li>
  );
};

const EMPTY = { name: "", price: "", mrp: "", unit: "", category: "", image_url: "", in_stock: true };

const AddProduct = ({ storeId, open, onOpenChange, onCreated }) => {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async () => {
    setBusy(true);
    try {
      await api.createProduct({ ...f, store_id: storeId, price: Number(f.price), mrp: f.mrp ? Number(f.mrp) : null });
      toast.success("Product added"); setF(EMPTY); onOpenChange(false); onCreated();
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="add-product-modal" className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">Add product</DialogTitle>
          <DialogDescription>It goes live in your store right away.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input aria-label="Product name" data-testid="new-product-name" value={f.name} onChange={set("name")} placeholder="Product name" className={`${inputCls} sm:col-span-2`} />
          <input aria-label="Price in rupees" data-testid="new-product-price" inputMode="decimal" value={f.price} onChange={set("price")} placeholder="Price ₹" className={inputCls} />
          <input aria-label="Maximum retail price in rupees, optional" data-testid="new-product-mrp" inputMode="decimal" value={f.mrp} onChange={set("mrp")} placeholder="MRP ₹ (optional)" className={inputCls} />
          <input aria-label="Product unit, optional" data-testid="new-product-unit" value={f.unit} onChange={set("unit")} placeholder="Unit, e.g. 500 g" className={inputCls} />
          <input aria-label="Product category, optional" data-testid="new-product-category" value={f.category} onChange={set("category")} placeholder="Category" className={inputCls} />
          <input aria-label="Product image URL, optional" data-testid="new-product-image" value={f.image_url} onChange={set("image_url")} placeholder="Image URL (optional)" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-400 focus:bg-white sm:col-span-2" />
          <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 sm:col-span-2">
            In stock <Switch data-testid="new-product-stock" checked={f.in_stock} onCheckedChange={(v) => setF((s) => ({ ...s, in_stock: v }))} className="data-[state=checked]:bg-slate-900" />
          </label>
        </div>
        <Btn data-testid="new-product-submit" disabled={busy || !f.name.trim() || !Number.isFinite(Number(f.price)) || Number(f.price) <= 0} onClick={submit} className="h-11 w-full">{busy ? "Adding…" : "Add product"}</Btn>
      </DialogContent>
    </Dialog>
  );
};

export default function CatalogManager({ storeId }) {
  const products = useLoad(() => api.products({ storeId }).then((d) => asList(d, "products").map(toProduct)), [storeId], !!storeId);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);

  const patch = async (p, body) => {
    const prev = products.data;
    products.setData((list) => list.map((x) => (x.id === p.id ? {
      ...x,
      ...(body.stockQty !== undefined && { stockQty: body.stockQty, inStock: body.stockQty > 0 }),
      ...(body.in_stock !== undefined && { inStock: body.in_stock }),
      ...(body.price !== undefined && { price: body.price, mrp: body.mrp }),
    } : x)));
    try {
      const saved = await api.updateProduct(p.id, body);
      if (saved && typeof saved === "object") {
        products.setData((list) => list.map((x) => (x.id === p.id ? toProduct({ ...x, ...saved }) : x)));
      }
      toast.success(body.stockQty !== undefined ? (body.stockQty > 0 ? "Marked in stock" : "Marked out of stock") : "Saved");
    }
    catch (e) { products.setData(prev); toast.error(errorMessage(e)); }
  };

  return (
    <Panel testid="catalog-manager" title="Catalog" meta={products.data && `${products.data.length} products`}>
      <div className="flex flex-wrap justify-end gap-2 border-b border-slate-100 px-4 py-3">
        <Btn data-testid="add-product-btn" variant="secondary" onClick={() => setOpen(true)} disabled={!storeId} className="h-10"><Plus className="h-4 w-4" />Add manually</Btn>
        <Btn data-testid="scan-product-btn" onClick={() => setScan(true)} disabled={!storeId} className="h-10"><ScanLine className="h-4 w-4" />Scan to add</Btn>
      </div>
      {products.loading ? <ListSkeleton h="h-16" /> : products.error ? <div className="p-4"><ErrorState testid="catalog-error" message={products.error} onRetry={products.reload} /></div>
        : !products.data?.length ? <div className="p-4"><EmptyState testid="catalog-empty" title="No products yet" text="Add your first product to start selling." /></div>
        : <ul className="divide-y divide-slate-100">{products.data.map((p) => <Row key={`${p.id}-${p.price}-${p.mrp}`} p={p} onPatch={patch} />)}</ul>}
      <ScanProduct storeId={storeId} open={scan} onOpenChange={setScan} onCreated={products.reload} />
      <AddProduct storeId={storeId} open={open} onOpenChange={setOpen} onCreated={products.reload} />
    </Panel>
  );
}

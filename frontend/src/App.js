import "@/App.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { ShopProvider } from "@/context/ShopContext";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Categories from "@/components/Categories";
import ProductRail from "@/components/ProductRail";
import Catalog from "@/components/Catalog";
import CartSheet from "@/components/CartSheet";
import CheckoutDialog from "@/components/CheckoutDialog";
import BlipAI from "@/components/BlipAI";
import Footer from "@/components/Footer";

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <ShopProvider>
        <div className="min-h-screen">
          <Header />
          <main>
            <Hero />
            <Categories />
            <ProductRail kind="trending" />
            <ProductRail kind="featured" />
            <Catalog />
          </main>
          <Footer />
          <CartSheet />
          <CheckoutDialog />
          <BlipAI />
          <Toaster position="top-center" richColors />
        </div>
      </ShopProvider>
    </ThemeProvider>
  );
}

export default App;

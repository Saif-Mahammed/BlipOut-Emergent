import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { ShopProvider } from "@/context/ShopContext";
import Header from "@/components/Header";
import CartSheet from "@/components/CartSheet";
import CheckoutDialog from "@/components/CheckoutDialog";
import BlipAI from "@/components/BlipAI";
import Footer from "@/components/Footer";
import CursorGlow from "@/components/CursorGlow";
import { ScrollProgress } from "@/components/Motion";
import Home from "@/pages/Home";
import Shop from "@/pages/Shop";
import Deals from "@/pages/Deals";

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="blipout-theme">
      <BrowserRouter>
        <ShopProvider>
          <ScrollTop />
          <div className="relative min-h-screen">
            <ScrollProgress />
            <CursorGlow />
            <Header />
            <main className="relative pb-16 sm:pb-0">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/deals" element={<Deals />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </main>
            <Footer />
            <CartSheet />
            <CheckoutDialog />
            <BlipAI />
            <Toaster position="top-center" richColors />
          </div>
        </ShopProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;

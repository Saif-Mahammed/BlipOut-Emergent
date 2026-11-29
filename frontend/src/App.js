import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ShopProvider } from "@/context/ShopContext";
import TopBar from "@/components/TopBar";
import BottomTabs from "@/components/BottomTabs";
import CartDrawer from "@/components/CartDrawer";
import TopupModal from "@/components/TopupModal";
import LocationPicker from "@/components/LocationPicker";
import Home from "@/pages/Home";
import Orders from "@/pages/Orders";
import Login from "@/pages/Login";
import Account from "@/pages/Account";
import RolePlaceholder from "@/pages/RolePlaceholder";

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ShopProvider>
          <ScrollTop />
          <div className="min-h-screen bg-[#F8FAFC] text-slate-600">
            <TopBar />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/login" element={<Login />} />
                <Route path="/account" element={<Account />} />
                <Route path="/store" element={<RolePlaceholder title="Store dashboard" testid="page-store" />} />
                <Route path="/driver" element={<RolePlaceholder title="Driver app" testid="page-driver" />} />
                <Route path="/admin" element={<RolePlaceholder title="Admin console" testid="page-admin" />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </main>
            <BottomTabs />
            <CartDrawer />
            <TopupModal />
            <LocationPicker />
            <Toaster position="top-center" theme="light" toastOptions={{ className: "rounded-xl border-slate-200" }} />
          </div>
        </ShopProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

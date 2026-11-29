import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ShopProvider } from "@/context/ShopContext";
import TopBar from "@/components/TopBar";
import BottomTabs from "@/components/BottomTabs";
import CartDrawer from "@/components/CartDrawer";
import TopupModal from "@/components/TopupModal";
import LocationPicker from "@/components/LocationPicker";
import CartBar from "@/components/CartBar";
import Onboarding from "@/components/Onboarding";
import Home from "@/pages/Home";
import Orders from "@/pages/Orders";
import Login from "@/pages/Login";
import Account from "@/pages/Account";
import StoreDashboard from "@/pages/StoreDashboard";
import AdminConsole from "@/pages/AdminConsole";

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const RoleRoute = ({ allow, children }) => {
  const { role, loading, isAuthed } = useAuth();
  if (isAuthed && loading) return <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500">Loading…</div>;
  return allow.includes(role) ? children : <Navigate to="/" replace />;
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
                <Route path="/store" element={<RoleRoute allow={["store_owner", "admin"]}><StoreDashboard /></RoleRoute>} />
                <Route path="/admin" element={<RoleRoute allow={["admin"]}><AdminConsole /></RoleRoute>} />
                <Route path="*" element={<Home />} />
              </Routes>
            </main>
            <BottomTabs />
            <CartBar />
            <Onboarding />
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

import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { ErrorState } from "@/components/Primitives";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ShopProvider } from "@/context/ShopContext";
import TopBar from "@/components/TopBar";
import BottomTabs from "@/components/BottomTabs";
import CartDrawer from "@/components/CartDrawer";
import TopupModal from "@/components/TopupModal";
import LocationPicker from "@/components/LocationPicker";
import CartBar from "@/components/CartBar";
import Onboarding from "@/components/Onboarding";
import BlipChat from "@/components/BlipChat";
import { useTranslateWidget } from "@/components/LangSwitch";
import Home from "@/pages/Home";
import Landing from "@/pages/Landing";
import Orders from "@/pages/Orders";
import Login from "@/pages/Login";
import Account from "@/pages/Account";
import Community from "@/pages/Community";
import StoreDashboard from "@/pages/StoreDashboard";
import AdminConsole from "@/pages/AdminConsole";
import LegalConsentGate from "@/components/LegalConsentGate";
import { PrivacyPolicy, TermsAndConditions, RefundCancellationPolicy, GrievancePortal } from "@/pages/LegalPages";

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const Chrome = ({ children }) => (useLocation().pathname === "/" ? null : children);

const RoleRoute = ({ allow, children }) => {
  const { role, loading, isAuthed, sessionError, retrySession } = useAuth();
  if (isAuthed && loading) return <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500">Loading…</div>;
  if (isAuthed && sessionError) {
    return <div className="mx-auto max-w-2xl px-4 py-12"><ErrorState message={sessionError} onRetry={retrySession} testid="session-restore-error" /></div>;
  }
  if (isAuthed && !role) return <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500">Restoring your account…</div>;
  return allow.includes(role) ? children : <Navigate to="/" replace />;
};

function MainApp() {
  useTranslateWidget();
  return (
      <AuthProvider>
        <ShopProvider>
          <ScrollTop />
          <div className="min-h-screen bg-[#FAF7F2] text-slate-600">
            <Chrome><TopBar /></Chrome>
            <main>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/shop" element={<Home />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/community" element={<Community />} />
                <Route path="/login" element={<Login />} />
                <Route path="/account" element={<Account />} />
                <Route path="/store" element={<RoleRoute allow={["store_owner", "admin"]}><StoreDashboard /></RoleRoute>} />
                <Route path="/admin" element={<RoleRoute allow={["admin"]}><AdminConsole /></RoleRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Chrome><BottomTabs /></Chrome>
            <CartBar />
            <Onboarding />
            <BlipChat />
            <CartDrawer />
            <TopupModal />
            <LocationPicker />
            <div id="gt-el" className="hidden" />
            <Toaster position="top-center" theme="light" toastOptions={{ className: "rounded-xl border-slate-200" }} />
          </div>
        </ShopProvider>
      </AuthProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/refunds" element={<RefundCancellationPolicy />} />
        <Route path="/grievance" element={<GrievancePortal />} />
        <Route path="*" element={<LegalConsentGate><MainApp /></LegalConsentGate>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

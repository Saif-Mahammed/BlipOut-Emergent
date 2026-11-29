import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { useAuth, ROLE_HOME } from "@/context/AuthContext";
import { api, errorMessage, loadScript } from "@/lib/api";
import { pickToken, pickUser } from "@/lib/normalize";
import { Btn } from "@/components/Primitives";

const WIDGET_ID = process.env.REACT_APP_MSG91_WIDGET_ID || "366b43706875353736303534";
const TOKEN_AUTH = process.env.REACT_APP_MSG91_TOKEN_AUTH || "512722TRkQQ8tdUhC6b0c4ef2P1";

export default function Login() {
  const { isAuthed, role, signIn } = useAuth();
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadScript("https://verify.msg91.com/otp-provider.js").then(() => setReady(true)).catch(() => toast.error("Couldn't load the sign-in widget"));
  }, []);

  if (isAuthed && !busy) return <Navigate to={ROLE_HOME[role] || "/"} replace />;

  const start = () => {
    if (!window.initSendOTP) return toast.error("Sign-in widget is still loading");
    window.initSendOTP({
      widgetId: WIDGET_ID,
      tokenAuth: TOKEN_AUTH,
      exposeMethods: false,
      success: async (data) => {
        setBusy(true);
        try {
          const accessToken = data?.message || data?.token || data;
          const res = await api.verifyWidgetOtp(accessToken);
          const token = pickToken(res);
          if (!token) throw new Error("No session returned");
          const user = pickUser(res);
          signIn(token, user);
          toast.success("Signed in");
          nav(ROLE_HOME[user?.role] || "/", { replace: true });
        } catch (e) {
          toast.error(e.response ? errorMessage(e) : e.message);
        }
        setBusy(false);
      },
      failure: (err) => toast.error(err?.message || "Verification failed"),
    });
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 pb-28 pt-10 lg:pb-10">
      <div data-testid="login-card" className="rounded-2xl border border-slate-200 bg-white p-8 shadow-[0_1px_2px_rgba(15,23,42,.04)]">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-base font-bold text-white">B</span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900">Sign in to BlipOut</h1>
        <p className="mt-2 text-sm text-slate-500">We'll send a one-time code to your mobile number.</p>
        <Btn data-testid="login-start-btn" disabled={!ready || busy} onClick={start} className="mt-8 w-full">
          {busy ? "Signing you in…" : ready ? "Continue with mobile number" : "Loading…"}
        </Btn>
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-400"><ShieldCheck className="h-4 w-4" />Verified securely via MSG91</p>
      </div>
    </div>
  );
}

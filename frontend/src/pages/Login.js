import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth, ROLE_HOME } from "@/context/AuthContext";
import { api, errorMessage, loadScript } from "@/lib/api";
import { pickToken, pickUser } from "@/lib/normalize";
import { Btn } from "@/components/Primitives";
import ResponsiveSheet from "@/components/ResponsiveSheet";

const WIDGET_ID = process.env.REACT_APP_MSG91_WIDGET_ID || "366b43706875353736303534";
const TOKEN_AUTH = process.env.REACT_APP_MSG91_TOKEN_AUTH || "512722TRkQQ8tdUhC6b0c4ef2P1";
const OTP_LEN = Number(process.env.REACT_APP_MSG91_OTP_LENGTH || 4);
const RESEND_SECS = 30;
const PROFILE_KEY = "blipout_profile";

const Header = ({ title, text, onBack }) => (
  <div>
    {onBack && (
      <button data-testid="auth-back-btn" onClick={onBack} className="-ml-2 mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100" aria-label="Back">
        <ArrowLeft className="h-4 w-4" />
      </button>
    )}
    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
    <p className="mt-1.5 text-sm text-slate-500">{text}</p>
  </div>
);

const PhoneStep = ({ phone, setPhone, busy, onSend }) => (
  <>
    <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-base font-bold text-white">B</span>
    <div className="mt-5"><Header title="Sign in or create account" text="Enter your mobile number. We'll text you a one-time code." /></div>
    <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="mt-6 space-y-4">
      <label className="flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-card focus-within:border-slate-900 transition-colors">
        <span className="flex items-center gap-2 border-r border-slate-200 pr-3 text-sm font-semibold text-slate-900">
          <span aria-hidden className="flex h-4 w-6 flex-col overflow-hidden rounded-[3px] ring-1 ring-slate-200">
            <span className="flex-1 bg-[#FF9933]" /><span className="flex flex-1 items-center justify-center bg-white"><span className="h-1.5 w-1.5 rounded-full border border-[#000080]" /></span><span className="flex-1 bg-[#138808]" />
          </span>+91
        </span>
        <input data-testid="auth-phone-input" autoFocus inputMode="numeric" autoComplete="tel-national" value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="98765 43210"
          className="w-full bg-transparent text-base font-medium tracking-wide text-slate-900 outline-none placeholder:text-slate-300" />
      </label>
      <Btn data-testid="auth-send-otp-btn" type="submit" disabled={phone.length !== 10 || busy} className="h-12 w-full">{busy ? "Sending code…" : "Send OTP"}</Btn>
    </form>
  </>
);

const OtpStep = ({ phone, otp, setOtp, busy, left, onVerify, onResend, onBack }) => (
  <>
    <Header onBack={onBack} title="Enter verification code" text={<>Sent to <b className="font-semibold text-slate-900">+91 {phone.slice(0, 5)} {phone.slice(5)}</b></>} />
    <div className="mt-6">
      <InputOTP data-testid="auth-otp-input" autoFocus maxLength={OTP_LEN} value={otp} onChange={setOtp} onComplete={onVerify} containerClassName="justify-between gap-2">
        <InputOTPGroup className="w-full justify-between gap-2">
          {Array.from({ length: OTP_LEN }).map((_, i) => (
            <InputOTPSlot key={i} index={i} className="h-14 w-full max-w-[64px] rounded-xl border border-slate-200 bg-white text-lg font-semibold text-slate-900 shadow-card first:rounded-xl first:border-l last:rounded-xl" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
    <Btn data-testid="auth-verify-btn" disabled={otp.length !== OTP_LEN || busy} onClick={onVerify} className="mt-5 h-12 w-full">{busy ? "Verifying…" : "Verify & continue"}</Btn>
    <div className="mt-4 text-center text-sm">
      {left > 0
        ? <span data-testid="auth-resend-timer" className="text-slate-500">Resend code in <b className="tabular-nums text-slate-900">0:{String(left).padStart(2, "0")}</b></span>
        : <button data-testid="auth-resend-btn" onClick={onResend} disabled={busy} className="font-semibold text-slate-900 underline-offset-4 hover:underline">Resend OTP</button>}
    </div>
  </>
);

const ProfileStep = ({ onDone, busy }) => {
  const [name, setName] = useState("");
  const [intent, setIntent] = useState("shopper");
  return (
    <>
      <Header title="Complete your profile" text="One last step. This helps stores know who they're serving." />
      <div className="mt-6 space-y-4">
        <input data-testid="profile-name-input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name"
          className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 shadow-card outline-none focus:border-slate-900" />
        <div className="grid grid-cols-2 gap-2">
          {[["shopper", "I am a Shopper", ShoppingBag], ["store", "Register My Store", Store]].map(([k, l, Icon]) => (
            <button key={k} data-testid={`profile-intent-${k}`} onClick={() => setIntent(k)}
              className={`flex flex-col items-start gap-3 rounded-2xl border p-4 text-left active:scale-[0.98] transition-[border-color,background-color,transform] ${intent === k ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-slate-300"}`}>
              <Icon className="h-5 w-5" /><span className="text-sm font-semibold">{l}</span>
            </button>
          ))}
        </div>
        <Btn data-testid="profile-submit-btn" disabled={!name.trim() || busy} onClick={() => onDone({ name: name.trim(), intent })} className="h-12 w-full">Continue</Btn>
      </div>
    </>
  );
};

export default function Login() {
  const { isAuthed, role, signIn } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const [ready, setReady] = useState(false);
  const reqId = useRef(null);
  const pending = useRef(null);

  useEffect(() => {
    loadScript("https://verify.msg91.com/otp-provider.js")
      .then(() => {
        window.initSendOTP?.({ widgetId: WIDGET_ID, tokenAuth: TOKEN_AUTH, exposeMethods: true, success: () => {}, failure: () => {} });
        setReady(true);
      })
      .catch(() => toast.error("Couldn't load secure sign-in. Please refresh."));
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  if (isAuthed && step !== "profile" && !busy) return <Navigate to={ROLE_HOME[role] || "/"} replace />;

  const fail = (e) => { setBusy(false); toast.error(e?.message || "Something went wrong. Please try again."); };
  const go = (user) => nav(ROLE_HOME[user?.role] || "/", { replace: true });

  const send = () => {
    if (!ready || !window.sendOtp) return toast.error("Secure sign-in is still loading");
    setBusy(true);
    window.sendOtp(`91${phone}`, (d) => { reqId.current = d?.message; setBusy(false); setOtp(""); setStep("otp"); setLeft(RESEND_SECS); toast.success("Code sent"); }, fail);
  };

  const resend = () => {
    setBusy(true);
    window.retryOtp(null, () => { setBusy(false); setOtp(""); setLeft(RESEND_SECS); toast.success("New code sent"); }, fail, reqId.current);
  };

  const verify = () => {
    if (busy || otp.length !== OTP_LEN) return;
    setBusy(true);
    window.verifyOtp(otp, async (data) => {
      try {
        const res = await api.verifyWidgetOtp(data?.message || data?.token || data);
        const token = pickToken(res);
        if (!token) throw new Error("No session returned");
        const user = pickUser(res);
        const isNew = res?.is_new_user ?? res?.isNewUser ?? res?.new_user ?? !user?.name;
        signIn(token, user);
        if (isNew && !localStorage.getItem(PROFILE_KEY)) { pending.current = user; setStep("profile"); setBusy(false); return; }
        toast.success("Welcome back");
        go(user);
      } catch (e) {
        toast.error(e.response ? errorMessage(e) : e.message);
      }
      setBusy(false);
    }, (e) => { setOtp(""); fail(e?.message ? e : { message: "Incorrect code. Please try again." }); }, reqId.current);
  };

  const finishProfile = (p) => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    toast.success(p.intent === "store" ? "Thanks! We'll reach out to set up your store." : `Welcome, ${p.name.split(" ")[0]}`);
    go(pending.current);
  };

  return (
    <div className="min-h-[60vh]">
      <ResponsiveSheet open onOpenChange={(v) => !v && step !== "profile" && nav("/")} dismissible={step !== "profile"} title="Sign in" testid="auth-sheet">
        <div data-testid="login-card">
          {step === "phone" && <PhoneStep phone={phone} setPhone={setPhone} busy={busy || !ready} onSend={send} />}
          {step === "otp" && <OtpStep phone={phone} otp={otp} setOtp={setOtp} busy={busy} left={left} onVerify={verify} onResend={resend} onBack={() => setStep("phone")} />}
          {step === "profile" && <ProfileStep onDone={finishProfile} busy={busy} />}
          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400"><ShieldCheck className="h-3.5 w-3.5" />Secured by MSG91 · We never share your number</p>
        </div>
      </ResponsiveSheet>
    </div>
  );
}
